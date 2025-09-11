# Use NVIDIA CUDA base image for GPU support
FROM nvidia/cuda:11.8-devel-ubuntu22.04

# Set environment variables
ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PATH="/opt/conda/bin:$PATH"

# Install system dependencies
RUN apt-get update && apt-get install -y \
    wget \
    curl \
    git \
    build-essential \
    software-properties-common \
    && rm -rf /var/lib/apt/lists/*

# Install Miniconda for Python environment management
RUN wget https://repo.anaconda.com/miniconda/Miniconda3-latest-Linux-x86_64.sh -O /tmp/miniconda.sh \
    && bash /tmp/miniconda.sh -b -p /opt/conda \
    && rm /tmp/miniconda.sh \
    && /opt/conda/bin/conda clean -afy

# Create working directory
WORKDIR /app

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install marker-pdf with GPU support (requires specific CUDA setup)
RUN pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118

# Copy application code
COPY . .

# Create directory for GCP credentials
RUN mkdir -p /app/credentials

# Set Python path
ENV PYTHONPATH="${PYTHONPATH}:/app"

# Expose port for FastAPI (health checks)
EXPOSE 8000

# Default command runs the Celery worker
CMD ["celery", "-A", "src.textray_worker.core.celery:celery_app", "worker", "--loglevel=info", "--concurrency=2"]
