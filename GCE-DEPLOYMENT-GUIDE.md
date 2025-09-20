# 🚀 TextRay GCE Deployment Guide

This guide walks you through deploying the TextRay worker with NVIDIA GPU support on Google Compute Engine.

## 📋 Prerequisites

- Google Cloud CLI installed and authenticated
- Project with billing enabled
- Required APIs enabled (Compute Engine, Secret Manager, Artifact Registry)
- Service account created with proper permissions

## 🔧 Quick Setup

### 1. Set Up Secrets

First, configure your secrets in Google Secret Manager:

```bash
./setup-secrets.sh
```

This script will prompt you for:
- **Redis URL**: Your Upstash Redis connection string
- **Gemini API Key**: Your Google AI Studio API key  
- **Pinecone API Key**: Your Pinecone vector database key
- **Database URL**: Your PostgreSQL connection string

### 2. Update Instance Template

Deploy the new startup script to your GCE template:

```bash
./update-gce-template.sh
```

This will:
- Create a new instance template with NVIDIA GPU support
- Include the comprehensive startup script
- Configure proper machine specs (n1-standard-4 + T4 GPU)

### 3. Test the Deployment

Create a test VM to verify everything works:

```bash
# Replace with your actual zone
gcloud compute instances create textray-worker-test \
  --source-instance-template=textray-worker-template \
  --zone=us-south1-a
```

### 4. Monitor Startup Process

Watch the startup script execution:

```bash
# SSH into the VM
gcloud compute ssh textray-worker-test --zone=us-south1-a

# Monitor startup logs
sudo tail -f /var/log/syslog | grep startup-script

# Check if startup completed
cat /var/log/textray-startup-complete

# Verify container is running
docker ps
docker logs textray-worker
```

## 📁 File Overview

### `gce-startup-script.sh`
Comprehensive startup script that:
- ✅ Installs NVIDIA drivers using Google's optimized method
- ✅ Installs Docker and NVIDIA Container Toolkit  
- ✅ Configures GPU access for containers
- ✅ Fetches secrets from Secret Manager
- ✅ Pulls and runs the TextRay worker container
- ✅ Sets up health monitoring and log rotation

### `update-gce-template.sh`
Helper script to:
- Create/update GCE instance templates
- Apply the startup script
- Configure GPU and machine specifications
- Set proper labels and metadata

### `setup-secrets.sh`
Secret management script to:
- Create secrets in Google Secret Manager
- Grant access to service accounts
- Validate secret accessibility

## 🔍 Troubleshooting

### Container Won't Start

1. **Check NVIDIA drivers**:
   ```bash
   nvidia-smi
   ```

2. **Test GPU in Docker**:
   ```bash
   docker run --rm --gpus all nvidia/cuda:12.1.0-base-ubuntu22.04 nvidia-smi
   ```

3. **Check container logs**:
   ```bash
   docker logs textray-worker
   ```

### Startup Script Issues

1. **Monitor startup progress**:
   ```bash
   sudo tail -f /var/log/syslog | grep startup-script
   ```

2. **Check for errors**:
   ```bash
   sudo journalctl -u google-startup-scripts.service
   ```

### Secret Access Issues

1. **Test secret access**:
   ```bash
   gcloud secrets versions access latest --secret=textray-redis-url
   ```

2. **Check service account permissions**:
   ```bash
   gcloud projects get-iam-policy textray-production
   ```

## 🎯 Expected Results

After successful deployment:

1. **VM boots and runs startup script** (~5-10 minutes)
2. **NVIDIA drivers installed** - `nvidia-smi` shows T4 GPU
3. **Docker container running** - `docker ps` shows `textray-worker`
4. **Celery worker active** - Container logs show worker startup
5. **GPU accessible** - Container can run `nvidia-smi`
6. **Health monitoring active** - Cron job checks every 5 minutes

## 🔄 Production Deployment

### For Managed Instance Groups

1. **Update the instance group**:
   ```bash
   gcloud compute instance-groups managed set-instance-template \
     your-instance-group-name \
     --template=textray-worker-template \
     --zone=us-south1-a
   ```

2. **Rolling update** (optional):
   ```bash
   gcloud compute instance-groups managed rolling-action start-update \
     your-instance-group-name \
     --version=template=textray-worker-template \
     --zone=us-south1-a
   ```

### For Single Instances

1. **Delete old instance**:
   ```bash
   gcloud compute instances delete old-worker-instance --zone=us-south1-a
   ```

2. **Create new instance**:
   ```bash
   gcloud compute instances create textray-worker-prod \
     --source-instance-template=textray-worker-template \
     --zone=us-south1-a
   ```

## 📊 Monitoring

### Health Checks

The startup script creates a health check at `/usr/local/bin/textray-health-check.sh` that runs every 5 minutes and checks:
- Container is running
- Container is healthy
- GPU is accessible

### Log Locations

- **Startup logs**: `/var/log/syslog` (filter by `startup-script`)
- **Container logs**: `docker logs textray-worker`
- **Health check logs**: `/var/log/textray-health.log`
- **Completion marker**: `/var/log/textray-startup-complete`

## 🚨 Important Notes

1. **Spot VMs**: The startup script runs on every boot, making Spot VMs fully ephemeral
2. **Secrets**: Never hardcode secrets - always use Secret Manager
3. **GPU Memory**: Container is limited to 12GB RAM to prevent OOM issues
4. **Auto-restart**: Container restarts automatically unless manually stopped
5. **Log Rotation**: Docker logs are rotated daily to prevent disk space issues

## 🆘 Emergency Recovery

If the worker stops processing jobs:

1. **Quick restart**:
   ```bash
   docker restart textray-worker
   ```

2. **Full rebuild**:
   ```bash
   docker stop textray-worker
   docker rm textray-worker
   # Re-run the startup script or reboot the VM
   ```

3. **New VM**:
   ```bash
   # Delete problematic VM and create new one
   gcloud compute instances delete textray-worker-prod --zone=us-south1-a
   gcloud compute instances create textray-worker-prod \
     --source-instance-template=textray-worker-template \
     --zone=us-south1-a
   ```

