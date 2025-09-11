"""File: celery.py

Description:
    Celery application configuration and initialization for the TextRay worker.
    This module sets up the task queue system for handling long-running
    PDF processing jobs asynchronously.
"""

from celery import Celery
from .settings import get_settings

# Get application settings
settings = get_settings()

# Create Celery application instance
celery_app = Celery(
    "textray_worker",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
    include=[
        "src.textray_worker.tasks.pipeline",
        "src.textray_worker.tasks.conversion", 
        "src.textray_worker.tasks.analysis"
    ]
)

# Celery configuration
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=7200,  # 2 hours max per task
    task_soft_time_limit=6900,  # 1h 55m soft limit
    worker_prefetch_multiplier=1,  # Process one task at a time
    worker_max_tasks_per_child=10,  # Restart worker after 10 tasks
    task_routes={
        "textray_worker.process_pdf": {"queue": "pdf_processing"},
        "textray_worker.convert_pdf_to_markdown": {"queue": "conversion"},
        "textray_worker.analyze_with_ai": {"queue": "ai_analysis"},
        "textray_worker.vectorize_content": {"queue": "vectorization"},
    },
    task_default_queue="default",
    task_create_missing_queues=True,
)

# Configure result expiration
celery_app.conf.result_expires = 3600  # Results expire after 1 hour
