from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os
from datetime import datetime

app = FastAPI(
    title="FinanceCore Analytics Service",
    description="Analytics and reporting service for FinanceCore",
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
        "service": "analytics-service",
        "version": "1.0.0", 
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/v1/analytics/dashboard")
async def get_dashboard():
    return {
        "message": "Analytics service is running",
        "data": {
            "total_users": 0,
            "total_transactions": 0,
            "total_revenue": 0
        }
    }

@app.get("/api/v1/analytics/reports")
async def get_reports():
    return {
        "message": "Analytics reports",
        "data": []
    }

@app.post("/api/v1/analytics/queries")
async def run_query(query_data: dict):
    return {
        "message": "Query executed successfully",
        "results": []
    }

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8087"))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=True
    )