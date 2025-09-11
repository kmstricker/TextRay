"""File: main.py

Description:
    Entry point for the TextRay worker FastAPI application. This provides 
    health check endpoints and basic API functionality for monitoring the 
    Celery worker status and job progress.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from src.textray_worker.core.settings import get_settings

app = FastAPI(
    title="TextRay Worker API",
    description="Background processing worker for TextRay PDF analysis",
    version="1.0.0"
)

# Add CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # Next.js dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    """Root endpoint for basic health check.
    
    Returns:
        dict: Basic API information and status
    """
    return {
        "message": "TextRay Worker API",
        "status": "healthy",
        "version": "1.0.0"
    }

@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring.
    
    Returns:
        dict: Health status of the worker and its dependencies
    """
    settings = get_settings()
    
    # Basic health check - can be expanded to check Redis, GCS, etc.
    return {
        "status": "healthy",
        "redis_url": settings.redis_url is not None,
        "environment": settings.environment
    }

if __name__ == "__main__":
    import uvicorn
    
    settings = get_settings()
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.environment == "development"
    )
