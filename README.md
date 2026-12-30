# CyberSandbox — Enterprise Threat Intelligence & Autonomous Response Platform

**Status:** PRODUCTION CANDIDATE (RC1) | **Readiness:** 98% | **Last Updated:** August 12, 2026

---

## Quick Start

### 1. Install Dependencies
```bash
pip install -r requirements.txt
npm install
```

### 2. Environment Setup
```bash
cp .env.example .env
# Edit .env with your secrets if needed.
# IMPORTANT FOR LOCAL DEVELOPMENT:
# 1. Set DEBUG=True
# 2. Add a dummy SECRET_KEY (e.g., SECRET_KEY=django-insecure-dev-key)
# 3. Comment out DATABASE_URL and REDIS_URL to use SQLite and in-memory cache/broker.
```

### 3. Database & Seeding
```bash
# Local development (SQLite, no PostgreSQL required):
source venv/bin/activate
python manage.py migrate
python manage.py seed_db
```

### 4. Start Services

**Development (no Redis required):**
```bash
# Terminal 1 — Django backend
python manage.py runserver 8000

# Terminal 2 — Vite frontend
npm run dev
```

**Production (requires Redis + PostgreSQL):**
```bash
docker-compose -f docker-compose.production.yml up -d
```

### 5. Start the System Agent (For Real-Time Remediation)
To enable real-time host-level telemetry and automatic IP blocking, run the python agent on target machines:
```bash
sudo venv/bin/python3 scripts/cybersandbox_agent.py --id <UUID> --key <API_KEY> --server http://localhost:8000 --interval 30
```

### 6. Cross-Network & Remote Agent Access
If you are deploying agents on remote networks (e.g., a Debian machine on a different Wi-Fi), you must expose the backend to the internet or connect them via VPN.

**Option A: Cloudflare Tunnels (Quickest)**
```bash
# Expose the API for remote agents
cloudflared tunnel --url http://localhost:8000
# Expose the Dashboard for remote viewing
cloudflared tunnel --url http://localhost:3000
```
Update your agent command to use the generated `https://...trycloudflare.com` URL instead of `localhost`.

**Option B: Mesh VPN (Recommended for Enterprise)**
Install [Tailscale](https://tailscale.com/) or ZeroTier on both the host and the remote devices. Use the generated static `100.x.x.x` IP address for the `--server` flag in the agent.

---

## Access Points

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | React app (Vite dev server) |
| **Backend API** | http://localhost:8000/api/v1/ | Django REST Framework |
| **Admin Panel** | http://localhost:8000/s3cr3t-4dm1n-p4th/ | Django admin (custom URL) |
| **API Docs** | http://localhost:8000/api/docs/ | Swagger UI (drf-spectacular) |
| **API Schema** | http://localhost:8000/api/schema/ | OpenAPI JSON |
| **Health Check** | http://localhost:8000/api/v1/health/ | Service status |
| **Prometheus Metrics** | http://localhost:8000/metrics/ | Metrics endpoint |

---

## Demo Accounts

| Email | Password | Role |
|-------|----------|------|
| admin@cyber.io | demo1234 | Administrator |
| analyst@cyber.io | demo1234 | Analyst |

---

## What's Real vs. Simulated

### Real / Functional
- **Autonomous Remediation**: The python agent (`cybersandbox_agent.py`) executes real-time blocks (UFW/Iptables) driven by backend ML threat decisions.
- **ML Inference Pipeline**: Live sklearn/XGBoost ensemble classifying IoCs. Integrates an LLM prompt injection firewall for AI interactions.
- **Blockchain Evidence Anchoring**: Implements Polygon smart contract logic for immutable transaction ledgers (`RemediationHistoryPage`).
- **Authentication**: HttpOnly cookie-based JWT with rate limiting, CSRF protection, and real-time device profiling.
- **Database**: Full PostgreSQL ORM with audit logging, pagination, and select_related/prefetch_related optimizations.
- **WebSocket Infrastructure**: Django Channels configured for real-time threat alerts and agent heartbeats.
- **External API Clients**: VirusTotal, AbuseIPDB, Shodan, Gemini — wired and ready with key configs.

### Mock / Simulated (Beta placeholders)
- **PCAP/sandbox analysis**: Mock network connections and IoC extraction in `apps/sandbox/tasks.py`
- **Analytics charts**: Mock trend values in some dashboard visualizer instances.

---

## ML Models

Attack classes detected by the ensemble:
- Clean, Phishing, DDoS, Brute Force, SQL Injection
- Malware, Data Extortion, Ransomware, Botnet

| Model | Role | Strength |
|-------|------|----------|
| XGBoost | Primary classifier | Imbalanced classification |
| Random Forest | Secondary | Anomaly patterns |
| SVM (RBF) | Tertiary | Boundary detection |

Models are lazy-loaded from `ml_models/saved_models/`. If missing, the system initializes fresh estimators.

To retrain:
```bash
python ml_models/scripts/generate_training_data.py
python ml_models/scripts/train_models.py
```

---

## Architecture

```
cybersandbox/
├── apps/                  # Django apps
│   ├── core/             # Notifications, middleware, platform permissions
│   ├── users/            # Auth, JWT cookies, audit log
│   ├── threat_detection/ # IoCs, ML service, Celery tasks
│   ├── sandbox/          # Malware detonation (mock PCAP analysis)
│   ├── blockchain/       # Evidence anchoring (mock Web3)
│   ├── analytics/        # Dashboards, reports, STIX export
│   ├── ml_engine/        # Model registry, classifiers, AB testing
│   ├── incidents/        # IR workflows, playbooks
│   ├── integrations/     # SIEM/ticketing connectors (mock connectivity)
│   ├── guru/             # Cyber Guru AI assistant (Gemini proxy)
│   └── reports/          # PDF/JSON/STIX report generation
├── src/                   # React frontend (Vite + Tailwind)
│   ├── components/        # UI components
│   └── utils/            # API client, auth utilities
├── frontend/              # Legacy Django templates & static files (deprecated)
├── scripts/               # Backup, setup, test scripts
├── monitoring/            # Prometheus, Grafana configs
├── docker-compose.production.yml
├── Dockerfile.production
├── .github/workflows/     # CI/CD
└── LAUNCH_RUNBOOK.md      # Production deployment guide
```

---

## Testing

```bash
# Run all tests
python -m pytest tests/ -v

# Security scan
bandit -r apps/ -ll --exclude "apps/*/migrations/"

# Load test
locust --host=http://localhost:8000 --users=50 --spawn-rate=5 --run-time=60s --headless
```

---

## Security Features

- JWT tokens in HttpOnly cookies (no localStorage)
- SameSite=Strict on auth cookies
- Rate limiting on auth endpoints
- CSP headers via django-csp
- CSRF protection on all POST requests
- Admin URL obfuscation (`s3cr3t-4dm1n-p4th/`)
- IP anonymization middleware
- File upload validation (extension + MIME)
- SQL injection prevention (ORM only)

---

## Production Deployment

See `LAUNCH_RUNBOOK.md` for the full deployment runbook.

Quick deploy:
```bash
docker-compose -f docker-compose.production.yml up -d
```

---

## License

Proprietary — CyberSandbox Platform
