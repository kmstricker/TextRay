"""File: pinecone_client.py

Description:
    Pinecone vector database client for storing and retrieving textbook content
    embeddings. Handles vector creation, indexing, and similarity search for
    the TextRay study guide generation system.
"""

import logging
from typing import Dict, Any, List, Optional, Tuple
import numpy as np
from pinecone import Pinecone, ServerlessSpec
import openai

from ..core.settings import settings

logger = logging.getLogger(__name__)


class PineconeClient:
    """Client for Pinecone vector database operations."""
    
    def __init__(self):
        """Initialize Pinecone client and OpenAI for embeddings."""
        try:
            # Initialize Pinecone
            self.pc = Pinecone(api_key=settings.pinecone_api_key)
            
            # Initialize OpenAI for embeddings (using text-embedding-3-small)
            openai.api_key = settings.openai_api_key
            
            # Get or create the index
            self.index_name = settings.pinecone_index_name
            self.index = self._get_or_create_index()
            
            logger.info(f"Pinecone client initialized for index: {self.index_name}")
            
        except Exception as e:
            logger.error(f"Failed to initialize Pinecone client: {e}")
            raise
    
    def _get_or_create_index(self):
        """Get existing index or create new one if it doesn't exist."""
        try:
            # Check if index exists
            if self.index_name not in self.pc.list_indexes().names():
                logger.info(f"Creating new Pinecone index: {self.index_name}")
                
                # Create index with appropriate dimensions for text-embedding-3-small
                self.pc.create_index(
                    name=self.index_name,
                    dimension=1536,  # text-embedding-3-small dimension
                    metric='cosine',
                    spec=ServerlessSpec(
                        cloud='aws',
                        region=settings.pinecone_environment
                    )
                )
            
            return self.pc.Index(self.index_name)
            
        except Exception as e:
            logger.error(f"Error getting/creating Pinecone index: {e}")
            raise
    
    def create_embeddings_from_analysis(self, job_id: str, analysis_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Create vector embeddings from analysis data and store in Pinecone.
        
        Args:
            job_id (str): The job ID for namespace organization
            analysis_data (dict): The analysis results from Gemini
            
        Returns:
            dict: Results of the embedding creation process
        """
        try:
            vectors_created = 0
            concepts_indexed = 0
            
            # Create embeddings for concepts
            if 'concepts' in analysis_data:
                concept_vectors = self._create_concept_embeddings(
                    job_id, analysis_data['concepts']
                )
                vectors_created += len(concept_vectors)
                concepts_indexed += len(analysis_data['concepts'])
                
                # Upsert concept vectors
                if concept_vectors:
                    self.index.upsert(vectors=concept_vectors, namespace=f"job_{job_id}")
                    logger.info(f"Upserted {len(concept_vectors)} concept vectors")
            
            # Create embeddings for diseases
            if 'diseases' in analysis_data:
                disease_vectors = self._create_disease_embeddings(
                    job_id, analysis_data['diseases']
                )
                vectors_created += len(disease_vectors)
                
                # Upsert disease vectors
                if disease_vectors:
                    self.index.upsert(vectors=disease_vectors, namespace=f"job_{job_id}")
                    logger.info(f"Upserted {len(disease_vectors)} disease vectors")
            
            # Create embeddings for chapters
            if 'chapters' in analysis_data:
                chapter_vectors = self._create_chapter_embeddings(
                    job_id, analysis_data['chapters']
                )
                vectors_created += len(chapter_vectors)
                
                # Upsert chapter vectors
                if chapter_vectors:
                    self.index.upsert(vectors=chapter_vectors, namespace=f"job_{job_id}")
                    logger.info(f"Upserted {len(chapter_vectors)} chapter vectors")
            
            result = {
                "vectors_created": vectors_created,
                "concepts_indexed": concepts_indexed,
                "namespace": f"job_{job_id}",
                "index_name": self.index_name
            }
            
            logger.info(f"Successfully created {vectors_created} vectors for job {job_id}")
            return result
            
        except Exception as e:
            logger.error(f"Error creating embeddings for job {job_id}: {e}")
            return None
    
    def _create_concept_embeddings(self, job_id: str, concepts: List[Dict[str, Any]]) -> List[Tuple]:
        """Create embeddings for concept data.
        
        Args:
            job_id (str): The job ID
            concepts (list): List of concept dictionaries
            
        Returns:
            list: List of (id, embedding, metadata) tuples
        """
        vectors = []
        
        for i, concept in enumerate(concepts):
            try:
                # Create text for embedding
                text_content = f"{concept.get('name', '')} {concept.get('description', '')} "
                text_content += " ".join(concept.get('imaging_characteristics', []))
                
                # Generate embedding
                embedding = self._get_embedding(text_content)
                
                if embedding:
                    vector_id = f"concept_{job_id}_{i}"
                    metadata = {
                        "type": "concept",
                        "job_id": job_id,
                        "name": concept.get('name', ''),
                        "category": concept.get('category', ''),
                        "chapter": concept.get('chapter', ''),
                        "page_numbers": concept.get('page_numbers', []),
                        "contains_images": concept.get('contains_images', False),
                        "associated_diseases": concept.get('associated_diseases', []),
                        "text_content": text_content[:1000]  # Limit metadata size
                    }
                    
                    vectors.append((vector_id, embedding, metadata))
                    
            except Exception as e:
                logger.error(f"Error creating embedding for concept {i}: {e}")
                continue
        
        return vectors
    
    def _create_disease_embeddings(self, job_id: str, diseases: List[Dict[str, Any]]) -> List[Tuple]:
        """Create embeddings for disease data.
        
        Args:
            job_id (str): The job ID
            diseases (list): List of disease dictionaries
            
        Returns:
            list: List of (id, embedding, metadata) tuples
        """
        vectors = []
        
        for i, disease in enumerate(diseases):
            try:
                # Create text for embedding
                text_content = f"{disease.get('name', '')} "
                text_content += " ".join(disease.get('key_findings', []))
                text_content += " ".join(disease.get('differential_diagnoses', []))
                
                # Generate embedding
                embedding = self._get_embedding(text_content)
                
                if embedding:
                    vector_id = f"disease_{job_id}_{i}"
                    metadata = {
                        "type": "disease",
                        "job_id": job_id,
                        "name": disease.get('name', ''),
                        "imaging_modalities": disease.get('imaging_modalities', []),
                        "chapter": disease.get('chapter', ''),
                        "page_numbers": disease.get('page_numbers', []),
                        "key_findings": disease.get('key_findings', []),
                        "differential_diagnoses": disease.get('differential_diagnoses', []),
                        "text_content": text_content[:1000]
                    }
                    
                    vectors.append((vector_id, embedding, metadata))
                    
            except Exception as e:
                logger.error(f"Error creating embedding for disease {i}: {e}")
                continue
        
        return vectors
    
    def _create_chapter_embeddings(self, job_id: str, chapters: List[Dict[str, Any]]) -> List[Tuple]:
        """Create embeddings for chapter data.
        
        Args:
            job_id (str): The job ID
            chapters (list): List of chapter dictionaries
            
        Returns:
            list: List of (id, embedding, metadata) tuples
        """
        vectors = []
        
        for i, chapter in enumerate(chapters):
            try:
                # Create text for embedding
                text_content = f"{chapter.get('title', '')} {chapter.get('summary', '')} "
                text_content += " ".join(chapter.get('key_topics', []))
                
                # Generate embedding
                embedding = self._get_embedding(text_content)
                
                if embedding:
                    vector_id = f"chapter_{job_id}_{i}"
                    metadata = {
                        "type": "chapter",
                        "job_id": job_id,
                        "title": chapter.get('title', ''),
                        "page_start": chapter.get('page_start', 0),
                        "page_end": chapter.get('page_end', 0),
                        "key_topics": chapter.get('key_topics', []),
                        "text_content": text_content[:1000]
                    }
                    
                    vectors.append((vector_id, embedding, metadata))
                    
            except Exception as e:
                logger.error(f"Error creating embedding for chapter {i}: {e}")
                continue
        
        return vectors
    
    def _get_embedding(self, text: str) -> Optional[List[float]]:
        """Generate embedding for text using OpenAI's embedding model.
        
        Args:
            text (str): Text to embed
            
        Returns:
            list: Embedding vector or None if failed
        """
        try:
            if not text.strip():
                return None
                
            # Use OpenAI's text-embedding-3-small model
            response = openai.embeddings.create(
                model="text-embedding-3-small",
                input=text,
                encoding_format="float"
            )
            
            return response.data[0].embedding
            
        except Exception as e:
            logger.error(f"Error generating embedding: {e}")
            return None
    
    def search_similar_content(self, query: str, job_id: str, top_k: int = 10) -> List[Dict[str, Any]]:
        """Search for similar content in the vector database.
        
        Args:
            query (str): Search query
            job_id (str): Job ID to search within
            top_k (int): Number of results to return
            
        Returns:
            list: List of similar content with metadata
        """
        try:
            # Generate embedding for query
            query_embedding = self._get_embedding(query)
            
            if not query_embedding:
                return []
            
            # Search in Pinecone
            results = self.index.query(
                vector=query_embedding,
                top_k=top_k,
                namespace=f"job_{job_id}",
                include_metadata=True
            )
            
            # Format results
            formatted_results = []
            for match in results.matches:
                formatted_results.append({
                    "id": match.id,
                    "score": match.score,
                    "metadata": match.metadata
                })
            
            return formatted_results
            
        except Exception as e:
            logger.error(f"Error searching similar content: {e}")
            return []
    
    def delete_job_vectors(self, job_id: str) -> bool:
        """Delete all vectors for a specific job.
        
        Args:
            job_id (str): Job ID to delete vectors for
            
        Returns:
            bool: True if successful, False otherwise
        """
        try:
            # Delete the entire namespace for this job
            self.index.delete(delete_all=True, namespace=f"job_{job_id}")
            logger.info(f"Deleted all vectors for job {job_id}")
            return True
            
        except Exception as e:
            logger.error(f"Error deleting vectors for job {job_id}: {e}")
            return False
