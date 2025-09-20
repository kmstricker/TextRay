"""File: analysis.py

Description:
    AI analysis and vectorization tasks for the TextRay worker. This module contains
    Celery tasks for processing Markdown content with Gemini AI and creating
    vector embeddings for Pinecone storage.
"""

import os
import logging
import tempfile
from typing import Dict, Any, List, Optional
from pathlib import Path

from ..core.celery import celery_app
from ..services.gcs_client import GCSClient
from ..services.database import DatabaseClient
from ..services.gemini_client import GeminiClient
from ..services.pinecone_client import PineconeClient

logger = logging.getLogger(__name__)


@celery_app.task(bind=True, name="textray_worker.analyze_with_ai")
def analyze_with_ai_task(self, job_id: str, markdown_filename: str) -> Dict[str, Any]:
    """Analyze Markdown content using Gemini AI to extract key concepts.
    
    This task processes the converted Markdown file to identify:
    - Key veterinary radiology concepts
    - Disease patterns and imaging characteristics
    - Chapter/section structure
    - Associated images and their descriptions
    
    Args:
        job_id (str): UUID of the job record in database
        markdown_filename (str): The GCS filename of the Markdown file
        
    Returns:
        dict: Analysis result with extracted concepts and metadata
    """
    gcs_client = None
    db_client = None
    gemini_client = None
    temp_dir = None
    
    try:
        logger.info(f"Starting AI analysis for job {job_id}, file: {markdown_filename}")
        
        # Initialize clients
        gcs_client = GCSClient()
        db_client = DatabaseClient()
        gemini_client = GeminiClient()
        
        # Generate expected analysis filename
        analysis_filename = markdown_filename.replace('.md', '_analysis.json')
        
        # Check if analysis already exists (idempotent behavior)
        if gcs_client.file_exists(analysis_filename):
            logger.info(f"Analysis file {analysis_filename} already exists, skipping analysis")
            
            db_client.update_job_status(
                job_id=job_id,
                status="VECTORIZING",
                status_message="AI analysis already complete, proceeding to vectorization"
            )
            
            return {
                "status": "ALREADY_ANALYZED",
                "job_id": job_id,
                "markdown_filename": markdown_filename,
                "analysis_filename": analysis_filename,
                "message": "Markdown was already analyzed by AI"
            }
        
        # Update job status to ANALYZING
        db_client.update_job_status(
            job_id=job_id,
            status="ANALYZING",
            status_message="Analyzing content with Gemini AI",
            celery_task_id=self.request.id
        )
        
        # Create temporary directory for processing
        temp_dir = tempfile.mkdtemp(prefix="textray_analysis_")
        markdown_path = os.path.join(temp_dir, "content.md")
        analysis_path = os.path.join(temp_dir, "analysis.json")
        
        logger.info(f"Created temporary directory: {temp_dir}")
        
        # Download Markdown from GCS
        logger.info(f"Downloading {markdown_filename} from GCS...")
        if not gcs_client.download_file(markdown_filename, markdown_path):
            raise Exception(f"Failed to download {markdown_filename} from GCS")
        
        # Read markdown content
        with open(markdown_path, 'r', encoding='utf-8') as f:
            markdown_content = f.read()
        
        # Analyze content with Gemini AI
        logger.info("Starting AI analysis of markdown content...")
        analysis_result = gemini_client.analyze_textbook_content(markdown_content)
        
        if not analysis_result:
            raise Exception("AI analysis failed to produce results")
        
        logger.info("AI analysis completed successfully")
        
        # Save analysis results to JSON file
        import json
        with open(analysis_path, 'w', encoding='utf-8') as f:
            json.dump(analysis_result, f, indent=2, ensure_ascii=False)
        
        # Upload analysis to GCS
        logger.info(f"Uploading analysis to GCS as {analysis_filename}...")
        if not gcs_client.upload_file(analysis_path, analysis_filename, "application/json"):
            raise Exception("Failed to upload analysis to GCS")
        
        # Update job status to proceed to vectorization
        db_client.update_job_status(
            job_id=job_id,
            status="VECTORIZING",
            status_message="AI analysis complete, creating vector embeddings"
        )
        
        # Get file stats for result
        analysis_size = os.path.getsize(analysis_path)
        
        result = {
            "status": "ANALYZED",
            "job_id": job_id,
            "markdown_filename": markdown_filename,
            "analysis_filename": analysis_filename,
            "analysis_size_bytes": analysis_size,
            "concepts_extracted": len(analysis_result.get("concepts", [])),
            "chapters_identified": len(analysis_result.get("chapters", [])),
            "message": "AI analysis completed successfully"
        }
        
        logger.info(f"Analysis completed successfully for job {job_id}")
        return result
        
    except Exception as e:
        error_msg = str(e)
        logger.error(f"Analysis failed for job {job_id}: {error_msg}")
        
        # Update job status to FAILED
        if db_client:
            db_client.update_job_status(
                job_id=job_id,
                status="FAILED",
                status_message="AI analysis failed",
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


@celery_app.task(bind=True, name="textray_worker.vectorize_content")
def vectorize_content_task(self, job_id: str, analysis_filename: str) -> Dict[str, Any]:
    """Create vector embeddings from analyzed content and store in Pinecone.
    
    This task processes the AI analysis results to create searchable vector
    embeddings with rich metadata for retrieval-augmented generation.
    
    Args:
        job_id (str): UUID of the job record in database
        analysis_filename (str): The GCS filename of the analysis JSON file
        
    Returns:
        dict: Vectorization result with embedding counts and metadata
    """
    gcs_client = None
    db_client = None
    pinecone_client = None
    temp_dir = None
    
    try:
        logger.info(f"Starting vectorization for job {job_id}, file: {analysis_filename}")
        
        # Initialize clients
        gcs_client = GCSClient()
        db_client = DatabaseClient()
        pinecone_client = PineconeClient()
        
        # Update job status to VECTORIZING
        db_client.update_job_status(
            job_id=job_id,
            status="VECTORIZING",
            status_message="Creating vector embeddings for search",
            celery_task_id=self.request.id
        )
        
        # Create temporary directory for processing
        temp_dir = tempfile.mkdtemp(prefix="textray_vectorization_")
        analysis_path = os.path.join(temp_dir, "analysis.json")
        
        logger.info(f"Created temporary directory: {temp_dir}")
        
        # Download analysis from GCS
        logger.info(f"Downloading {analysis_filename} from GCS...")
        if not gcs_client.download_file(analysis_filename, analysis_path):
            raise Exception(f"Failed to download {analysis_filename} from GCS")
        
        # Load analysis results
        import json
        with open(analysis_path, 'r', encoding='utf-8') as f:
            analysis_data = json.load(f)
        
        # Create vector embeddings
        logger.info("Creating vector embeddings...")
        embedding_results = pinecone_client.create_embeddings_from_analysis(
            job_id=job_id,
            analysis_data=analysis_data
        )
        
        if not embedding_results:
            raise Exception("Failed to create vector embeddings")
        
        logger.info("Vector embeddings created successfully")
        
        # Update job status to COMPLETE
        db_client.update_job_status(
            job_id=job_id,
            status="COMPLETE",
            status_message="Processing complete - study guide ready"
        )
        
        result = {
            "status": "VECTORIZED",
            "job_id": job_id,
            "analysis_filename": analysis_filename,
            "vectors_created": embedding_results.get("vectors_created", 0),
            "concepts_indexed": embedding_results.get("concepts_indexed", 0),
            "message": "Vectorization completed successfully"
        }
        
        logger.info(f"Vectorization completed successfully for job {job_id}")
        return result
        
    except Exception as e:
        error_msg = str(e)
        logger.error(f"Vectorization failed for job {job_id}: {error_msg}")
        
        # Update job status to FAILED
        if db_client:
            db_client.update_job_status(
                job_id=job_id,
                status="FAILED",
                status_message="Vectorization failed",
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
