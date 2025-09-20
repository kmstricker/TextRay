#!/bin/bash

# TextRay GCE Instance Template Update Script
# This script updates your GCE instance template with the new startup script

set -e

# Configuration
TEMPLATE_NAME="textray-worker-template"
PROJECT_ID="textray-production"  # Update this with your actual project ID
REGION="us-south1"
ZONE="us-south1-a"  # Update this with your preferred zone
STARTUP_SCRIPT_FILE="gce-startup-script.sh"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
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

log "🚀 Updating TextRay GCE Instance Template"
log "========================================="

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

# Check if startup script exists
if [[ ! -f "$STARTUP_SCRIPT_FILE" ]]; then
    error "Startup script not found: $STARTUP_SCRIPT_FILE"
    exit 1
fi

log "✅ Startup script found: $STARTUP_SCRIPT_FILE"

# Validate startup script syntax
log "🔍 Validating startup script syntax..."
if bash -n "$STARTUP_SCRIPT_FILE"; then
    log "✅ Startup script syntax is valid"
else
    error "Startup script has syntax errors"
    exit 1
fi

# Check if template exists
log "🔍 Checking if instance template exists..."
if gcloud compute instance-templates describe "$TEMPLATE_NAME" --region="$REGION" &>/dev/null; then
    warn "Instance template '$TEMPLATE_NAME' already exists"
    echo "Do you want to create a new version? (y/N)"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        log "Aborted by user"
        exit 0
    fi
    
    # Create new template with timestamp
    TIMESTAMP=$(date +%Y%m%d-%H%M%S)
    NEW_TEMPLATE_NAME="${TEMPLATE_NAME}-${TIMESTAMP}"
    log "Creating new template: $NEW_TEMPLATE_NAME"
    TEMPLATE_NAME="$NEW_TEMPLATE_NAME"
fi

# Create the instance template
log "🏗️ Creating GCE instance template..."
gcloud compute instance-templates create "$TEMPLATE_NAME" \
    --region="$REGION" \
    --machine-type=n1-standard-4 \
    --network-interface=network-tier=PREMIUM,subnet=default \
    --maintenance-policy=TERMINATE \
    --provisioning-model=SPOT \
    --instance-termination-action=DELETE \
    --service-account=textray-service-account@${PROJECT_ID}.iam.gserviceaccount.com \
    --scopes=https://www.googleapis.com/auth/cloud-platform \
    --accelerator=count=1,type=nvidia-tesla-t4 \
    --create-disk=auto-delete=yes,boot=yes,device-name=textray-worker-boot,image=projects/ubuntu-os-cloud/global/images/family/ubuntu-2204-lts,mode=rw,size=50,type=pd-balanced \
    --no-shielded-secure-boot \
    --shielded-vtpm \
    --shielded-integrity-monitoring \
    --reservation-affinity=any \
    --metadata-from-file=startup-script="$STARTUP_SCRIPT_FILE" \
    --labels=project=textray,environment=production,component=worker

if [[ $? -eq 0 ]]; then
    log "✅ Instance template created successfully: $TEMPLATE_NAME"
else
    error "Failed to create instance template"
    exit 1
fi

# Show template details
log "📋 Template details:"
gcloud compute instance-templates describe "$TEMPLATE_NAME" --region="$REGION" --format="table(
    name,
    properties.machineType.basename(),
    properties.disks[0].initializeParams.diskSizeGb,
    properties.guestAccelerators[0].acceleratorType.basename(),
    properties.scheduling.provisioningModel
)"

log "🎉 Template update completed!"
echo ""
echo "Next steps:"
echo "1. Test the template by creating a VM instance:"
echo "   gcloud compute instances create textray-worker-test \\"
echo "     --source-instance-template=$TEMPLATE_NAME \\"
echo "     --zone=$ZONE"
echo ""
echo "2. Monitor the startup process:"
echo "   gcloud compute ssh textray-worker-test --zone=$ZONE \\"
echo "     --command='sudo tail -f /var/log/syslog | grep startup-script'"
echo ""
echo "3. If testing is successful, update your managed instance group (if using):"
echo "   gcloud compute instance-groups managed set-instance-template \\"
echo "     your-instance-group-name \\"
echo "     --template=$TEMPLATE_NAME \\"
echo "     --zone=$ZONE"

