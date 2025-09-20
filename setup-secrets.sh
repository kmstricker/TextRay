#!/bin/bash

# TextRay Secret Manager Setup Script
# This script helps you create and manage secrets in Google Secret Manager

set -e

# Configuration
PROJECT_ID="textray-production"  # Update this with your actual project ID

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

log() {
    echo -e "${GREEN}$(date '+%Y-%m-%d %H:%M:%S')${NC} - $1"
}

warn() {
    echo -e "${YELLOW}$(date '+%Y-%m-%d %H:%M:%S')${NC} - ⚠️  $1"
}

error() {
    echo -e "${RED}$(date '+%Y-%m-%d %H:%M:%S')${NC} - ❌ $1"
}

info() {
    echo -e "${BLUE}$(date '+%Y-%m-%d %H:%M:%S')${NC} - ℹ️  $1"
}

log "🔐 Setting up TextRay secrets in Google Secret Manager"
log "===================================================="

# Check if gcloud is installed and authenticated
if ! command -v gcloud &> /dev/null; then
    error "Google Cloud CLI is not installed. Please install it first:"
    echo "https://cloud.google.com/sdk/docs/install"
    exit 1
fi

# Check if authenticated
if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
    error "Not authenticated with Google Cloud. Please run: gcloud auth login"
    exit 1
fi

# Set project
log "Setting project to $PROJECT_ID..."
gcloud config set project "$PROJECT_ID"

# Enable Secret Manager API
log "🔧 Enabling Secret Manager API..."
gcloud services enable secretmanager.googleapis.com

# Function to create or update a secret
create_or_update_secret() {
    local secret_name=$1
    local description=$2
    local prompt_text=$3
    
    echo ""
    info "Setting up secret: $secret_name"
    echo "Description: $description"
    echo ""
    
    # Check if secret already exists
    if gcloud secrets describe "$secret_name" &>/dev/null; then
        warn "Secret '$secret_name' already exists"
        echo "Do you want to update it with a new value? (y/N)"
        read -r response
        if [[ ! "$response" =~ ^[Yy]$ ]]; then
            log "Skipping $secret_name"
            return
        fi
    else
        # Create the secret
        log "Creating secret: $secret_name"
        gcloud secrets create "$secret_name" --data-file=- <<< ""
    fi
    
    # Prompt for the secret value
    echo "$prompt_text"
    echo -n "Enter value: "
    read -r secret_value
    
    if [[ -z "$secret_value" ]]; then
        warn "Empty value provided, skipping $secret_name"
        return
    fi
    
    # Add the secret version
    echo "$secret_value" | gcloud secrets versions add "$secret_name" --data-file=-
    log "✅ Secret '$secret_name' updated successfully"
}

# Create secrets
create_or_update_secret \
    "textray-redis-url" \
    "Redis connection URL for Celery message broker" \
    "Enter your Redis URL (e.g., redis://username:password@host:port or rediss://... for TLS)"

create_or_update_secret \
    "textray-gemini-api-key" \
    "Google Gemini API key for AI processing" \
    "Enter your Google Gemini API key (get it from https://aistudio.google.com/app/apikey)"

create_or_update_secret \
    "textray-pinecone-api-key" \
    "Pinecone API key for vector database" \
    "Enter your Pinecone API key (get it from https://app.pinecone.io/)"

create_or_update_secret \
    "textray-database-url" \
    "PostgreSQL database connection URL" \
    "Enter your database URL (e.g., postgresql://user:password@host:port/database)"

# Grant access to the service account
log "🔑 Granting Secret Manager access to service account..."
SERVICE_ACCOUNT="textray-service-account@${PROJECT_ID}.iam.gserviceaccount.com"

for secret in "textray-redis-url" "textray-gemini-api-key" "textray-pinecone-api-key" "textray-database-url"; do
    if gcloud secrets describe "$secret" &>/dev/null; then
        gcloud secrets add-iam-policy-binding "$secret" \
            --member="serviceAccount:$SERVICE_ACCOUNT" \
            --role="roles/secretmanager.secretAccessor"
        log "✅ Granted access to $secret"
    fi
done

# List all secrets
log "📋 Current secrets:"
gcloud secrets list --filter="name:textray-*" --format="table(name,createTime)"

echo ""
log "🎉 Secret Manager setup completed!"
echo ""
echo "Next steps:"
echo "1. Verify secrets are accessible:"
echo "   gcloud secrets versions access latest --secret=textray-redis-url"
echo ""
echo "2. Test service account access:"
echo "   gcloud auth activate-service-account --key-file=path/to/service-account.json"
echo "   gcloud secrets versions access latest --secret=textray-redis-url"
echo ""
echo "3. Deploy your updated instance template with the startup script"

