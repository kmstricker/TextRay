# TextRay Worker Dockerfile
# Optimized for Google Compute Engine with GPU support for marker-pdf

FROM nvidia/cuda:12.1.0-devel-ubuntu22.04

# Set environment variables
ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Install system dependencies
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-dev \
    build-essential \
    git \
    wget \
    curl \
    poppler-utils \
    tesseract-ocr \
    tesseract-ocr-eng \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Create app directory
WORKDIR /app
COPY gcp-service-account.json /app/gcp-service-account.json
ENV GOOGLE_APPLICATION_CREDENTIALS="/app/gcp-service-account.json"
# Copy requirements first for better caching
COPY requirements.txt .

# Install Python dependencies
RUN pip3 install --no-cache-dir -r requirements.txt

# Install marker-pdf with GPU support
RUN pip3 install --no-cache-dir marker-pdf[gpu]

# Copy application code
COPY src/ ./src/
COPY main.py .

# Create non-root user for security
RUN useradd -m -u 1000 textray && \
    chown -R textray:textray /app

USER textray

# Health check
HEALTHCHECK --interval=30s --timeout=30s --start-period=5s --retries=3 \
    CMD python3 -c "from src.textray_worker.core.celery import celery_app; print('Worker healthy')"

# Default command
CMD ["celery", "-A", "src.textray_worker.core.celery.celery_app", "worker", "--loglevel=info"]