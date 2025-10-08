from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os
from datetime import datetime

app = FastAPI(
    title="FinanceCore Audit Service",
    description="Audit and compliance service for FinanceCore",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3002"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "audit-service",
        "version": "1.0.0",
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/v1/audit")
async def get_audit_logs():
    return {
        "message": "Audit service is running",
        "data": []
    }

@app.post("/api/v1/audit")
async def create_audit_log(audit_data: dict):
    return {
        "message": "Audit log created successfully",
        "id": f"audit_{int(datetime.now().timestamp())}"
    }

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8086"))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=True
    )