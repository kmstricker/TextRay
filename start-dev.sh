#!/bin/bash

# TextRay Development Startup Script
# This script starts all necessary services for local development

echo "🚀 Starting TextRay Development Environment"
echo "=========================================="

# Check if Redis is running
if ! redis-cli ping > /dev/null 2>&1; then
    echo "❌ Redis is not running. Please start Redis first:"
    echo "   brew install redis && brew services start redis"
    echo "   or"
    echo "   docker run -d -p 6379:6379 redis:alpine"
    exit 1
fi

echo "✅ Redis is running"

# Check if PostgreSQL is available
if ! pg_isready > /dev/null 2>&1; then
    echo "⚠️  PostgreSQL is not running. Make sure your database is available."
fi

# Start the frontend in a new terminal
echo "🌐 Starting Next.js frontend..."
cd packages/web
npm run dev &
FRONTEND_PID=$!

# Start the worker (if Python environment is set up)
echo "🔧 Starting Python worker..."
cd ../worker
if [ -f "requirements.txt" ]; then
    if command -v celery &> /dev/null; then
        celery -A src.textray_worker.core.celery:celery_app worker --loglevel=info &
        WORKER_PID=$!
        echo "✅ Celery worker started"
    else
        echo "⚠️  Celery not found. Install with: pip install -r requirements.txt"
    fi
fi

echo ""
echo "🎉 Development environment started!"
echo "   Frontend: http://localhost:3000"
echo "   Redis: localhost:6379"
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for interrupt
trap "echo '🛑 Stopping services...'; kill $FRONTEND_PID $WORKER_PID 2>/dev/null; exit" INT
wait
