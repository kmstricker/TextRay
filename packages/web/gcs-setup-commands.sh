#!/bin/bash

# TextRay GCS Setup Commands
# Run these commands after installing Google Cloud CLI

echo "🚀 Setting up Google Cloud Storage for TextRay"
echo "=============================================="

# Set your project ID (replace with your actual project ID)
PROJECT_ID="your-project-id-here"
BUCKET_NAME="textray-uploads-your-unique-id"

echo "Setting project..."
gcloud config set project $PROJECT_ID

echo "Applying CORS configuration..."
gsutil cors set gcs-cors-config.json gs://$BUCKET_NAME

echo "Verifying CORS configuration..."
gsutil cors get gs://$BUCKET_NAME

echo "✅ Setup complete!"
echo "📝 Update your .env.local with:"
echo "   GOOGLE_CLOUD_PROJECT_ID=\"$PROJECT_ID\""
echo "   GOOGLE_CLOUD_STORAGE_BUCKET=\"$BUCKET_NAME\""
