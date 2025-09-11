"""File: main.py

Description:
    Entry point for the TextRay worker. Can run either as a Celery worker
    or as a FastAPI application for health checks and monitoring.
"""

import os
import sys
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Import after logging setup
from src.textray_worker.core.settings import settings
from src.textray_worker.core.celery import celery_app

app = FastAPI(
    title="TextRay Worker API",
    description="Background processing worker for TextRay PDF analysis",
    version="1.0.0"
)

# Add CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for now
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
    try:
        # Test Redis connection
        redis_healthy = True
        try:
            from redis import Redis
            redis_client = Redis.from_url(settings.REDIS_URL)
            redis_client.ping()
        except Exception:
            redis_healthy = False
        
        return {
            "status": "healthy",
            "redis_connected": redis_healthy,
            "gcs_bucket": settings.GCS_BUCKET_NAME,
            "worker_id": os.getenv("HOSTNAME", "unknown")
        }
    except Exception as e:
        return {
            "status": "unhealthy",
            "error": str(e)
        }

def start_celery_worker():
    """Start the Celery worker process."""
    logger.info("Starting Celery worker...")
    
    # Start Celery worker with appropriate configuration
    celery_app.worker_main([
        'worker',
        '--loglevel=info',
        '--concurrency=2',  # Limit concurrency for GPU usage
        '--max-tasks-per-child=10',  # Restart workers periodically
        '--time-limit=7200',  # 2 hour task timeout
        '--soft-time-limit=6600',  # 1h50m soft timeout
    ])

if __name__ == "__main__":
    # Check if we should run as Celery worker or FastAPI
    if len(sys.argv) > 1 and sys.argv[1] == "worker":
        start_celery_worker()
    else:
        # Run FastAPI for health checks
        import uvicorn
        
        logger.info("Starting FastAPI health check server...")
        uvicorn.run(
            "main:app",
            host="0.0.0.0",
            port=8000,
            log_level="info"
        )
