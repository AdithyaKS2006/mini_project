#!/bin/bash
set -e

echo "╔══════════════════════════════════════════╗"
echo "║     CyberNyaya — Demo Startup Script     ║"
echo "║   Cybercrime Investigation Platform       ║"
echo "╚══════════════════════════════════════════╝"

PROJECT_DIR="/home/adithya-k-s/PROJECTS/cyber"
cd "$PROJECT_DIR"

echo "[1/6] Activating virtual environment..."
source venv/bin/activate 2>/dev/null || {
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt -q
}

echo "[2/6] Running migrations..."
python manage.py migrate

echo "[3/6] Seeding demo data..."
python manage.py seed_cybernyaya_demo

echo "[4/6] Checking ML models..."
if ls ml_models/saved_models/*.pkl 1>/dev/null 2>&1; then
    echo "  ML models found ✓"
else
    echo "  Training ML models (first run, takes 5-10 minutes)..."
    python ml_models/scripts/generate_training_data.py
    python ml_models/scripts/train_models.py
fi

echo "[5/6] Starting backend..."
redis-server --daemonize yes 2>/dev/null || true
pkill -f "daphne" 2>/dev/null || true
pkill -f "celery worker" 2>/dev/null || true
celery -A cybersandbox worker -l error --detach \
    --logfile=/tmp/cn_celery.log \
    --pidfile=/tmp/cn_celery.pid 2>/dev/null || true
nohup daphne -p 8000 cybersandbox.asgi:application \
    > /tmp/cn_backend.log 2>&1 &
sleep 3

# Verify backend started
curl -sf http://localhost:8000/api/v1/health/ > /dev/null || {
    echo "❌ Backend failed to start. Check: tail -20 /tmp/cn_backend.log"
    exit 1
}
echo "  Backend running ✓"

echo "[6/6] Starting frontend..."
pkill -f "vite" 2>/dev/null || true
nohup npm run dev > /tmp/cn_frontend.log 2>&1 &
sleep 4
echo "  Frontend running ✓"

echo ""
echo "╔══════════════════════════════════════════════════════╗"
echo "║              🚀 CyberNyaya READY FOR DEMO            ║"
echo "╠══════════════════════════════════════════════════════╣"
echo "║                                                      ║"
echo "║  🌐 Open in browser: http://localhost:3000           ║"
echo "║  📚 API Docs:        http://localhost:8000/api/docs/ ║"
echo "║                                                      ║"
echo "║  LOGIN CREDENTIALS:                                  ║"
echo "║  👮 Inspector (Admin):  admin@cybernyaya.demo        ║"
echo "║  🔰 Supervisor:         si@cybernyaya.demo           ║"
echo "║  👮 Officer:            analyst@cybernyaya.demo      ║"
echo "║  🔑 Password (all):     DemoSecure2026!              ║"
echo "║                                                      ║"
echo "╚══════════════════════════════════════════════════════╝"
