"""File: conversion.py

Description:
    PDF to Markdown conversion tasks for the TextRay worker. This module contains
    Celery tasks specifically for handling PDF conversion using marker-pdf library.
    Designed to be idempotent for use with Spot VMs.
"""

import os
import logging
import subprocess
import tempfile
from pathlib import Path
from typing import Dict, Any, Optional

from ..core.celery import celery_app
from ..services.gcs_client import GCSClient
from ..services.database import DatabaseClient
from ..utils.pdf_converter import convert_pdf_to_markdown as run_pdf_conversion, validate_pdf_file

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, name="textray_worker.convert_pdf_to_markdown")
def convert_pdf_to_markdown_task(self, job_id: str, filename: str) -> Dict[str, Any]:
    """Convert PDF to Markdown using marker-pdf library.
    
    This task is idempotent - it checks if the Markdown file already exists
    in GCS before starting conversion, allowing for safe retries on Spot VMs.
    
    Args:
        job_id (str): UUID of the job record in database
        filename (str): The GCS filename of the uploaded PDF
        
    Returns:
        dict: Conversion result with status and metadata
    """
    gcs_client = None
    db_client = None
    temp_dir = None
    
    try:
        logger.info(f"Starting PDF conversion for job {job_id}, file: {filename}")
        
        # Initialize clients
        gcs_client = GCSClient()
        db_client = DatabaseClient()
        
        # Generate expected markdown filename
        markdown_filename = filename.replace('.pdf', '.md')
        
        # Check if markdown already exists (idempotent behavior)
        if gcs_client.file_exists(markdown_filename):
            logger.info(f"Markdown file {markdown_filename} already exists, skipping conversion")
            
            db_client.update_job_status(
                job_id=job_id,
                status="ANALYZING",
                status_message="PDF conversion already complete, proceeding to analysis"
            )
            
            return {
                "status": "ALREADY_CONVERTED",
                "job_id": job_id,
                "filename": filename,
                "markdown_filename": markdown_filename,
                "message": "PDF was already converted to Markdown"
            }
        
        # Update job status to CONVERTING
        db_client.update_job_status(
            job_id=job_id,
            status="CONVERTING",
            status_message="Converting PDF to Markdown using marker-pdf",
            celery_task_id=self.request.id
        )
        
        # Create temporary directory for processing
        temp_dir = tempfile.mkdtemp(prefix="textray_conversion_")
        pdf_path = os.path.join(temp_dir, "input.pdf")
        markdown_path = os.path.join(temp_dir, "output.md")
        
        logger.info(f"Created temporary directory: {temp_dir}")
        
        # Download PDF from GCS
        logger.info(f"Downloading {filename} from GCS...")
        if not gcs_client.download_file(filename, pdf_path):
            raise Exception(f"Failed to download {filename} from GCS")
        
        # Validate downloaded PDF
        validation_error = validate_pdf_file(pdf_path)
        if validation_error:
            raise Exception(f"PDF validation failed: {validation_error}")
        
        # Convert PDF to Markdown using shared utility
        logger.info("Starting PDF to Markdown conversion...")
        success = run_pdf_conversion(pdf_path, markdown_path)
        
        if not success:
            raise Exception("PDF to Markdown conversion failed")
        
        logger.info("PDF conversion completed successfully")
        
        # Upload Markdown to GCS
        logger.info(f"Uploading Markdown to GCS as {markdown_filename}...")
        if not gcs_client.upload_file(markdown_path, markdown_filename, "text/markdown"):
            raise Exception("Failed to upload Markdown to GCS")
        
        # Update job status to proceed to next step
        db_client.update_job_status(
            job_id=job_id,
            status="ANALYZING",
            status_message="PDF conversion complete, proceeding to AI analysis"
        )
        
        # Get file stats for result
        markdown_size = os.path.getsize(markdown_path)
        
        result = {
            "status": "CONVERTED",
            "job_id": job_id,
            "filename": filename,
            "markdown_filename": markdown_filename,
            "markdown_size_bytes": markdown_size,
            "message": "PDF conversion completed successfully"
        }
        
        logger.info(f"Conversion completed successfully for job {job_id}")
        return result
        
    except Exception as e:
        error_msg = str(e)
        logger.error(f"Conversion failed for job {job_id}: {error_msg}")
        
        # Update job status to FAILED
        if db_client:
            db_client.update_job_status(
                job_id=job_id,
                status="FAILED",
                status_message="PDF conversion failed",
                error_message=error_msg
            )
        
        # Re-raise the exception
        raise e
        
    finally:
        # Cleanup: Remove temporary files
        if temp_dir and os.path.exists(temp_dir):
            try:
                import shutil
                shutil.rmtree(temp_dir)
                logger.info(f"Cleaned up temporary directory: {temp_dir}")
            except Exception as cleanup_error:
                logger.warning(f"Failed to cleanup {temp_dir}: {cleanup_error}")
        
        # Close database connection
        if db_client:
            db_client.close()


