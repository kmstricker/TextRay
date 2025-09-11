"""File: pipeline.py

Description:
    Main processing pipeline task for TextRay worker. Orchestrates the complete
    PDF processing workflow including download, conversion, AI analysis, and cleanup.
"""

import os
import time
import logging
import subprocess
import tempfile
from pathlib import Path
from typing import Dict, Any
from celery import current_task

from ..core.celery import celery_app
from ..core.settings import settings
from ..services.gcs_client import GCSClient
from ..services.database import DatabaseClient

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@celery_app.task(bind=True, name="textray_worker.process_textbook")
def process_textbook(self, job_id: str, filename: str) -> Dict[str, Any]:
    """Process a textbook PDF through the complete pipeline.
    
    This task orchestrates the complete processing workflow:
    1. Download PDF from GCS
    2. Convert to Markdown using marker-pdf
    3. Upload Markdown back to GCS
    4. Update job status in database
    5. Clean up temporary files
    
    Args:
        job_id (str): UUID of the job record in database
        filename (str): The GCS filename of the uploaded PDF
        
    Returns:
        dict: Processing result with status and metadata
    """
    gcs_client = None
    db_client = None
    temp_dir = None
    
    try:
        logger.info(f"Starting processing for job {job_id}, file: {filename}")
        
        # Initialize clients
        gcs_client = GCSClient()
        db_client = DatabaseClient()
        
        # Update job status to CONVERTING
        db_client.update_job_status(
            job_id=job_id,
            status="CONVERTING",
            status_message="Downloading PDF and preparing for conversion",
            celery_task_id=self.request.id
        )
        
        # Create temporary directory for processing
        temp_dir = tempfile.mkdtemp(prefix="textray_")
        pdf_path = os.path.join(temp_dir, "input.pdf")
        markdown_path = os.path.join(temp_dir, "output.md")
        
        logger.info(f"Created temporary directory: {temp_dir}")
        
        # Step 1: Download PDF from GCS
        logger.info(f"Downloading {filename} from GCS...")
        if not gcs_client.download_file(filename, pdf_path):
            raise Exception(f"Failed to download {filename} from GCS")
        
        # Update status
        db_client.update_job_status(
            job_id=job_id,
            status="CONVERTING",
            status_message="Converting PDF to Markdown using marker-pdf"
        )
        
        # Step 2: Convert PDF to Markdown using marker-pdf
        logger.info("Starting PDF to Markdown conversion...")
        success = convert_pdf_to_markdown(pdf_path, markdown_path)
        
        if not success:
            raise Exception("PDF to Markdown conversion failed")
        
        logger.info("PDF conversion completed successfully")
        
        # Step 3: Upload Markdown to GCS
        markdown_filename = filename.replace('.pdf', '.md')
        logger.info(f"Uploading Markdown to GCS as {markdown_filename}...")
        
        if not gcs_client.upload_file(markdown_path, markdown_filename, "text/markdown"):
            raise Exception("Failed to upload Markdown to GCS")
        
        # Update job status to COMPLETE
        db_client.update_job_status(
            job_id=job_id,
            status="COMPLETE",
            status_message="PDF successfully converted to Markdown"
        )
        
        # Get file stats for result
        markdown_size = os.path.getsize(markdown_path)
        
        result = {
            "status": "COMPLETE",
            "job_id": job_id,
            "filename": filename,
            "markdown_filename": markdown_filename,
            "markdown_size_bytes": markdown_size,
            "message": "PDF conversion completed successfully"
        }
        
        logger.info(f"Processing completed successfully for job {job_id}")
        return result
        
    except Exception as e:
        error_msg = str(e)
        logger.error(f"Processing failed for job {job_id}: {error_msg}")
        
        # Update job status to FAILED
        if db_client:
            db_client.update_job_status(
                job_id=job_id,
                status="FAILED",
                status_message="Processing failed",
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


def convert_pdf_to_markdown(pdf_path: str, markdown_path: str) -> bool:
    """Convert PDF to Markdown using marker-pdf.
    
    Args:
        pdf_path (str): Path to input PDF file
        markdown_path (str): Path for output Markdown file
        
    Returns:
        bool: True if conversion successful, False otherwise
    """
    try:
        # Check if input PDF exists
        if not os.path.exists(pdf_path):
            logger.error(f"Input PDF not found: {pdf_path}")
            return False
        
        # Run marker-pdf command
        cmd = [
            "marker-pdf",
            pdf_path,
            "--output", markdown_path,
            "--batch-multiplier", "2",  # Optimize for GPU usage
            "--max-pages", "1000"  # Reasonable limit for textbooks
        ]
        
        logger.info(f"Running command: {' '.join(cmd)}")
        
        # Execute the command with timeout
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=1800,  # 30 minute timeout
            check=False
        )
        
        if result.returncode == 0:
            # Check if output file was created
            if os.path.exists(markdown_path):
                file_size = os.path.getsize(markdown_path)
                logger.info(f"Conversion successful. Output size: {file_size} bytes")
                return True
            else:
                logger.error("Conversion completed but output file not found")
                return False
        else:
            logger.error(f"marker-pdf failed with return code {result.returncode}")
            logger.error(f"STDOUT: {result.stdout}")
            logger.error(f"STDERR: {result.stderr}")
            return False
            
    except subprocess.TimeoutExpired:
        logger.error("PDF conversion timed out after 30 minutes")
        return False
    except FileNotFoundError:
        logger.error("marker-pdf command not found. Is it installed?")
        return False
    except Exception as e:
        logger.error(f"Unexpected error during PDF conversion: {e}")
        return False


@celery_app.task(name="textray_worker.health_check")
def health_check() -> dict:
    """Simple health check task for monitoring worker status.
    
    Returns:
        dict: Health status information
    """
    return {
        "status": "healthy",
        "worker_id": current_task.request.id,
        "timestamp": time.time()
    }
