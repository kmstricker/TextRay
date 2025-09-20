"""File: gemini_client.py

Description:
    Google Gemini AI client for analyzing textbook content and extracting
    key concepts, imaging characteristics, and structured information for
    veterinary radiology study guides.
"""

import logging
import json
from typing import Dict, Any, List, Optional
import google.generativeai as genai

from ..core.settings import settings

logger = logging.getLogger(__name__)


class GeminiClient:
    """Client for Google Gemini AI operations."""
    
    def __init__(self):
        """Initialize Gemini client with API key."""
        try:
            genai.configure(api_key=settings.gemini_api_key)
            self.model = genai.GenerativeModel('gemini-1.5-flash')
            logger.info("Gemini AI client initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize Gemini client: {e}")
            raise
    
    def analyze_textbook_content(self, markdown_content: str) -> Optional[Dict[str, Any]]:
        """Analyze textbook markdown content to extract key concepts and structure.
        
        Args:
            markdown_content (str): The full markdown content of the textbook
            
        Returns:
            dict: Structured analysis results with concepts, chapters, and metadata
        """
        try:
            # Create the analysis prompt
            prompt = self._create_analysis_prompt(markdown_content)
            
            logger.info("Sending content to Gemini for analysis...")
            
            # Generate analysis using Gemini
            response = self.model.generate_content(
                prompt,
                generation_config=genai.types.GenerationConfig(
                    temperature=0.1,  # Low temperature for consistent results
                    max_output_tokens=8192,  # Allow for detailed analysis
                )
            )
            
            if not response.text:
                logger.error("Gemini returned empty response")
                return None
            
            # Parse the JSON response
            try:
                analysis_result = json.loads(response.text)
                logger.info(f"Successfully analyzed content: {len(analysis_result.get('concepts', []))} concepts extracted")
                return analysis_result
            except json.JSONDecodeError as e:
                logger.error(f"Failed to parse Gemini JSON response: {e}")
                logger.error(f"Raw response: {response.text[:500]}...")
                return None
                
        except Exception as e:
            logger.error(f"Error during Gemini analysis: {e}")
            return None
    
    def _create_analysis_prompt(self, markdown_content: str) -> str:
        """Create the analysis prompt for Gemini AI.
        
        Args:
            markdown_content (str): The markdown content to analyze
            
        Returns:
            str: The formatted prompt for Gemini
        """
        # Truncate content if too long (Gemini has context limits)
        max_content_length = 100000  # Adjust based on Gemini's limits
        if len(markdown_content) > max_content_length:
            markdown_content = markdown_content[:max_content_length] + "\n\n[Content truncated...]"
        
        prompt = f"""You are an expert veterinary radiologist and an expert at data organization. Your task is to analyze this veterinary radiology textbook content and extract key information for creating study guides.

Please analyze the following textbook content and return a JSON object with the following structure:

{{
  "chapters": [
    {{
      "title": "Chapter title",
      "page_start": 1,
      "page_end": 50,
      "summary": "Brief chapter summary",
      "key_topics": ["topic1", "topic2"]
    }}
  ],
  "concepts": [
    {{
      "name": "Concept name",
      "category": "anatomy|pathology|technique|interpretation",
      "description": "Detailed description",
      "imaging_characteristics": ["characteristic1", "characteristic2"],
      "associated_diseases": ["disease1", "disease2"],
      "chapter": "Chapter name",
      "page_numbers": [1, 2, 3],
      "contains_images": true
    }}
  ],
  "diseases": [
    {{
      "name": "Disease name",
      "imaging_modalities": ["radiography", "ultrasound", "CT", "MRI"],
      "key_findings": ["finding1", "finding2"],
      "differential_diagnoses": ["dd1", "dd2"],
      "chapter": "Chapter name",
      "page_numbers": [1, 2, 3]
    }}
  ],
  "images": [
    {{
      "description": "Image description",
      "modality": "radiography|ultrasound|CT|MRI",
      "anatomical_region": "Region name",
      "pathology_shown": "Pathology name or 'normal'",
      "page_number": 1,
      "chapter": "Chapter name"
    }}
  ],
  "metadata": {{
    "total_pages": 500,
    "total_chapters": 15,
    "primary_species": ["canine", "feline", "equine"],
    "imaging_modalities_covered": ["radiography", "ultrasound", "CT", "MRI"],
    "difficulty_level": "beginner|intermediate|advanced"
  }}
}}

Focus on:
1. Extracting clear, actionable study concepts
2. Identifying imaging characteristics that are diagnostically important
3. Organizing content by anatomical systems or disease categories
4. Noting which concepts have associated images for visual learning
5. Creating connections between related concepts and diseases

Here is the textbook content to analyze:

{markdown_content}

Return only the JSON object, no additional text or formatting."""

        return prompt
    
    def extract_image_descriptions(self, markdown_content: str) -> List[Dict[str, Any]]:
        """Extract and analyze image descriptions from markdown content.
        
        Args:
            markdown_content (str): The markdown content containing images
            
        Returns:
            list: List of image descriptions with metadata
        """
        try:
            prompt = f"""Analyze this veterinary radiology textbook content and extract all image descriptions and captions. 

Return a JSON array of objects with this structure:
[
  {{
    "caption": "Original image caption",
    "description": "Detailed description of what the image shows",
    "modality": "radiography|ultrasound|CT|MRI|photograph",
    "anatomical_region": "Body region shown",
    "pathology": "Pathology demonstrated or 'normal'",
    "educational_value": "What students should learn from this image",
    "page_reference": "Page number if available"
  }}
]

Content to analyze:
{markdown_content[:50000]}  # Limit content length

Return only the JSON array."""

            response = self.model.generate_content(
                prompt,
                generation_config=genai.types.GenerationConfig(
                    temperature=0.1,
                    max_output_tokens=4096,
                )
            )
            
            if response.text:
                return json.loads(response.text)
            else:
                return []
                
        except Exception as e:
            logger.error(f"Error extracting image descriptions: {e}")
            return []
    
    def create_study_outline(self, analysis_data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Create a structured study outline from analysis data.
        
        Args:
            analysis_data (dict): The analysis results from analyze_textbook_content
            
        Returns:
            dict: Structured study outline optimized for learning
        """
        try:
            prompt = f"""Based on this veterinary radiology textbook analysis, create an optimized study outline for board exam preparation.

Analysis data:
{json.dumps(analysis_data, indent=2)}

Create a JSON study outline with this structure:
{{
  "study_sessions": [
    {{
      "session_number": 1,
      "title": "Session title",
      "duration_minutes": 60,
      "learning_objectives": ["objective1", "objective2"],
      "concepts_to_review": ["concept1", "concept2"],
      "practice_questions": ["question1", "question2"],
      "key_images_to_study": ["image1", "image2"]
    }}
  ],
  "quick_reference": {{
    "differential_diagnoses": {{"pathology": ["dd1", "dd2"]}},
    "imaging_protocols": {{"modality": "protocol_steps"}},
    "normal_variants": ["variant1", "variant2"],
    "emergency_findings": ["finding1", "finding2"]
  }},
  "study_tips": [
    "tip1",
    "tip2"
  ]
}}

Focus on creating a logical learning progression and highlight the most important concepts for board exams."""

            response = self.model.generate_content(
                prompt,
                generation_config=genai.types.GenerationConfig(
                    temperature=0.2,
                    max_output_tokens=6144,
                )
            )
            
            if response.text:
                return json.loads(response.text)
            else:
                return None
                
        except Exception as e:
            logger.error(f"Error creating study outline: {e}")
            return None
