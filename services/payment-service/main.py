"""
FinanceCore Payment Service

A high-performance payment processing service built with FastAPI.
Handles payment transactions, webhook processing, and integration with multiple payment providers.
"""

import asyncio
import logging
import os
import signal
import sys
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from prometheus_client import make_asgi_app
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import get_settings
from app.core.database import create_tables, get_database
from app.core.logging import setup_logging
from app.core.messaging import get_message_queue
from app.core.redis import get_redis
from app.middleware.auth import AuthMiddleware
from app.middleware.metrics import MetricsMiddleware
from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.request_id import RequestIDMiddleware
from app.routers import health, payments, webhooks, admin
from app.services.payment_processor import PaymentProcessor


class GracefulShutdownMiddleware(BaseHTTPMiddleware):
    """Middleware to handle graceful shutdown."""

    def __init__(self, app, shutdown_event: asyncio.Event):
        super().__init__(app)
        self.shutdown_event = shutdown_event

    async def dispatch(self, request: Request, call_next):
        if self.shutdown_event.is_set():
            return JSONResponse(
                status_code=503,
                content={"detail": "Service is shutting down"}
            )
        return await call_next(request)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager."""
    settings = get_settings()

    # Setup logging
    setup_logging(settings.log_level, settings.environment)
    logger = logging.getLogger(__name__)

    logger.info("Starting FinanceCore Payment Service")
    logger.info(f"Environment: {settings.environment}")
    logger.info(f"Debug mode: {settings.debug}")

    # Initialize database
    try:
        await create_tables()
        logger.info("Database tables created/verified")
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")
        sys.exit(1)

    # Initialize Redis
    try:
        redis = await get_redis()
        await redis.ping()
        logger.info("Redis connection established")
    except Exception as e:
        logger.error(f"Failed to connect to Redis: {e}")
        sys.exit(1)

    # Initialize message queue
    try:
        mq = await get_message_queue()
        logger.info("Message queue connection established")
    except Exception as e:
        logger.error(f"Failed to connect to message queue: {e}")
        sys.exit(1)

    # Initialize payment processors
    try:
        payment_processor = PaymentProcessor()
        await payment_processor.initialize()
        app.state.payment_processor = payment_processor
        logger.info("Payment processors initialized")
    except Exception as e:
        logger.error(f"Failed to initialize payment processors: {e}")
        sys.exit(1)

    # Setup shutdown event
    shutdown_event = asyncio.Event()
    app.state.shutdown_event = shutdown_event

    def signal_handler():
        logger.info("Received shutdown signal")
        shutdown_event.set()

    # Register signal handlers
    signal.signal(signal.SIGTERM, lambda s, f: signal_handler())
    signal.signal(signal.SIGINT, lambda s, f: signal_handler())

    logger.info("Payment service startup completed")

    yield

    # Shutdown sequence
    logger.info("Starting shutdown sequence")

    # Close payment processor
    if hasattr(app.state, 'payment_processor'):
        await app.state.payment_processor.close()
        logger.info("Payment processor closed")

    # Close message queue
    try:
        mq = await get_message_queue()
        await mq.close()
        logger.info("Message queue closed")
    except Exception as e:
        logger.error(f"Error closing message queue: {e}")

    # Close Redis
    try:
        redis = await get_redis()
        await redis.close()
        logger.info("Redis connection closed")
    except Exception as e:
        logger.error(f"Error closing Redis: {e}")

    # Close database
    try:
        db = get_database()
        await db.close()
        logger.info("Database connection closed")
    except Exception as e:
        logger.error(f"Error closing database: {e}")

    logger.info("Payment service shutdown completed")


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    settings = get_settings()

    app = FastAPI(
        title="FinanceCore Payment Service",
        description="Payment processing service for FinanceCore platform",
        version="1.0.0",
        docs_url="/docs" if settings.debug else None,
        redoc_url="/redoc" if settings.debug else None,
        openapi_url="/openapi.json" if settings.debug else None,
        lifespan=lifespan
    )

    # Security middleware
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=settings.allowed_hosts
    )

    # CORS middleware
    if settings.cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origins,
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    # Custom middleware
    app.add_middleware(RequestIDMiddleware)
    app.add_middleware(MetricsMiddleware)
    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(AuthMiddleware)

    # Add graceful shutdown middleware
    shutdown_event = asyncio.Event()
    app.add_middleware(GracefulShutdownMiddleware, shutdown_event=shutdown_event)
    app.state.shutdown_event = shutdown_event

    # Include routers
    app.include_router(health.router, tags=["Health"])
    app.include_router(
        payments.router,
        prefix="/api/v1/payments",
        tags=["Payments"]
    )
    app.include_router(
        webhooks.router,
        prefix="/api/v1/webhooks",
        tags=["Webhooks"]
    )
    app.include_router(
        admin.router,
        prefix="/api/v1/admin",
        tags=["Admin"]
    )

    # Metrics endpoint
    metrics_app = make_asgi_app()
    app.mount("/metrics", metrics_app)

    # Global exception handler
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        logger = logging.getLogger(__name__)
        logger.error(f"Unhandled exception: {exc}", exc_info=True)

        return JSONResponse(
            status_code=500,
            content={
                "error": "Internal server error",
                "message": "An unexpected error occurred",
                "request_id": getattr(request.state, "request_id", None),
                "timestamp": int(asyncio.get_event_loop().time())
            }
        )

    return app


async def run_server():
    """Run the server with proper configuration."""
    settings = get_settings()

    config = uvicorn.Config(
        "main:app",
        host="0.0.0.0",
        port=settings.port,
        log_level=settings.log_level.lower(),
        reload=settings.debug and settings.environment == "development",
        workers=1 if settings.debug else settings.workers,
        loop="asyncio",
        http="httptools",
        access_log=settings.debug,
    )

    server = uvicorn.Server(config)
    await server.serve()


# Create the FastAPI app
app = create_app()

if __name__ == "__main__":
    # Run the server
    asyncio.run(run_server())