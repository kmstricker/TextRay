#!/bin/bash

# TextRay Worker GCE Startup Script
# This script configures a fresh Ubuntu 22.04 VM with NVIDIA T4 GPU for TextRay worker
# Designed for Google Compute Engine Spot VMs with ephemeral configuration

set -e  # Exit on any error

# Logging function
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1"
}

log "🚀 Starting TextRay Worker VM setup..."

# Update system packages
log "📦 Updating system packages..."
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get upgrade -y

# Install essential packages
log "🔧 Installing essential packages..."
apt-get install -y \
    curl \
    wget \
    gnupg \
    lsb-release \
    ca-certificates \
    software-properties-common \
    build-essential \
    python3 \
    python3-pip \
    unzip

# Install Google Cloud CLI (if not already installed)
log "☁️ Installing Google Cloud CLI..."
if ! command -v gcloud &> /dev/null; then
    curl https://packages.cloud.google.com/apt/doc/apt-key.gpg | gpg --dearmor -o /usr/share/keyrings/cloud.google.gpg
    echo "deb [signed-by=/usr/share/keyrings/cloud.google.gpg] https://packages.cloud.google.com/apt cloud-sdk main" | tee -a /etc/apt/sources.list.d/google-cloud-sdk.list
    apt-get update
    apt-get install -y google-cloud-cli
fi

# Install NVIDIA drivers using Google Cloud's optimized method
log "🎮 Installing NVIDIA drivers..."
if ! command -v nvidia-smi &> /dev/null; then
    # Download and run Google's GPU driver installation script
    curl -O https://raw.githubusercontent.com/GoogleCloudPlatform/compute-gpu-installation/main/linux/install_gpu_driver.py
    python3 install_gpu_driver.py --driver-version=latest
    
    # Verify NVIDIA driver installation
    if command -v nvidia-smi &> /dev/null; then
        log "✅ NVIDIA drivers installed successfully"
        nvidia-smi
    else
        log "❌ NVIDIA driver installation failed"
        exit 1
    fi
else
    log "✅ NVIDIA drivers already installed"
fi

# Install Docker
log "🐳 Installing Docker..."
if ! command -v docker &> /dev/null; then
    # Add Docker's official GPG key
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
    
    # Add Docker repository
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
    
    # Install Docker
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    
    # Start and enable Docker
    systemctl start docker
    systemctl enable docker
    
    log "✅ Docker installed successfully"
else
    log "✅ Docker already installed"
fi

# Install NVIDIA Container Toolkit
log "🔌 Installing NVIDIA Container Toolkit..."
if ! command -v nvidia-ctk &> /dev/null; then
    # Add NVIDIA package repository
    distribution=$(. /etc/os-release;echo $ID$VERSION_ID) \
        && curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey | gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg \
        && curl -s -L https://nvidia.github.io/libnvidia-container/$distribution/libnvidia-container.list | \
            sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' | \
            tee /etc/apt/sources.list.d/nvidia-container-toolkit.list
    
    # Install NVIDIA Container Toolkit
    apt-get update
    apt-get install -y nvidia-container-toolkit
    
    # Configure Docker to use NVIDIA runtime
    nvidia-ctk runtime configure --runtime=docker
    systemctl restart docker
    
    log "✅ NVIDIA Container Toolkit installed successfully"
else
    log "✅ NVIDIA Container Toolkit already installed"
fi

# Test GPU access in Docker
log "🧪 Testing GPU access in Docker..."
if docker run --rm --gpus all nvidia/cuda:12.1.0-base-ubuntu22.04 nvidia-smi; then
    log "✅ GPU access in Docker verified successfully"
else
    log "❌ GPU access in Docker failed"
    exit 1
fi

# Configure Docker for Artifact Registry
log "🔐 Configuring Docker for Google Artifact Registry..."
gcloud auth configure-docker us-south1-docker.pkg.dev --quiet

# Fetch secrets from Secret Manager
log "🔑 Fetching secrets from Secret Manager..."
PROJECT_ID=$(gcloud config get-value project)

# Function to get secret from Secret Manager
get_secret() {
    local secret_name=$1
    gcloud secrets versions access latest --secret="$secret_name" --project="$PROJECT_ID" 2>/dev/null || echo ""
}

# Fetch required secrets
REDIS_URL=$(get_secret "textray-redis-url")
GEMINI_API_KEY=$(get_secret "textray-gemini-api-key")
PINECONE_API_KEY=$(get_secret "textray-pinecone-api-key")
DATABASE_URL=$(get_secret "textray-database-url")

# Validate that we have the required secrets
if [[ -z "$REDIS_URL" ]]; then
    log "❌ Failed to fetch REDIS_URL from Secret Manager"
    exit 1
fi

if [[ -z "$GEMINI_API_KEY" ]]; then
    log "❌ Failed to fetch GEMINI_API_KEY from Secret Manager"
    exit 1
fi

log "✅ Secrets fetched successfully"

# Pull the latest TextRay worker image
log "📥 Pulling TextRay worker Docker image..."
WORKER_IMAGE="us-south1-docker.pkg.dev/textray-production/textray-docker-repo/textray-worker:latest"

if docker pull "$WORKER_IMAGE"; then
    log "✅ Docker image pulled successfully"
else
    log "❌ Failed to pull Docker image"
    exit 1
fi

# Stop any existing TextRay worker container
log "🛑 Stopping any existing TextRay worker containers..."
docker stop textray-worker 2>/dev/null || true
docker rm textray-worker 2>/dev/null || true

# Run the TextRay worker container
log "🚀 Starting TextRay worker container..."
docker run \
    --gpus all \
    -d \
    --restart=unless-stopped \
    --name textray-worker \
    --memory=12g \
    --memory-swap=14g \
    -e REDIS_URL="$REDIS_URL" \
    -e GEMINI_API_KEY="$GEMINI_API_KEY" \
    -e PINECONE_API_KEY="$PINECONE_API_KEY" \
    -e DATABASE_URL="$DATABASE_URL" \
    -e GOOGLE_CLOUD_PROJECT_ID="$PROJECT_ID" \
    -e PYTHONUNBUFFERED=1 \
    -e CELERY_LOG_LEVEL=INFO \
    "$WORKER_IMAGE"

# Wait a moment for container to start
sleep 10

# Verify container is running
if docker ps | grep -q textray-worker; then
    log "✅ TextRay worker container started successfully"
    
    # Show container logs
    log "📋 Container logs:"
    docker logs textray-worker --tail=20
    
    # Show container status
    log "📊 Container status:"
    docker ps --filter name=textray-worker --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
else
    log "❌ TextRay worker container failed to start"
    log "📋 Container logs:"
    docker logs textray-worker 2>/dev/null || echo "No logs available"
    exit 1
fi

# Setup log rotation for Docker containers
log "📝 Setting up log rotation..."
cat > /etc/logrotate.d/docker-container << EOF
/var/lib/docker/containers/*/*.log {
    rotate 7
    daily
    compress
    size=1M
    missingok
    delaycompress
    copytruncate
}
EOF

# Create a health check script
log "🏥 Creating health check script..."
cat > /usr/local/bin/textray-health-check.sh << 'EOF'
#!/bin/bash
# TextRay Worker Health Check

CONTAINER_NAME="textray-worker"

# Check if container is running
if ! docker ps --filter name="$CONTAINER_NAME" --format "{{.Names}}" | grep -q "^$CONTAINER_NAME$"; then
    echo "ERROR: TextRay worker container is not running"
    exit 1
fi

# Check container health
HEALTH_STATUS=$(docker inspect --format='{{.State.Health.Status}}' "$CONTAINER_NAME" 2>/dev/null || echo "unknown")
if [[ "$HEALTH_STATUS" == "unhealthy" ]]; then
    echo "ERROR: TextRay worker container is unhealthy"
    exit 1
fi

# Check if GPU is accessible
if ! docker exec "$CONTAINER_NAME" nvidia-smi > /dev/null 2>&1; then
    echo "ERROR: GPU not accessible in container"
    exit 1
fi

echo "OK: TextRay worker is healthy"
exit 0
EOF

chmod +x /usr/local/bin/textray-health-check.sh

# Setup monitoring cron job
log "⏰ Setting up monitoring cron job..."
(crontab -l 2>/dev/null; echo "*/5 * * * * /usr/local/bin/textray-health-check.sh >> /var/log/textray-health.log 2>&1") | crontab -

# Create startup completion marker
log "✅ Creating startup completion marker..."
echo "$(date)" > /var/log/textray-startup-complete

log "🎉 TextRay Worker VM setup completed successfully!"
log "📊 Final system status:"
echo "GPU Status:"
nvidia-smi --query-gpu=name,memory.total,memory.used --format=csv,noheader,nounits
echo ""
echo "Docker Status:"
docker ps --filter name=textray-worker --format "table {{.Names}}\t{{.Status}}\t{{.Image}}"
echo ""
echo "Container Logs (last 10 lines):"
docker logs textray-worker --tail=10

log "🚀 TextRay worker is ready to process jobs!"

