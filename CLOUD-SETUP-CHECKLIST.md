# 🚀 TextRay Cloud Services Setup Checklist

Follow this checklist step by step to set up all required cloud services.

## ✅ Step 1: Google Cloud Platform

### 1.1 Create Project
- [ ] Go to https://console.cloud.google.com/
- [ ] Create new project: `textray-production`
- [ ] Note down Project ID: `_________________`
- [ ] Enable billing account

### 1.2 Enable APIs
- [ ] Cloud Storage API
- [ ] Cloud Storage JSON API
- [ ] Google Slides API
- [ ] Google Drive API
- [ ] Compute Engine API

### 1.3 Create Service Account
- [ ] Go to IAM & Admin → Service Accounts
- [ ] Create: `textray-service-account`
- [ ] Add roles:
  - [ ] Storage Admin
  - [ ] Storage Object Admin
  - [ ] Storage Legacy Bucket Reader
  - [ ] Editor

### 1.4 Download Service Account Key
- [ ] Generate JSON key
- [ ] Save as: `packages/web/gcp-service-account.json`
- [ ] ⚠️ Never commit this file to git!

## ✅ Step 2: Google Cloud Storage

### 2.1 Create Bucket
- [ ] Go to Cloud Storage → Buckets
- [ ] Name: `textray-uploads-[YOUR-UNIQUE-ID]`
- [ ] Region: `_________________`
- [ ] Storage Class: Standard
- [ ] Access Control: Uniform

### 2.2 Configure CORS
- [ ] Install Google Cloud CLI
- [ ] Run: `gcloud auth login`
- [ ] Edit `gcs-setup-commands.sh` with your values
- [ ] Run: `./gcs-setup-commands.sh`

## ✅ Step 3: Redis (Choose One)

### Option A: Local Redis
- [ ] Download from: https://github.com/microsoftarchive/redis/releases
- [ ] Install and start service
- [ ] Test: `redis-cli ping` should return `PONG`

### Option B: Upstash (Cloud)
- [ ] Sign up at: https://upstash.com/
- [ ] Create database: `textray-redis`
- [ ] Copy connection URL: `_________________`

## ✅ Step 4: PostgreSQL (Choose One)

### Option A: Local PostgreSQL
- [ ] Install PostgreSQL
- [ ] Create database: `textray_dev`
- [ ] Create user: `textray_user`
- [ ] Connection string: `postgresql://textray_user:password@localhost:5432/textray_dev`

### Option B: Neon (Cloud)
- [ ] Sign up at: https://neon.tech/
- [ ] Create project: `textray`
- [ ] Copy connection string: `_________________`

## ✅ Step 5: Update Environment Variables

- [ ] Copy `.env.local.template` to `.env.local`
- [ ] Fill in all your actual values:

```env
DATABASE_URL="your-actual-database-url"
GOOGLE_APPLICATION_CREDENTIALS="./gcp-service-account.json"
GOOGLE_CLOUD_PROJECT_ID="your-actual-project-id"
GOOGLE_CLOUD_STORAGE_BUCKET="your-actual-bucket-name"
REDIS_URL="your-actual-redis-url"
NEXTAUTH_SECRET="generate-a-secure-secret"
```

## ✅ Step 6: Test Setup

- [ ] Run: `npm run dev`
- [ ] Visit: http://localhost:3000
- [ ] Try uploading a PDF file
- [ ] Check for any connection errors

## 🔧 Troubleshooting

### Common Issues:
1. **CORS errors**: Make sure you ran the CORS setup script
2. **Auth errors**: Check service account permissions
3. **Connection errors**: Verify all URLs and credentials
4. **File upload fails**: Check bucket permissions and CORS

### Test Commands:
```bash
# Test Redis connection
redis-cli ping

# Test PostgreSQL connection
psql "your-database-url" -c "SELECT 1;"

# Test Google Cloud auth
gcloud auth list
```

## 📝 Environment Variables Reference

| Variable | Where to Find | Example |
|----------|---------------|---------|
| `GOOGLE_CLOUD_PROJECT_ID` | GCP Console → Project Info | `textray-prod-123456` |
| `GOOGLE_CLOUD_STORAGE_BUCKET` | GCP Console → Cloud Storage | `textray-uploads-abc123` |
| `DATABASE_URL` | Your DB provider dashboard | `postgresql://user:pass@host:5432/db` |
| `REDIS_URL` | Your Redis provider dashboard | `redis://localhost:6379` |

---

**🎯 Once complete, you'll have:**
- ✅ File uploads working to Google Cloud Storage
- ✅ Job tracking in PostgreSQL database  
- ✅ Background processing with Redis queue
- ✅ Full TextRay functionality ready for Phase 2!
