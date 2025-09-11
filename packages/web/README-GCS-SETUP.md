# Google Cloud Storage Setup for TextRay

## CORS Configuration

To allow the frontend to upload files directly to GCS, you need to configure CORS on your bucket.

### Steps:

1. **Install Google Cloud CLI** (if not already installed):
   ```bash
   # Follow instructions at: https://cloud.google.com/sdk/docs/install
   ```

2. **Authenticate with Google Cloud**:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_PROJECT_ID
   ```

3. **Apply CORS configuration to your bucket**:
   ```bash
   gsutil cors set gcs-cors-config.json gs://YOUR_BUCKET_NAME
   ```

4. **Verify CORS configuration**:
   ```bash
   gsutil cors get gs://YOUR_BUCKET_NAME
   ```

### Environment Variables

Make sure your `.env.local` file includes:

```env
GOOGLE_APPLICATION_CREDENTIALS="/path/to/your/service-account-key.json"
GOOGLE_CLOUD_PROJECT_ID="your-gcp-project-id"
GOOGLE_CLOUD_STORAGE_BUCKET="your-gcs-bucket-name"
```

### Service Account Permissions

Your service account needs the following IAM roles:
- `Storage Object Admin` (for generating signed URLs and managing objects)
- `Storage Legacy Bucket Reader` (for bucket access)

### Testing the Setup

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open http://localhost:3000 and try uploading a PDF file
3. Check the browser network tab for any CORS errors
4. Verify files appear in your GCS bucket
