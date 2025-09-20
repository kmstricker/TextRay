"""File: pdf_converter.py

Description:
    Shared PDF conversion utilities for the TextRay worker. Contains the
    marker-pdf execution logic used by both pipeline and conversion tasks.
"""

import os
import logging
import subprocess
from typing import Optional

logger = logging.getLogger(__name__)


def convert_pdf_to_markdown(pdf_path: str, markdown_path: str) -> bool:
    """Convert PDF to Markdown using marker-pdf with optimized settings.
    
    This function provides a centralized, reusable implementation of PDF
    conversion that can be used by multiple tasks in the processing pipeline.
    
    Args:
        pdf_path (str): Path to input PDF file
        markdown_path (str): Path for output Markdown file
        
    Returns:
        bool: True if conversion successful, False otherwise
    """
    try:
        # Validate input file exists
        if not os.path.exists(pdf_path):
            logger.error(f"Input PDF not found: {pdf_path}")
            return False
        
        # Ensure output directory exists
        os.makedirs(os.path.dirname(markdown_path), exist_ok=True)
        
        # Run marker-pdf command with GPU optimization
        cmd = [
            "marker-pdf",
            pdf_path,
            "--output", markdown_path,
            "--batch-multiplier", "2",  # Optimize for GPU usage
            "--max-pages", "1000",      # Reasonable limit for textbooks
            "--force-ocr", "false",     # Only OCR if necessary
            "--extract-images", "true"  # Extract images for later processing
        ]
        
        logger.info(f"Running marker-pdf conversion: {' '.join(cmd)}")
        
        # Execute the command with timeout
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=1800,  # 30 minute timeout
            check=False
        )
        
        if result.returncode == 0:
            # Verify output file was created and has content
            if os.path.exists(markdown_path):
                file_size = os.path.getsize(markdown_path)
                if file_size > 0:
                    logger.info(f"PDF conversion successful. Output size: {file_size} bytes")
                    return True
                else:
                    logger.error("Conversion completed but output file is empty")
                    return False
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


def validate_pdf_file(pdf_path: str) -> Optional[str]:
    """Validate that a PDF file is suitable for processing.
    
    Args:
        pdf_path (str): Path to the PDF file to validate
        
    Returns:
        str or None: Error message if validation fails, None if valid
    """
    try:
        if not os.path.exists(pdf_path):
            return f"PDF file not found: {pdf_path}"
        
        # Check file size (700MB limit)
        file_size = os.path.getsize(pdf_path)
        max_size = 700 * 1024 * 1024  # 700MB
        if file_size > max_size:
            return f"PDF file too large: {file_size / (1024*1024):.1f}MB (max: 700MB)"
        
        if file_size == 0:
            return "PDF file is empty"
        
        # Basic file type validation (check magic bytes)
        with open(pdf_path, 'rb') as f:
            header = f.read(4)
            if header != b'%PDF':
                return "File does not appear to be a valid PDF"
        
        logger.info(f"PDF validation passed: {file_size / (1024*1024):.1f}MB")
        return None
        
    except Exception as e:
        logger.error(f"Error validating PDF file: {e}")
        return f"Failed to validate PDF file: {str(e)}"


def estimate_conversion_time(pdf_path: str) -> int:
    """Estimate conversion time based on PDF file size and complexity.
    
    Args:
        pdf_path (str): Path to the PDF file
        
    Returns:
        int: Estimated conversion time in seconds
    """
    try:
        if not os.path.exists(pdf_path):
            return 120  # Default estimate
        
        file_size_mb = os.path.getsize(pdf_path) / (1024 * 1024)
        
        # Rough estimation: 1MB = 30 seconds, with minimum of 60 seconds
        estimated_seconds = max(60, int(file_size_mb * 30))
        
        # Cap at 30 minutes for very large files
        return min(estimated_seconds, 1800)
        
    except Exception:
        return 120  # Default fallback
