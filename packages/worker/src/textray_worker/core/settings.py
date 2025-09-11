"""File: settings.py

Description:
    Configuration management for the TextRay worker. This module handles
    environment variables, secrets, and application settings using Pydantic
    for type safety and validation.
"""

import os
from functools import lru_cache
from typing import Optional

from pydantic import BaseSettings, Field


class Settings(BaseSettings):
    """Application settings loaded from environment variables.
    
    This class defines all the configuration parameters needed by the
    TextRay worker, including database URLs, API keys, and service settings.
    """
    
    # Environment
    environment: str = Field(default="development", env="ENVIRONMENT")
    
    # Redis Configuration
    redis_url: str = Field(..., env="REDIS_URL")
    celery_broker_url: str = Field(..., env="CELERY_BROKER_URL")
    celery_result_backend: str = Field(..., env="CELERY_RESULT_BACKEND")
    
    # Google Cloud Configuration
    google_application_credentials: str = Field(..., env="GOOGLE_APPLICATION_CREDENTIALS")
    google_cloud_project_id: str = Field(..., env="GOOGLE_CLOUD_PROJECT_ID")
    google_cloud_storage_bucket: str = Field(..., env="GOOGLE_CLOUD_STORAGE_BUCKET")
    
    # AI API Keys
    gemini_api_key: str = Field(..., env="GEMINI_API_KEY")
    pinecone_api_key: str = Field(..., env="PINECONE_API_KEY")
    pinecone_environment: str = Field(..., env="PINECONE_ENVIRONMENT")
    pinecone_index_name: str = Field(default="textray-vectors", env="PINECONE_INDEX_NAME")
    
    # Google Slides API
    google_slides_api_key: Optional[str] = Field(default=None, env="GOOGLE_SLIDES_API_KEY")
    
    # Worker Configuration
    worker_concurrency: int = Field(default=2, env="WORKER_CONCURRENCY")
    max_pdf_size_mb: int = Field(default=700, env="MAX_PDF_SIZE_MB")
    
    # Logging
    log_level: str = Field(default="INFO", env="LOG_LEVEL")
    
    class Config:
        """Pydantic configuration."""
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """Get cached application settings.
    
    Returns:
        Settings: The application configuration instance
    """
    return Settings()
