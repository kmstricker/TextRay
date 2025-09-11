"""File: gcs_client.py

Description:
    Google Cloud Storage client for downloading and uploading files during
    the PDF processing pipeline. Handles authentication and file operations.
"""

import os
import logging
from pathlib import Path
from typing import Optional, Dict, Any
from google.cloud import storage
from google.cloud.exceptions import NotFound, GoogleCloudError

from ..core.settings import settings

logger = logging.getLogger(__name__)


class GCSClient:
    """Client for Google Cloud Storage operations."""
    
    def __init__(self):
        """Initialize GCS client with service account credentials."""
        try:
            # Initialize with service account key file
            self.client = storage.Client.from_service_account_json(
                settings.GCP_CREDENTIALS_PATH,
                project=settings.GCP_PROJECT_ID
            )
            self.bucket = self.client.bucket(settings.GCS_BUCKET_NAME)
            logger.info(f"GCS client initialized for bucket: {settings.GCS_BUCKET_NAME}")
        except Exception as e:
            logger.error(f"Failed to initialize GCS client: {e}")
            raise
    
    def download_file(self, gcs_filename: str, local_path: str) -> bool:
        """Download a file from GCS to local storage.
        
        Args:
            gcs_filename (str): The filename in GCS bucket
            local_path (str): Local path to save the downloaded file
            
        Returns:
            bool: True if download successful, False otherwise
        """
        try:
            blob = self.bucket.blob(gcs_filename)
            
            # Check if file exists
            if not blob.exists():
                logger.error(f"File {gcs_filename} not found in GCS bucket")
                return False
            
            # Create local directory if it doesn't exist
            os.makedirs(os.path.dirname(local_path), exist_ok=True)
            
            # Download the file
            blob.download_to_filename(local_path)
            
            # Verify download
            if os.path.exists(local_path):
                file_size = os.path.getsize(local_path)
                logger.info(f"Successfully downloaded {gcs_filename} to {local_path} ({file_size} bytes)")
                return True
            else:
                logger.error(f"Download failed: {local_path} not found after download")
                return False
                
        except NotFound:
            logger.error(f"File {gcs_filename} not found in GCS bucket")
            return False
        except GoogleCloudError as e:
            logger.error(f"GCS error downloading {gcs_filename}: {e}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error downloading {gcs_filename}: {e}")
            return False
    
    def upload_file(self, local_path: str, gcs_filename: str, content_type: Optional[str] = None) -> bool:
        """Upload a file from local storage to GCS.
        
        Args:
            local_path (str): Local path of the file to upload
            gcs_filename (str): Destination filename in GCS bucket
            content_type (str, optional): MIME type of the file
            
        Returns:
            bool: True if upload successful, False otherwise
        """
        try:
            if not os.path.exists(local_path):
                logger.error(f"Local file {local_path} not found")
                return False
            
            blob = self.bucket.blob(gcs_filename)
            
            # Set content type if provided
            if content_type:
                blob.content_type = content_type
            
            # Upload the file
            blob.upload_from_filename(local_path)
            
            logger.info(f"Successfully uploaded {local_path} to {gcs_filename}")
            return True
            
        except GoogleCloudError as e:
            logger.error(f"GCS error uploading {local_path}: {e}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error uploading {local_path}: {e}")
            return False
    
    def file_exists(self, gcs_filename: str) -> bool:
        """Check if a file exists in the GCS bucket.
        
        Args:
            gcs_filename (str): The filename to check
            
        Returns:
            bool: True if file exists, False otherwise
        """
        try:
            blob = self.bucket.blob(gcs_filename)
            return blob.exists()
        except Exception as e:
            logger.error(f"Error checking if {gcs_filename} exists: {e}")
            return False
    
    def get_file_info(self, gcs_filename: str) -> Optional[Dict[str, Any]]:
        """Get metadata information about a file in GCS.
        
        Args:
            gcs_filename (str): The filename to get info for
            
        Returns:
            dict: File metadata or None if file doesn't exist
        """
        try:
            blob = self.bucket.blob(gcs_filename)
            
            if not blob.exists():
                return None
            
            # Reload to get fresh metadata
            blob.reload()
            
            return {
                "name": blob.name,
                "size": blob.size,
                "content_type": blob.content_type,
                "created": blob.time_created,
                "updated": blob.updated,
                "md5_hash": blob.md5_hash,
            }
            
        except Exception as e:
            logger.error(f"Error getting info for {gcs_filename}: {e}")
            return None
