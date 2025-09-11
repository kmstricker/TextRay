"""File: database.py

Description:
    Database client for updating job status and metadata during processing.
    Provides direct PostgreSQL connection for the worker to update job records.
"""

import logging
import psycopg2
from psycopg2.extras import RealDictCursor
from typing import Optional, Dict, Any
from datetime import datetime

from ..core.settings import settings

logger = logging.getLogger(__name__)


class DatabaseClient:
    """Client for PostgreSQL database operations."""
    
    def __init__(self):
        """Initialize database connection."""
        self.connection = None
        self.connect()
    
    def connect(self) -> bool:
        """Establish connection to PostgreSQL database.
        
        Returns:
            bool: True if connection successful, False otherwise
        """
        try:
            self.connection = psycopg2.connect(
                settings.DATABASE_URL,
                cursor_factory=RealDictCursor
            )
            self.connection.autocommit = True
            logger.info("Database connection established")
            return True
        except Exception as e:
            logger.error(f"Failed to connect to database: {e}")
            return False
    
    def update_job_status(
        self, 
        job_id: str, 
        status: str, 
        status_message: Optional[str] = None,
        error_message: Optional[str] = None,
        celery_task_id: Optional[str] = None
    ) -> bool:
        """Update job status in the database.
        
        Args:
            job_id (str): UUID of the job to update
            status (str): New status (QUEUED, CONVERTING, ANALYZING, VECTORIZING, COMPLETE, FAILED)
            status_message (str, optional): Descriptive status message
            error_message (str, optional): Error message if status is FAILED
            celery_task_id (str, optional): Celery task ID for tracking
            
        Returns:
            bool: True if update successful, False otherwise
        """
        if not self.connection:
            if not self.connect():
                return False
        
        try:
            with self.connection.cursor() as cursor:
                # Build update query dynamically based on provided parameters
                update_fields = ["status = %s", "updated_at = %s"]
                values = [status, datetime.utcnow()]
                
                if status_message is not None:
                    update_fields.append("status_message = %s")
                    values.append(status_message)
                
                if error_message is not None:
                    update_fields.append("error_message = %s")
                    values.append(error_message)
                
                if celery_task_id is not None:
                    update_fields.append("celery_task_id = %s")
                    values.append(celery_task_id)
                
                # Set completed_at if status is COMPLETE or FAILED
                if status in ["COMPLETE", "FAILED"]:
                    update_fields.append("completed_at = %s")
                    values.append(datetime.utcnow())
                
                # Add job_id for WHERE clause
                values.append(job_id)
                
                query = f"""
                    UPDATE textray_job 
                    SET {', '.join(update_fields)}
                    WHERE id = %s
                """
                
                cursor.execute(query, values)
                
                if cursor.rowcount > 0:
                    logger.info(f"Updated job {job_id} status to {status}")
                    return True
                else:
                    logger.warning(f"No job found with ID {job_id}")
                    return False
                    
        except Exception as e:
            logger.error(f"Failed to update job {job_id}: {e}")
            # Try to reconnect for next attempt
            self.connection = None
            return False
    
    def get_job(self, job_id: str) -> Optional[Dict[str, Any]]:
        """Get job information from database.
        
        Args:
            job_id (str): UUID of the job to retrieve
            
        Returns:
            dict: Job data or None if not found
        """
        if not self.connection:
            if not self.connect():
                return None
        
        try:
            with self.connection.cursor() as cursor:
                cursor.execute(
                    "SELECT * FROM textray_job WHERE id = %s",
                    (job_id,)
                )
                
                result = cursor.fetchone()
                if result:
                    return dict(result)
                else:
                    logger.warning(f"Job {job_id} not found")
                    return None
                    
        except Exception as e:
            logger.error(f"Failed to get job {job_id}: {e}")
            return None
    
    def close(self):
        """Close database connection."""
        if self.connection:
            self.connection.close()
            self.connection = None
            logger.info("Database connection closed")
