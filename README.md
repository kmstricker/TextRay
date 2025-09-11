# TextRay

**AI-powered veterinary radiology study guide generator**

TextRay is a specialized, single-user web application designed to transform dense veterinary radiology textbooks into structured, digestible study guide outlines using artificial intelligence.

## 🎯 Overview

TextRay uses AI to "see through" text, revealing underlying structure and key diagnostic information—much like an X-ray reveals anatomical structures. The application processes large PDF veterinary radiology textbooks and generates organized study materials for board exam preparation and clinical reference.

## 📋 Features

- **PDF Upload & Processing**: Direct-to-cloud upload with real-time progress tracking
- **AI-Powered Analysis**: Uses Google Gemini 1.5 Flash for intelligent content extraction
- **Interactive Outline Generation**: Collapsible, nested study guide structure
- **Export Options**: Generate clean PDFs or Google Slides presentations
- **Asynchronous Processing**: Long-running jobs handled by background workers

## 🏗️ Architecture

This is a **decoupled, asynchronous system** with two main components:

### Frontend (`packages/web/`)
- **Framework**: Next.js (T3 Stack) with TypeScript
- **Styling**: Tailwind CSS
- **API**: tRPC for type-safe client-server communication
- **Database**: PostgreSQL (via Neon)
- **Hosting**: Vercel

### Backend (`packages/worker/`)
- **Language**: Python
- **Framework**: FastAPI + Celery for task queue
- **Infrastructure**: Google Compute Engine with NVIDIA T4 GPU
- **AI Processing**: marker-pdf + Google Gemini API
- **Vector Storage**: Pinecone
- **File Storage**: Google Cloud Storage

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- Python 3.9+
- Redis (for task queue)
- PostgreSQL (for metadata)
- Google Cloud Project with enabled APIs

### Frontend Setup

```bash
cd packages/web
npm install
cp .env.example .env.local
# Edit .env.local with your configuration
npm run dev
```

### Backend Setup

```bash
cd packages/worker
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your configuration
python main.py
```

### Start Celery Worker

```bash
cd packages/worker
celery -A src.textray_worker.core.celery:celery_app worker --loglevel=info
```

## 📁 Project Structure

```
textray/
├── packages/
│   ├── web/                 # Next.js Frontend
│   │   ├── src/
│   │   │   ├── app/         # Next.js App Router
│   │   │   ├── components/  # React components
│   │   │   ├── lib/         # Utilities
│   │   │   └── server/      # tRPC backend
│   │   └── package.json
│   └── worker/              # Python Backend
│       ├── src/textray_worker/
│       │   ├── tasks/       # Celery tasks
│       │   ├── core/        # App configuration
│       │   ├── services/    # External service clients
│       │   └── utils/       # Helper functions
│       ├── tests/
│       ├── Dockerfile
│       └── requirements.txt
├── docs/                    # Project documentation
├── package.json            # Root workspace config
└── pnpm-workspace.yaml     # Workspace definition
```

## 🔧 Development Workflow

### Code Quality
- **Frontend**: ESLint + Prettier
- **Backend**: Black + isort
- **File Limit**: 250 lines max per file
- **Documentation**: TSDoc (TS) + Google Style (Python)

### Git Workflow
```bash
git checkout -b feature/your-feature-name
# Make changes
git commit -m "feat: add your feature description"
git push origin feature/your-feature-name
```

## 🌍 Environment Variables

### Frontend (`.env.local`)
```env
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=your-secret
GOOGLE_CLOUD_PROJECT_ID=your-project
REDIS_URL=redis://localhost:6379
```

### Backend (`.env`)
```env
REDIS_URL=redis://localhost:6379
GEMINI_API_KEY=your-api-key
PINECONE_API_KEY=your-api-key
GOOGLE_CLOUD_STORAGE_BUCKET=your-bucket
```

## 🚀 Deployment

### Frontend
Deploy to Vercel with automatic Git integration.

### Backend
Deploy as Docker container to Google Compute Engine:
```bash
cd packages/worker
docker build -t textray-worker .
docker run --gpus all textray-worker
```

## 📖 Documentation

- [Product Requirements](docs/PRD)
- [Technical Stack](docs/TechStack)
- [Best Practices](docs/BestPractices)
- [Development Guidelines](docs/Housekeeping)

## 🤝 Contributing

This is currently a single-user application for personal use. Contribution guidelines may be added in future versions.

## 📄 License

MIT License - See LICENSE file for details.

---

**Built with ❤️ for veterinary professionals studying radiology**
