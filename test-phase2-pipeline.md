# Phase 2 End-to-End Testing Guide

## 🎯 Test Objective
Verify that the complete PDF to Markdown conversion pipeline works from frontend upload to worker processing.

## 📋 Test Steps

### Step 1: Start the Development Environment
```bash
# Terminal 1: Start the frontend
cd packages/web
npm run dev

# Terminal 2: Verify worker is running
# Check GCE instance status in Google Cloud Console
```

### Step 2: Prepare Test PDF
- Use a small PDF file (1-5 MB) for faster testing
- Recommended: A simple 2-3 page document with text and images
- Avoid very large files for initial testing

### Step 3: Execute the Test
1. **Navigate to**: http://localhost:3000
2. **Upload PDF**: Drag and drop or click to select your test PDF
3. **Click**: "Process Textbook" button
4. **Observe**: Upload progress and status changes

### Step 4: Monitor the Pipeline

#### Frontend Monitoring:
- ✅ Upload progress bar (0-100%)
- ✅ Status changes: "Uploading file" → "Starting job" → "Upload complete"
- ✅ JobStatus component appears with polling
- ✅ Status progression: QUEUED → CONVERTING → COMPLETE

#### Backend Monitoring:
- ✅ Check database for job record creation
- ✅ Verify Celery task was sent to Redis queue
- ✅ Monitor worker logs for processing steps

#### Infrastructure Monitoring:
- ✅ GCE instance receives and processes the task
- ✅ PDF downloaded from GCS to worker
- ✅ marker-pdf conversion executes
- ✅ Markdown uploaded back to GCS

## 🔍 Success Criteria

### ✅ **PASS Conditions:**
1. **Upload completes** without errors (100% progress)
2. **Job record created** in PostgreSQL database
3. **Celery task triggered** and sent to Redis
4. **Worker processes** the PDF (visible in GCE logs)
5. **Status updates** from QUEUED → CONVERTING → COMPLETE
6. **Markdown file** appears in GCS bucket
7. **No error messages** in frontend or backend logs

### ❌ **FAIL Conditions:**
- Upload fails or stalls
- Job status stuck on QUEUED
- Worker doesn't receive task
- Conversion fails (status goes to FAILED)
- No Markdown file created in GCS

## 🛠️ Debugging Tools

### Database Query (Check Job Status):
```sql
SELECT id, filename, status, status_message, created_at, updated_at 
FROM textray_job 
ORDER BY created_at DESC 
LIMIT 5;
```

### GCS Bucket Check:
```bash
# List recent uploads
gsutil ls -l gs://textray-uploads-ks-20250911/uploads/
gsutil ls -l gs://textray-uploads-ks-20250911/uploads/ | grep .md
```

### Redis Queue Check:
```bash
# Connect to Redis and check queue
redis-cli -u "your-redis-url"
LLEN celery
KEYS *
```

### GCE Worker Logs:
```bash
# SSH into worker instance
gcloud compute ssh textray-worker-instance --zone=your-zone

# Check Docker logs
sudo docker logs textray-worker-container
```

## 📊 Expected Timeline
- **Upload**: 10-30 seconds (depending on file size)
- **Queue Processing**: 5-10 seconds
- **PDF Conversion**: 30-120 seconds (depending on PDF complexity)
- **Total Time**: 1-3 minutes for small test PDF

## 🎉 Success Visualization
When the test passes, you should see:
1. **Frontend**: Green "Complete" status with checkmark
2. **Database**: Job record with status="COMPLETE"
3. **GCS**: Both original PDF and generated .md file
4. **Logs**: Clean processing logs without errors
