# Google Compute Engine (GCE) Instance Template Setup

This document outlines the configuration for the production VM instance template used to run the TextRay worker. This was configured manually in the Google Cloud Console.

- **Template Name:** `textray-worker-template`
- **Machine Series:** N1
- **Machine Type:** `n1-standard-4` (4 vCPU, 15 GB memory)
- **GPU:** 1 x NVIDIA T4
- **Boot Disk:** Ubuntu 22.04 LTS, 50 GB
- **Service Account:** `textray-service-account`
- **Access Scopes:** "Allow full access to all Cloud APIs"
- **Provisioning Model:** Spot VM
- **Startup Script:** The template uses a startup script that installs Docker, the NVIDIA Container Toolkit, fetches secrets from Secret Manager, pulls the latest `textray-worker` image from Artifact Registry, and runs the container.