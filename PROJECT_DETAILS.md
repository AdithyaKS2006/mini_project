# CyberSandbox — Complete Project Documentation

## 1. Project Overview

**CyberSandbox** is a next-generation, full-stack cybersecurity operations platform built for Security Operations Centers (SOC). It combines AI/ML-powered threat detection, blockchain-backed evidence integrity, real-time collaboration tools, and a Gemini AI co-pilot into one unified platform.

**Architecture**: Django REST Framework backend + React (Vite) frontend, communicating via JWT-authenticated REST APIs and WebSocket real-time streams.

---

## 2. Technology Stack

### Backend
| Layer | Technology |
|---|---|
| Web Framework | Django 4.2 (Python) |
| API | Django REST Framework 3.15 |
| Auth | JWT via `djangorestframework-simplejwt` |
| Async Tasks | Celery 5.3 + Redis as broker |
| WebSockets | Django Channels 4.0 + channels-redis |
| ASGI Server | Daphne 4.0 |
| Database | SQLite (dev) / PostgreSQL (prod via psycopg2) |
| ML | XGBoost 3.2, scikit-learn 1.8, NumPy, Pandas |
| Blockchain | Web3.py 6.15, eth-account, Solidity contracts |
| PCAP Parsing | PyShark 0.6, Scapy 2.5, dpkt |
| AI | Google Gemini API (via REST) |
| Monitoring | django-prometheus metrics endpoint |
| Static Files | WhiteNoise 6.6 |

### Frontend
| Layer | Technology |
|---|---|
| UI Framework | React 19 + Vite 8 |
| Routing | Custom state-based router (no React Router) |
| Charts | Recharts 3.8 |
| Animations | Framer Motion 12 |
| Icons | Lucide React |
| Styling | Tailwind CSS (CDN) + custom CSS |
| Notifications | react-hot-toast |
| AI Calls | Google Gemini REST API directly from browser |

---

## 3. Full Project Structure

```
cyber/
├── cybersandbox/          # Django project config
│   ├── settings/
│   │   ├── base.py        # All shared settings
│   │   ├── development.py
│   │   └── production.py
│   ├── urls.py            # Root URL routing
│   ├── asgi.py            # WebSocket + HTTP routing
│   └── celery.py          # Celery app factory
├── apps/
│   ├── core/              # Landing, health check, WebSocket consumers, notifications
│   ├── users/             # Custom User model, RBAC, sessions, achievements, audit log
│   ├── threat_detection/  # IoC management, PCAP analysis, ML classification
│   ├── ml_engine/         # XGBoost/RF/SVM classifiers, feature extractor, AutoHunt
│   ├── sandbox/           # Malware detonation VM jobs
│   ├── blockchain/        # Transactions, evidence vault, ZK proofs, governance
│   ├── incidents/         # Incident management, timelines, SLA
│   ├── analytics/         # AutoHunt results, threat campaigns
│   ├── guru/              # Gemini AI chat sessions
│   └── integrations/      # SIEM, ticketing, threat intel connectors
├── ml_models/
│   ├── scripts/
│   │   ├── generate_training_data.py   # Synthetic data generation
│   │   └── train_models.py             # Model training pipeline
│   ├── training_data/     # CSV training datasets
│   └── saved_models/      # Serialized .pkl model files
├── src/                   # React frontend
│   ├── App.jsx            # Root component, auth state
│   ├── main.jsx           # React entry point
│   ├── constants/
│   │   ├── index.js       # Mock data, roles, notifications
│   │   └── menu.js        # Sidebar navigation config
│   ├── utils/
│   │   ├── api.js         # Gemini API utility
│   │   └── mockData.js    # Shared mock datasets
│   └── components/
│       ├── navigation/    # AppLayout, Sidebar, Header, PageRenderer, Breadcrumbs
│       ├── auth/          # LoginModal, RegisterModal
│       ├── pages/         # Dashboard, ThreatFeed, PacketAnalyzer, SandboxDetonation, LandingPage
│       ├── ai/            # CyberGuru, SafetyScout, ThreatScoringEngine, AutoHunt
│       ├── blockchain/    # Explorer, SmartContracts, EvidenceVault, ZKProofs, Governance
│       ├── collaboration/ # IncidentsPage, PlaybooksPage, HuntWorkbench, ShiftHandover
│       ├── analytics/     # AnalyticsPage, ExecutiveDashboard, ThreatMap
│       ├── reports/       # ReportsPage, ReportBuilder
│       ├── compliance/    # ComplianceEngine
│       ├── admin/         # AdminUsers, AdminSystem, AdminApiKeys, AdminMLModels
│       ├── integrations/  # IntegrationsHub
│       ├── network/       # NetworkPage
│       ├── apidocs/       # ApiDocs
│       └── ui/            # Common, Button, Card, Badge, DataTable, Modal, NLQOverlay
```

---

## 4. User Roles & Access Control (RBAC)

Three roles with strict permission hierarchy:

| Role | Access |
|---|---|
| **Analyst** | Dashboard, Threat Feed, Packet Analyzer, Sandbox, Cyber Guru, Safety Scout, AutoHunt, Incidents, Playbooks, Threat Hunt, Shifts, Analytics, Reports, API Docs, Profile |
| **Validator** | All Analyst access + Blockchain Explorer, Smart Contracts, Reputation Ledger, Evidence Vault, ZK Proofs, Governance, Network |
| **Administrator** | Full access to all sections above + Threat Scoring Engine, Blockchain Audit Log, Compliance Engine, Admin Users, Admin System, Admin API Keys, Admin ML Models, Integrations |

### How RBAC Works

**Backend** (`apps/users/permissions.py`):
- `IsAnalystOrAbove` — checks `role in ['analyst', 'validator', 'administrator']`
- `IsValidatorOrAbove` — checks `role in ['validator', 'administrator']`
- `IsAdministrator` — checks `role == 'administrator'`
- Applied as `permission_classes` on every DRF view

**Frontend** (`PageRenderer.jsx`):
- `PAGE_ROLES` dict maps each page ID to allowed roles
- Before rendering any page, checks `user.role` against allowed list
- Redirects to `<AccessDeniedPage>` if not authorized

**WebSocket** (`consumers.py`):
- `BlockchainConsumer` closes with code `4003` if role is not `validator` or `administrator`
- `DashboardConsumer` closes with code `4001` if unauthenticated

---

## 5. Authentication & Security Flow

### JWT Authentication
1. User POSTs credentials to `/api/v1/auth/login/`
2. Backend issues `access_token` (15 min lifetime) + `refresh_token` (7 days)
3. Tokens stored in **HttpOnly cookies** (`access_token`, `refresh_token`, `ws_token`)
4. All API requests use cookies automatically with `credentials: 'include'`
5. Token rotation enabled — refresh returns a new refresh token
6. Blacklisting enabled — old refresh tokens invalidated after rotation

### Session Security
- All `UserSession` records store IP address, device, user-agent
- Sessions can be revoked individually via `DELETE /api/v1/users/sessions/<id>/revoke/`
- `last_seen` field updated on activity for presence tracking

### Audit Log
Every critical action creates an `AuditLog` entry:
- IoC submission, threat validation, evidence anchor, role grants
- Report exports, API key creation, login events, sandbox runs
- Each entry stores: user, action type, resource ID, payload, IP address
- Payload is **SHA-256 hashed** on save — tamper detection built-in

### 2FA (TOTP)
- `totp_secret` and `mfa_enabled` fields on User model
- Infrastructure ready for TOTP integration (e.g., PyOTP)

### WebSocket Auth
- Custom `JWTAuthMiddleware` in `apps/core/middleware.py`
- Validates JWT from `?token=` query param or `Authorization` header on WS upgrade
- Injects authenticated user into `scope['user']`

---

## 6. Machine Learning Engine — Deep Dive

### Problem
Classify network traffic and IoCs into 9 attack categories with high accuracy even on imbalanced datasets.

### 9 Attack Classes
`Clean`, `Phishing`, `DDoS`, `Brute Force`, `SQL Injection`, `Malware`, `Data Extortion`, `Ransomware`, `Botnet`

### Feature Engineering — 45 Features

**URL/Domain Features (15)**
- URL length, domain length, subdomain count, path depth
- Has IP in URL, special character count, digit count
- Suspicious TLD flag (`.xyz`, `.tk`, `.ml`, `.ga`, `.cf`, `.gq`, `.pw`)
- Query param count, has `@` symbol, double-slash detection
- Domain entropy (Shannon entropy), URL entropy
- Suspicious keyword count, redirect count

**Network Traffic Features (15)**
- Packet size mean/std, inter-arrival time mean/std
- Packets per second, bytes per second
- SYN/ACK/RST/FIN flag ratios
- Unique destination ports, unique source IPs
- Protocol type (TCP=1, UDP=2, ICMP=3)
- Connection duration, payload entropy

**Login/Brute Force Features (8)**
- Login attempts last minute/hour
- Unique usernames tried, failed attempt ratio
- Time between attempts, IP reputation score
- User agent entropy, request rate

**SQL Injection Features (7)**
- SQL keyword count (SELECT, UNION, DROP, etc.)
- Special SQL characters (`'`, `;`, `"`, `--`)
- Query length, nested SELECT depth
- UNION keyword count, comment sequences (`--`, `#`, `/*`)
- URL-encoded content ratio

### Model 1: XGBoost Classifier

**Algorithm**: Gradient Boosted Decision Trees (XGBoost `multi:softprob`)

**Configuration**:
- `n_estimators=300` (300 boosting rounds)
- `max_depth=8` (deep trees for complex patterns)
- `learning_rate=0.05` (slow, careful learning)
- `subsample=0.8`, `colsample_bytree=0.8` (prevents overfitting)
- `objective='multi:softprob'` (outputs probability for each class)
- `StandardScaler` applied before training

**Class Imbalance Handling**:
- Custom `sample_weight` per class: Ransomware=4.0, Data Extortion=3.5, SQL Injection=3.0, Malware=3.0, Phishing=2.5, Botnet=2.5, DDoS/Brute Force=2.0, Clean=1.0
- Rarer, more dangerous attacks get higher weight

**Ensemble Weight**: 0.5 (highest — best overall performance)

### Model 2: Random Forest Classifier

**Algorithm**: Bagged Decision Trees (sklearn `RandomForestClassifier`)

**Configuration**:
- `n_estimators=500` (500 trees)
- `max_depth=20`, `max_features='sqrt'`
- `class_weight='balanced'` (auto-computes inverse class frequency)
- `oob_score=True` (out-of-bag validation)
- Pipeline: `StandardScaler → RandomForestClassifier`

**Best at**: General attack pattern detection, high interpretability via `feature_importances_`

**Ensemble Weight**: 0.3

### Model 3: SVM Classifier

**Algorithm**: Support Vector Machine with RBF kernel (sklearn `SVC`)

**Configuration**:
- `kernel='rbf'` (Radial Basis Function — handles non-linear boundaries)
- `C=10.0` (high regularization penalty)
- `gamma='scale'` (auto-scaled to feature variance)
- `class_weight='balanced'`
- `probability=True` (uses Platt scaling for `predict_proba`)
- `decision_function_shape='ovr'` (one-vs-rest multiclass)
- Subsampled to 50K samples if training set is larger

**Best at**: Brute Force detection (clear margin in high-dimensional login feature space)

**Ensemble Weight**: 0.2

### Ensemble: Weighted Soft Voting

```
Final_Probability[class] = (
    XGBoost_Prob[class] × 0.5 +
    RF_Prob[class]      × 0.3 +
    SVM_Prob[class]     × 0.2
) / total_weight
```

- Each model independently outputs a probability distribution over all 9 classes
- Weighted average is computed per class
- Class with highest combined probability is the prediction
- Falls back gracefully if any individual model fails

### Training Pipeline

1. Run `generate_training_data.py` → generates ~14,600 synthetic samples:
   - Clean: 5000, Phishing: 2000, DDoS: 1500, Brute Force: 1500, Malware: 1200, Botnet: 900, SQL Injection: 1000, Data Extortion: 800, Ransomware: 700
2. Each sample generated with realistic feature distributions (Gaussian noise + domain-specific patterns)
3. Features extracted via `FeatureExtractor.extract()` → 45-dimensional numpy array
4. Saved to `ml_models/training_data/training_data.csv`
5. Run `train_models.py` → trains XGBoost, RF, SVM in sequence
6. 80/20 stratified train/val split preserving class distribution
7. Models serialized via `joblib.dump()` to `ml_models/saved_models/`
8. `MLModel` DB record created with accuracy, F1, precision, recall metrics

### Severity Scoring Formula

After ML classification + external enrichment:
```
score = 0
+ 40 if ml_confidence > 0.9
+ 25 if ml_confidence > 0.7
+ 15 if ml_confidence > 0.5
+ 30 if virustotal_malicious > 20
+ 20 if virustotal_malicious > 10
+ 10 if virustotal_malicious > 5
+ 30 if abuseipdb_score > 80
+ 20 if abuseipdb_score > 50
+ 10 if abuseipdb_score > 25
+ 20 if class in (Ransomware, Data Extortion)
+ 15 if class in (Malware, SQL Injection)
+ 10 if class in (DDoS, Botnet, Brute Force)

critical if score >= 70
high     if score >= 45
medium   if score >= 25
low      otherwise
```

---

## 7. Async Task Queue (Celery)

**Broker**: Redis (`redis://127.0.0.1:6379`)
**Result Backend**: Django DB (`django-db`)

### Scheduled Tasks (Celery Beat)

| Task | Schedule | Purpose |
|---|---|---|
| `autohunt_scan` | Daily at 03:00 UTC | Runs 12 threat hunt hypotheses against all IoCs |
| `bulk_classify_iocs` | Every 15 minutes | Re-classifies unclassified IoCs in batches of 100 |
| `cleanup_old_files` | Daily at 02:00 UTC | Deletes old PCAP uploads from disk |

### On-Demand Tasks

| Task | Trigger | Purpose |
|---|---|---|
| `analyze_packet_capture` | PCAP upload | Full ML analysis of uploaded PCAP file |
| `classify_ioc_async` | IoC submission | Background ML classification + enrichment |
| `submit_blockchain_tx` | Evidence anchor / vote | Submits TX to blockchain network |

### AutoHunt Hypotheses
The nightly scan tests 12 hypotheses, including:
1. C2 beacon detection (Ransomware/Botnet IoCs with confidence ≥ 0.8 → MITRE T1071.004)
2. Coordinated brute force campaign (multiple BF IoCs → MITRE T1110)
3. Additional hypotheses extend this pattern for other attack classes

---

## 8. WebSocket Real-Time Architecture

**Protocol**: Django Channels over ASGI with Redis channel layers

4 WebSocket consumers, each scoped to a channel group:

| Consumer | Channel Group | Update Frequency | Data |
|---|---|---|---|
| `DashboardConsumer` | `dashboard` | Every 5 seconds | Active threats, incident counts, 7-hour threat timeline |
| `ThreatFeedConsumer` | `threat_feed` | Event-driven | New IoC broadcasts, analyst presence count |
| `BlockchainConsumer` | `blockchain_events` | Every 4 seconds | New blockchain transactions (simulated) |
| `NotificationConsumer` | `user_<id>_notifications` | Event-driven | Per-user push notifications |
| `ContractEventsConsumer` | `contract_events` | Every 6 seconds | Smart contract events (ThreatValidated, etc.) |

### Connection Flow
```
Client → WS Upgrade Request (with JWT token)
       → JWTAuthMiddleware validates token
       → AllowedHostsOriginValidator checks origin
       → URLRouter dispatches to correct Consumer
       → Consumer checks role (e.g., BlockchainConsumer requires Validator+)
       → Consumer joins Redis channel group
       → Accepts connection + sends initial data
       → Starts periodic update tasks (asyncio.create_task)
```

---

## 9. Blockchain Layer

### What Gets Anchored on Blockchain

| Action | Model | Description |
|---|---|---|
| `validateThreat` | `BlockchainTransaction` | Validator confirms an IoC is malicious |
| `anchorEvidence` | `Evidence` | SHA-256 hash of evidence file stored on-chain |
| `updateReputation` | `BlockchainTransaction` | Analyst reputation score update |
| `grantRole` | `BlockchainTransaction` | Role assignment to a wallet address |
| `mintCertificate` | `BlockchainTransaction` | Achievement certificate NFT minting |

### Evidence Integrity Flow
1. Analyst uploads evidence file (PCAP, screenshot, log)
2. Backend computes `SHA-256(file_content)` → stored in `Evidence.file_hash_sha256`
3. `BlockchainTransaction` created with `action_type='anchorEvidence'`
4. `submit_blockchain_tx` Celery task submits to Polygon network via Web3.py
5. TX hash stored in `Evidence.tx_hash`
6. Verification: client sends claimed hash → backend compares with stored hash → `status='verified'`

### Zero-Knowledge Proofs (ZK Proofs)
- Allow an analyst to **prove they observed a threat** without revealing the actual IoC value
- `ZKProof` model stores: `ioc_hash`, `proof_string`, `circuit_name='ThreatObservation'`
- Currently generates mock proofs; architecture ready for `py-ecc` Groth16 integration

### Governance (DAO-style)
- `GovernanceProposal` — any validator can propose parameter changes
- Voting: yes/no/abstain, one vote per user (enforced by `unique_together`)
- Quorum: 20% of validators must vote for proposal to pass
- Each vote creates a blockchain transaction for transparency

### Reputation Ledger
- Each analyst has a `reputation_score` (starts at 500)
- XP system: submitting IoCs (+10 XP), packet analysis completion (+25 XP), achievements
- Rank progression: Trainee → Analyst → Senior Analyst → Expert → Elite
- On-chain reputation updated via `updateReputation` transaction

---

## 10. Feature-by-Feature: Frontend Pages

### Dashboard (`/dashboard`)
- Real-time stat cards: Active Threats, Files Analyzed, System Load, Global Nodes
- Live traffic chart (Recharts AreaChart) — 24h threat timeline
- Active Incidents table with severity badges and SLA countdown
- Active Campaigns panel with attribution and confidence bars
- Operational Quick-Links to Cyber Guru and Safety Scout

### Threat Feed (`/threat-feed`)
- Paginated, sortable, filterable IoC table (DataTable component)
- Filters: Severity (CRITICAL/HIGH/MEDIUM/LOW), Type (IP/Domain/Hash/URL), Verified Only toggle, Date Range
- Bulk operations: Export CSV bundle, Submit to blockchain
- Chain verification indicator (green dot = on-chain verified)
- Real-time analyst presence counter

### Packet Analyzer (`/analyzer/packet`)
- PCAP file upload with drag-and-drop
- Analysis modules: Port Scan Detection, DDoS Pattern, C2 Beacon, Data Exfiltration
- Analysis depth: Quick (top 1K packets) / Full (entire file) / Deep (kernel-level)
- ML classification result with confidence bar
- Gemini AI narrative summary of findings
- Anomaly timeline with MITRE ATT&CK technique tags
- Extracted IoC list with one-click submission to threat feed

### Sandbox Detonation (`/analyzer/sandbox`)
- Submit file hash or upload binary for detonation
- Target OS selection: Windows 10 x64, Ubuntu 22.04, Android 13
- Live progress: Queued → Initialising VM → Detonating → Analysing → Generating Report
- Results: Behavioral report (files created, registry changes, processes spawned, network connections)
- MITRE ATT&CK technique mapping
- ML-computed threat score (0–100) and malware family identification
- Gemini AI executive summary

### Cyber Guru AI (`/guru`)
- Chat interface powered by Google Gemini 2.0 Flash
- Persistent chat sessions stored in `GuruChatSession` model
- System prompt: expert cybersecurity analyst assistant
- Handles: CVE lookups, MITRE ATT&CK mapping, incident report drafting, threat analysis
- Multi-session management with history

### Safety Scout (`/safety-scout`)
- URL/domain/IP reputation checker
- Calls Gemini API with safety analysis prompt
- Returns: threat level, category, recommendations

### Threat Scoring Engine (`/ai/threat-scoring`) — Admin only
- Configure scoring weights for each attack class
- Adjust thresholds for critical/high/medium/low severity boundaries
- View real-time scoring formula preview

### AutoHunt (`/ai/autohunt`)
- Automated threat hunting with 12 hypothesis templates
- Templates mapped to MITRE ATT&CK techniques
- Manual trigger + view historical hunt results
- Findings: hypothesis, technique ID, findings count, severity, confidence

### Blockchain Explorer (`/blockchain/explorer`)
- Live transaction feed from `BlockchainConsumer` WebSocket
- Filter by action type and status
- Transaction details: hash, block number, gas used, from address, timestamp

### Smart Contracts (`/blockchain/contracts`)
- View deployed contract ABIs and addresses
- Real-time contract events from `ContractEventsConsumer` WebSocket
- Submit validation transactions for pending IoCs

### Evidence Vault (`/blockchain/evidence-vault`)
- Upload and anchor digital evidence files
- SHA-256 hash computed client-side and verified server-side
- Chain of custody tracking with custodian and timestamp

### ZK Proofs (`/blockchain/zk-proofs`)
- Generate zero-knowledge proofs for IoC observations
- Verify proofs without revealing underlying data

### Governance (`/blockchain/governance`)
- Create governance proposals for platform parameter changes
- Vote yes/no/abstain with on-chain transaction
- View quorum progress and voting deadline

### Incidents (`/incidents`)
- Full incident lifecycle: New → Triaging → Contained → Eradicating → Resolved
- SLA tracking with breach alerts (Critical=1h, High=4h, Medium=24h, Low=72h)
- Timeline events, comments, linked IoCs, assigned analysts
- Auto-generated incident ID (INC-YYYY-NNN format)

### Playbooks (`/playbooks`)
- 12 pre-built response playbooks (Ransomware, DDoS, Phishing, Supply Chain, etc.)
- Step-by-step runbook with assignee initials
- Filter by category

### Hunt Workbench (`/hunt`)
- Collaborative threat hunting workspace
- MITRE ATT&CK technique browser (8 techniques pre-loaded)
- Hunt hypothesis builder with MITRE technique tagging
- IoC pivot table

### Shift Handover (`/shifts`)
- SOC shift management with handover notes
- Active incidents snapshot for incoming shift
- Analyst presence and on-call status

### Network Page (`/network`)
- Network topology visualization
- Active connection monitoring
- Port scan detection alerts

### Executive Dashboard (`/dashboard/executive`)
- KPI summary for CISO-level reporting
- Monthly threat trend charts, MITRE coverage heatmap
- SLA compliance metrics

### Analytics (`/analytics`)
- Attack class distribution (PieChart)
- Threat volume trends (AreaChart, BarChart)
- Top sources and IoC type breakdown

### Threat Map (`/analytics/map`)
- Global threat origin visualization
- Country-level attack heatmap
- Campaign attribution overlay

### Reports (`/reports`)
- Pre-built report library: Weekly SOC Summary, Monthly Executive, Incident Post-Mortem, Threat Intel Digest
- Download as PDF or JSON

### Report Builder (`/reports/builder`)
- Drag-and-drop report composition
- Chart and table blocks with data source selection
- Export to PDF

### Compliance Engine (`/compliance/engine`) — Admin only
- Framework monitoring: NIST CSF, ISO 27001, SOC 2, GDPR, HIPAA
- Control status tracking with evidence links
- Gap analysis and remediation roadmap

### Enterprise Defense Center (`/defense`)
- Real-time telemetry monitoring for structural ML anomalies and zero-day payloads.
- Wiper tracking and intercept functionality over high-speed WebSocket channels.
- LLM Prompt Firewall stats mapping AI prompt injection attempts.
- Supply Chain CI/CD Security tracking vulnerable third-party dependencies from GitHub webhooks.

### Admin: Users (`/admin/users`)
- Full user management: create, edit, deactivate
- Role assignment, reputation override
- Session revocation and audit log viewer

### Admin: System (`/admin/system`)
- Real-time system health: CPU, memory, disk, Redis, Celery workers
- Log viewer (last 500 lines of `cybersandbox.log`)
- Service restart triggers

### Admin: API Keys (`/admin/api-keys`)
- Generate, rotate, revoke API keys
- Scope assignment (read-only, write, admin)
- Usage statistics per key

### Admin: ML Models (`/admin/ml-models`)
- Model registry: XGBoost, Random Forest, SVM versions
- Accuracy/F1/Precision/Recall metrics per model
- 30-day accuracy drift chart
- Champion vs Challenger comparison
- Trigger retraining via Celery

### Integrations Hub (`/integrations`)
- 23 integrations across 6 categories:
  - **SIEM**: Splunk, Microsoft Sentinel, IBM QRadar, Elastic SIEM, Google Chronicle
  - **Ticketing**: Jira, ServiceNow, PagerDuty, Opsgenie
  - **Communication**: Slack, Microsoft Teams, Webhook
  - **Threat Intel**: VirusTotal, Shodan, AbuseIPDB, MISP, AlienVault OTX, Recorded Future
  - **Cloud**: AWS GuardDuty, Azure Defender, GCP SCC, AWS S3 Log Ingest
  - **Identity**: Okta, Azure Active Directory, Google Workspace
- Connect/disconnect toggles with last sync timestamp

### API Docs (`/api-docs`)
- Full interactive REST API reference
- Endpoint explorer with request/response examples
- JWT auth guide

### Profile (`/profile`)
- User stats: XP, rank, reputation score
- Skill radar chart: Threat Analysis, Blockchain, Malware, IR, Threat Hunting, AI/ML
- Certifications manager (CISSP, CEH, etc.)
- Achievements gallery
- Notification preferences and 2FA toggle
- Active sessions manager with individual revoke

---

## 11. Complete Data Flow — End to End

### Flow A: IoC Submission → Classification → Blockchain

```
1. Analyst submits IoC (IP, domain, hash, URL) via Threat Feed UI
2. POST /api/v1/threats/ → ThreatFeedView.perform_create()
3. ThreatIndicator saved to DB with status='pending'
4. AuditLog entry created (action='ioc_submission', payload SHA-256 hashed)
5. Analyst awarded +10 XP → rank recalculated
6. classify_ioc_async.delay(ioc.id) → Celery queues task
7. [Celery Worker] classify_ioc(ioc.value, ioc.type)
     → FeatureExtractor.extract(data) → 45-dim numpy array
     → EnsembleClassifier.predict()
         → XGBoost.predict() × 0.5
         → RandomForest.predict() × 0.3
         → SVM.predict() × 0.2
     → Weighted soft vote → predicted_class + confidence
8. enrich_ioc(ioc)
     → VirusTotal API v3 lookup (if key configured)
     → AbuseIPDB lookup (for IP types)
     → _determine_severity() composite score
9. ThreatIndicator updated: attack_class, ml_confidence, severity, virustotal_score
10. [Validator] Confirms IoC → POST /api/v1/blockchain/transactions/
11. BlockchainTransaction created, submit_blockchain_tx.delay()
12. Web3.py submits to Polygon → tx_hash stored
13. ThreatIndicator.blockchain_verified = True
14. ThreatFeedConsumer broadcasts new_threat event to all connected analysts
```

### Flow B: PCAP Upload → ML Analysis

```
1. Analyst uploads .pcap/.pcapng via Packet Analyzer UI
2. POST /api/v1/threats/upload/ (multipart/form-data)
3. File size validated (< 100MB), extension checked
4. SHA-256(file_content) computed → stored in PacketAnalysis.file_hash_sha256
5. PacketAnalysis record created (status='queued')
6. analyze_packet_capture.delay(analysis_id) → Celery
7. [Celery] status → 'processing'
8. PyShark parses PCAP → extracts up to 10,000 packets
   → For each: size, timestamp, TCP flags (SYN/ACK/RST/FIN)
9. FeatureExtractor.extract({packets: [...], ...}) → 45 features
10. EnsembleClassifier.predict_with_explanation()
    → Classification + top-5 contributing features (XGBoost importance)
11. PacketAnalysis updated:
    → status='complete'
    → attack_classification, ml_confidence, threat_score
    → overall_severity, executive_summary
    → anomalies list with MITRE technique mapping
12. Analyst awarded +25 XP
13. DashboardConsumer broadcasts updated lab count
```

### Flow C: NLQ Query via Gemini

```
1. Analyst types natural language query in NLQ Overlay (search bar)
2. callGemini(systemPrompt, userQuery, isJson=true)
3. POST to https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent
4. Gemini returns structured JSON: {filters, viz_type, explanation}
5. Frontend parses → applies filters to current data view
6. Result displayed inline with natural language explanation
```

---

## 12. External API Integrations

| API | Purpose | Auth Method | Endpoint |
|---|---|---|---|
| VirusTotal v3 | IoC reputation lookup (files, IPs, domains, URLs) | API Key header `x-apikey` | `https://www.virustotal.com/api/v3/` |
| AbuseIPDB | IP abuse confidence score + country geolocation | API Key header `Key` | `https://api.abuseipdb.com/api/v2/check` |
| Google Gemini 2.0 Flash | AI narrative generation, NLQ parsing, safety analysis | API Key in URL param | `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent` |
| Shodan | Host intelligence for IP indicators | API Key param | Configured via `SHODAN_API_KEY` |
| Web3/Polygon | Blockchain transaction submission | Wallet private key | Polygon RPC endpoint |

---

## 13. Key Database Models Summary

| Model | App | Key Fields |
|---|---|---|
| `User` | users | `role`, `xp_points`, `rank`, `reputation_score`, `totp_secret`, `mfa_enabled`, 6 skill fields |
| `UserSession` | users | `device`, `ip_address`, `user_agent`, `is_active` |
| `Achievement` | users | `slug`, `xp_reward`, `earn_condition` |
| `AuditLog` | users | `action_type`, `payload`, `payload_hash` (SHA-256), `tx_hash` |
| `ThreatIndicator` | threat_detection | `ioc_type`, `value`, `attack_class`, `ml_confidence`, `virustotal_score`, `blockchain_verified`, `tx_hash` |
| `PacketAnalysis` | threat_detection | `file_hash_sha256`, `status`, `threat_score`, `attack_classification`, `anomalies` |
| `ThreatAnnotation` | threat_detection | `ioc`, `comment`, `severity_override` |
| `MLModel` | ml_engine | `name`, `model_type`, `accuracy`, `f1_score`, `feature_importance` |
| `ThreatScoringConfig` | ml_engine | `organization_id`, scoring weights |
| `AutoHuntConfig` | ml_engine | `organization_id`, `enabled`, schedule config |
| `AutoHuntResult` | analytics | `findings_count`, `findings_data`, `hypotheses_tested` |
| `ThreatCampaign` | analytics | `name`, `attributed_actor`, `iocs` (M2M), `confidence` |
| `Incident` | incidents | `incident_id`, `severity`, `status`, `sla_deadline`, `sla_breached` |
| `BlockchainTransaction` | blockchain | `tx_hash`, `action_type`, `from_address`, `gas_used`, `status`, `network` |
| `Evidence` | blockchain | `file_hash_sha256`, `tx_hash`, `status`, `custodian` |
| `GovernanceProposal` | blockchain | `title`, `parameter_to_change`, `yes_votes`, `quorum_required` |
| `ZKProof` | blockchain | `ioc_hash`, `proof_string`, `circuit_name`, `is_valid` |
| `SandboxJob` | sandbox | `target_os`, `status`, `mitre_techniques`, `network_connections`, `files_created` |
| `GuruChatSession` | guru | `user`, `title`, `history` (JSON array of messages) |
| `IntegrationConfig` | integrations | `name`, `category`, `is_connected`, `config` (JSON) |

---

## 14. Security Mechanisms Summary

| Layer | Mechanism | Implementation |
|---|---|---|
| **Authentication** | JWT in HttpOnly cookies | `djangorestframework-simplejwt`, 15-min access / 7-day refresh, SameSite=Strict |
| **Authorization** | Role-Based Access Control | Custom permission classes + frontend `PAGE_ROLES` guard |
| **WebSocket Auth** | JWT in WS handshake | `JWTAuthMiddleware` in ASGI stack |
| **Audit Trail** | Every action logged | `AuditLog` model with SHA-256 payload hash |
| **Evidence Integrity** | File hash anchoring | SHA-256 → Polygon blockchain |
| **Input Validation** | File type + size checks | PCAP: extension check, 100MB limit; IoCs: serializer validation |
| **WAF / Anomaly ML** | Real-time payload inspection | `WAFMiddleware` via `IsolationForest` detecting zero-day payloads |
| **Prompt Firewall** | LLM Exploit Intercept | `PromptFirewall` blocking NLP injections & jailbreak attempts |
| **Telemetry Intercept** | Anti-Wiper / Anti-Mass-Deletions | Redis sliding-window event limits streamed to `EnterpriseDefenseConsumer` |
| **CORS** | Configured allow-list | `django-cors-headers` with `CORS_ALLOWED_ORIGINS` |
| **2FA** | TOTP infrastructure | `totp_secret` on User model |
| **Data Privacy** | GDPR-ready | IP anonymization, data export, right-to-erasure fields |
| **Tamper Detection** | Payload hashing | `AuditLog.payload_hash = SHA-256(json.dumps(payload))` |
| **ZK Privacy** | Zero-knowledge proofs | `ZKProof` model, `py-ecc` integration ready |
| **Rate Limiting** | Bulk endpoints | Bulk classify: max 100 items/request |
| **Monitoring** | Prometheus metrics | `django-prometheus` middleware |
| **File Deduplication** | SHA-256 file hashing | PacketAnalysis and Evidence models |

---

## 15. Configuration & Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/cybersandbox

# Redis (optional — falls back to in-memory cache + Celery eager mode if empty)
REDIS_URL=redis://127.0.0.1:6379

# JWT
SECRET_KEY=your-django-secret-key

# External APIs
GEMINI_API_KEY=your-gemini-api-key
VIRUSTOTAL_API_KEY=your-vt-api-key
ABUSEIPDB_API_KEY=your-abuseipdb-key
SHODAN_API_KEY=your-shodan-key

# Blockchain
POLYGON_RPC_URL=https://polygon-rpc.com
WALLET_PRIVATE_KEY=your-wallet-private-key

# ML
ML_MODELS_DIR=ml_models/saved_models/

# Media
MEDIA_ROOT=media/
```

---

## 16. Running the Project

### Prerequisites
- Python 3.12+, Node.js 20+, Redis server

### Backend Setup
```bash
cd /home/adithya-k-s/PROJECTS/cyber
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser

# Generate and train ML models
python ml_models/scripts/generate_training_data.py
python ml_models/scripts/train_models.py

# Start services (Redis optional — falls back to in-memory cache)
redis-server &
celery -A cybersandbox worker -l info &
celery -A cybersandbox beat -l info &
daphne -p 8000 cybersandbox.asgi:application
```

### Frontend Setup
```bash
npm install
npm run dev   # http://localhost:3000
```

### Quick Auth (Development)
The frontend login modal provides 3 quick-auth buttons:
- **ANALYST** — logs in as analyst role
- **VALIDATOR** — logs in as validator role
- **ADMIN** — logs in as administrator (full access)

---

*This document covers the complete CyberSandbox platform as of May 2026.*
*Backend: Django 4.2 | Frontend: React 19 + Vite 8 | ML: XGBoost 3.2 + sklearn 1.8*

---

## 17. Complete REST API Endpoint Reference

### Auth Endpoints (`/api/v1/auth/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/login/` | Public | Returns JWT access + refresh tokens |
| POST | `/auth/refresh/` | Public | Rotates refresh token, returns new access token |
| POST | `/auth/logout/` | Authenticated | Blacklists refresh token |

### User Endpoints (`/api/v1/users/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/users/me/` | Any Auth | Current user profile |
| PATCH | `/users/me/` | Any Auth | Update profile fields |
| GET | `/users/` | Admin | List all users |
| POST | `/users/` | Admin | Create user |
| GET/PATCH/DELETE | `/users/<id>/` | Admin | Manage specific user |
| GET | `/users/sessions/` | Any Auth | List own active sessions |
| DELETE | `/users/sessions/<id>/revoke/` | Any Auth | Revoke a session |
| GET | `/users/audit-log/` | Admin | Full audit log |
| GET | `/users/leaderboard/` | Any Auth | XP leaderboard |

### Threat Detection Endpoints (`/api/v1/threats/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/threats/` | Analyst+ | List IoCs with filters |
| POST | `/threats/` | Analyst+ | Submit new IoC → queues ML classification |
| GET/PATCH/DELETE | `/threats/<id>/` | Analyst+ | Manage specific IoC |
| POST | `/threats/upload/` | Analyst+ | Upload PCAP file → queues analysis |
| GET | `/threats/analysis/<id>/` | Analyst+ | Poll analysis status/results |
| POST | `/threats/classify/` | Analyst+ | Real-time single IoC classification |
| POST | `/threats/classify/bulk/` | Analyst+ | Batch classify up to 100 IoCs |
| GET/POST | `/threats/<ioc_id>/annotations/` | Analyst+ | IoC comments and severity overrides |

### ML Engine Endpoints (`/api/v1/ml/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/ml/models/` | Any Auth | List all trained models with metrics |
| GET | `/ml/models/<id>/` | Any Auth | Model detail + feature importance |
| GET | `/ml/models/<id>/drift/` | Any Auth | 30-day accuracy drift chart data |
| POST | `/ml/models/<id>/retrain/` | Admin | Queue Celery retraining task |
| GET | `/ml/models/compare/` | Any Auth | Champion vs Challenger comparison |
| POST | `/ml/nlq/` | Any Auth | Natural language query parser |
| GET/POST | `/ml/scoring-config/` | Admin | Get/update threat scoring weights |
| GET | `/ml/autohunt/results/` | Any Auth | AutoHunt historical findings |
| GET/PATCH | `/ml/autohunt/config/` | Admin | AutoHunt schedule and hypothesis config |
| POST | `/ml/autohunt/trigger/` | Admin | Manually trigger AutoHunt scan now |

### Blockchain Endpoints (`/api/v1/blockchain/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/blockchain/transactions/` | Validator+ | List all blockchain transactions |
| POST | `/blockchain/evidence/anchor/` | Any Auth | Anchor evidence hash on-chain |
| POST | `/blockchain/evidence/<id>/verify/` | Any Auth | Verify evidence by hash comparison |
| POST | `/blockchain/zk-proofs/generate/` | Any Auth | Generate ZK proof for an IoC |
| POST | `/blockchain/zk-proofs/verify/` | Any Auth | Verify a ZK proof string |
| GET/POST | `/blockchain/governance/` | Any Auth | List/create governance proposals |
| POST | `/blockchain/vote/` | Validator+ | Cast vote on a proposal |
| GET | `/blockchain/stats/` | Any Auth | Total TXs, verified IoCs, contributor count |

### Incident Endpoints (`/api/v1/incidents/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET/POST | `/incidents/` | Analyst+ | List/create incidents |
| GET/PATCH | `/incidents/<id>/` | Analyst+ | Manage incident |
| POST | `/incidents/<id>/timeline/` | Analyst+ | Add timeline event |
| GET/POST | `/incidents/<id>/comments/` | Analyst+ | Incident comments |

### Sandbox Endpoints (`/api/v1/sandbox/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET/POST | `/sandbox/jobs/` | Analyst+ | List/submit sandbox detonation jobs |
| GET | `/sandbox/jobs/<id>/` | Analyst+ | Poll job status and results |

### Guru Endpoints (`/api/v1/guru/`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET/POST | `/guru/sessions/` | Any Auth | List/create AI chat sessions |
| POST | `/guru/query/` | Any Auth | Send message to Gemini AI |

### Core Endpoints
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health/` | Public | Database + Redis health check |
| GET | `/api/v1/notifications/` | Any Auth | List user notifications |
| PATCH | `/api/v1/notifications/<id>/read/` | Any Auth | Mark notification as read |

---

## 18. Frontend State Management

CyberSandbox uses **React 19 built-in state** — no Redux or Zustand.

### Global State (lives in `App.jsx`)
```
user          — authenticated User object (role, xp, rank, etc.)
activePage    — current route string (e.g. 'dashboard', 'threat-feed')
theme         — 'dark' | 'light'
isSidebarOpen — boolean
isTriageOpen  — boolean (triage panel)
notifications — array of notification objects
isNLQOpen     — boolean (NLQ overlay)
nlqQuery      — string
nlqResult     — object
recentQueries — array of recent NLQ strings
```

### State Propagation Chain
```
App.jsx (global state)
  └─ AppLayout.jsx (layout shell, receives all props)
      ├─ Sidebar.jsx (activePage, navigate, user, isSidebarOpen)
      ├─ Header.jsx (user, notifications, theme, handleLogout, NLQ state)
      ├─ Breadcrumbs.jsx (activePage)
      └─ PageRenderer.jsx (activePage, user, navigate, onUpdateUser)
          └─ [Active Page Component] (user, navigate, onUpdateUser)
```

### Navigation
- No React Router — `activePage` string drives page rendering
- `navigate(page)` function sets `activePage` state in App.jsx
- Sidebar menu items call `navigate('page-id')` onClick
- Browser Back/Forward not natively supported (SPA without history API)

### Persistence
- Auth handled via **HttpOnly cookies** — no JWT stored in localStorage
- `user` object cached in React state from `/auth/login/` response
- Theme preference stored in `localStorage` as `cyber_theme`

---

## 19. Component Architecture: Key UI Components

### `DataTable` — High-Performance Table
- Custom virtualized paginated table for large IoC datasets
- Props: `columns[]`, `data[]`, `pageSize`, `selectable`, `onRowClick`
- Column renderers: custom JSX per cell (badges, buttons, icons)
- Built-in search/filter bar, CSV export button
- Pagination controls (Previous/Next + page numbers)

### `Badge` — Severity Indicator
- Reads from `SEVERITY` constant in `constants/index.js`
- Color map: CRITICAL=red-500, HIGH=orange-500, MEDIUM=yellow-500, LOW=green-500
- Used across: Threat Feed, Incidents, Packet Analyzer, Sandbox

### `Card` — Glassmorphism Container
- Dark glassmorphism style: `bg-black/40 border border-emerald-900/20 backdrop-blur-sm`
- Accepts: `title`, `subtitle`, `headerAction`, `children`
- Used as primary content container across all pages

### `NLQOverlay` — Natural Language Query Interface
- Slide-down panel triggered from Header search bar
- Calls Gemini API with: system prompt (security analyst context) + user query
- Displays structured result: filters applied, visualization type, explanation
- Recent queries list with one-click re-run

### `Logo` — Sidebar Brand
- Shows CYBERSANDBOX logo + shield icon
- `hideText` prop: hides text labels when sidebar is collapsed
- Animate-pulse effect on the shield icon

### `Sidebar` — Navigation
- Renders menu groups from `constants/menu.js`
- Each group has: label, items (icon, label, id, requiredRole)
- Filters items based on `user.role` before rendering
- Collapsed state: shows only icons (40px wide)
- Expanded state: icons + labels (240px wide)

### `Triage Assistant (TriageSidebar)` — Real-Time Triage
- AI-driven contextual helper for security analysts
- Listens to `ws:threat` WebSocket to populate dynamically with real-time incident data
- Displays threat tasks prioritized from P1 to P5 based on severity (CRITICAL, HIGH, MEDIUM, LOW)
- Allows one-click investigation (routes to Threat Feed) or dismissal of alerts
- Offers shortcut queries to Cyber Guru (e.g., "Explain Lazarus Group TTPs")
- Automatically caps at 10 most recent recommendations to avoid alert fatigue

---

## 20. Algorithms & Techniques Used — Quick Reference

| Component | Algorithm / Technique | Purpose |
|---|---|---|
| Attack Classification | **XGBoost** (gradient boosted trees) | Primary classifier, 50% ensemble weight |
| Attack Classification | **Random Forest** (bagged trees) | Secondary classifier, 30% weight |
| Attack Classification | **SVM with RBF kernel** | Tertiary classifier, 20% weight |
| Ensemble | **Weighted Soft Voting** | Combine 3 model probabilities |
| Class Imbalance | **Sample Weighting** (XGBoost) | Penalize misclassification of rare attacks |
| Class Imbalance | **`class_weight='balanced'`** (RF, SVM) | Auto-compute inverse class frequency |
| Feature Scaling | **StandardScaler** (`z = (x-μ)/σ`) | Normalize features before all models |
| URL Entropy | **Shannon Entropy** (-Σ p·log₂p) | Detect randomly-generated malicious domains |
| Payload Entropy | **Shannon Entropy** | High entropy = encrypted/packed malware |
| IoC Severity | **Composite Scoring** (ML + VT + AbuseIPDB) | Multi-signal severity determination |
| Authentication | **JWT (HS256)** | Stateless session management |
| Audit Integrity | **SHA-256 Hash** | Tamper-evident audit log payloads |
| Evidence Integrity | **SHA-256 Hash** | File integrity for blockchain anchoring |
| Model Persistence | **joblib serialization** | Save/load sklearn/XGBoost pipelines |
| Model Evaluation | **Stratified K-Fold CV** | Preserve class ratios in validation |
| WebSocket Auth | **JWT in WS handshake** | Authenticate real-time connections |
| ZK Proofs | **Groth16 circuit** (mock, py-ecc ready) | Privacy-preserving threat reporting |
| Blockchain | **Polygon PoS** (Proof of Stake) | Low-cost, fast IoC anchoring |
| Data Synthesis | **Gaussian noise + domain distributions** | Generate realistic training data per attack class |
| NLQ Parsing | **Gemini 2.0 Flash LLM** | Natural language → structured filters |
| Threat Narration | **Gemini 2.0 Flash LLM** | Generate executive summaries from ML output |

---

## 21. Real vs. Simulated Components

### Real / Functional
- **ML Inference Pipeline**: Live sklearn/XGBoost ensemble classifying IoCs with SHAP explanations
- **Authentication**: HttpOnly cookie-based JWT with rate limiting and CSRF protection
- **Database**: Full ORM with audit logging, pagination, and select_related/prefetch_related optimizations
- **WebSocket Infrastructure**: Django Channels configured for real-time threat alerts
- **External API Clients**: VirusTotal, AbuseIPDB, Shodan, Gemini — wired and ready with key configs
- **Prometheus Metrics**: `/metrics/` endpoint active
- **API Documentation**: Auto-generated OpenAPI schema + Swagger UI

### Mock / Simulated (Beta placeholders)
- **Threat feed data**: Seeded demo IoCs, not live intel feeds
- **PCAP/sandbox analysis**: Mock network connections and IoC extraction in `apps/sandbox/tasks.py`
- **Blockchain**: Mock proof strings and TX hashes; replace with real Web3 listeners for production
- **Integration tests**: `apps/integrations/views.py` uses randomized success/failure
- **Analytics charts**: Mock trend values
- **Cyber Guru fallback**: Hardcoded keyword responses when Gemini API is unavailable

---

*Document complete — 21 sections covering all layers of CyberSandbox.*
#	Section	Content
1	Project Overview	What CyberSandbox is, architecture summary
2	Technology Stack	Full backend + frontend tech table
3	Project Structure	Complete directory tree
4	RBAC	Role permissions table, backend + frontend enforcement
5	Auth & Security Flow	JWT lifecycle, session security, audit log hashing, WebSocket auth
6	ML Engine Deep Dive	All 3 models (XGBoost/RF/SVM) — configs, hyperparameters, class weights, ensemble voting formula, severity scoring math
7	Celery Tasks	Scheduled + on-demand tasks, AutoHunt hypotheses
8	WebSocket Architecture	5 consumers, connection flow, update frequencies
9	Blockchain Layer	Evidence anchoring, ZK proofs, governance DAO, reputation ledger
10	All 30+ Pages	Every frontend page explained with its features
11	End-to-End Data Flows	3 complete step-by-step flows (IoC → blockchain, PCAP → ML, NLQ → Gemini)
12	External APIs	VirusTotal, AbuseIPDB, Gemini, Shodan, Web3/Polygon
13	Database Models	All 19 models with key fields
14	Security Mechanisms	13 security layers in one table
15	Environment Variables	All required .env keys
16	Running the Project	Setup commands, quick auth guide
17	Full API Reference	Every REST endpoint with method, path, access, description
18	Frontend State Management	State tree, propagation chain, persistence
19	Key UI Components	DataTable, Badge, Card, NLQOverlay, Sidebar explained
20	Algorithms Quick Reference	Every algorithm used mapped to purpose
21	Real vs. Simulated	What's functional vs. Beta placeholder
22	Remediation Intelligence	Persistent history tracking, intelligent matching, 1-click re-apply, full API + UI
23	User Segregation	2-step registration, company create/join, invite codes, org isolation

---

## 22. Remediation Intelligence — Threat History Module

**Added:** August 2026

### Purpose
Enables organizations to build **institutional memory** of how past threats were resolved. When the same (or similar) threat reoccurs, analysts are instantly shown proven playbooks and can re-apply them in one click — drastically reducing Mean-Time-To-Remediate (MTTR).

### New Database Model — `ThreatRemediationHistory`

| Field | Type | Description |
|---|---|---|
| `organization` | FK → Organization | Hard-scopes all records to the analyst's company |
| `ioc` | FK → ThreatIndicator | The original IoC that was resolved |
| `ioc_type` | CharField | Cached IoC type (IP, domain, hash, URL, email) |
| `value` | CharField | Cached IoC value for fast lookups without JOIN |
| `attack_class` | CharField | Cached ML-classified attack category |
| `action_taken` | CharField | Human-readable resolution action (e.g. "Blocked & Blacklisted") |
| `solution_playbook` | TextField | Analyst's detailed mitigation notes / runbook steps |
| `firewall_rule` | TextField | Auto-generated isolation command (e.g. `iptables -A INPUT -s <IP> -j DROP`) |
| `resolved_by` | FK → User | Analyst who resolved the threat |
| `resolved_at` | DateTimeField | Timestamp of resolution (auto-set) |
| `times_reused` | IntegerField | Counter incremented each time this solution is re-applied |

### Automatic History Recording
History entries are **automatically created** when an analyst:
1. **Manually resolves** a threat via `RemediationUpdateView` (PATCH `/api/v1/threats/<id>/`). Triggers when `remediation_notes` is present or `status` moves to `resolved`/`contained`.
2. **Blocks a threat** via `BlockThreatView` (POST `/api/v1/threats/<id>/block/`). A history record is created with the auto-generated isolation rule.

The helper `save_threat_remediation_history(ioc, user)` centralizes this logic — it constructs the firewall rule template from the IoC type/value and writes the record.

### Intelligent Matching — `HistoricalMatchView`

**Endpoint**: `GET /api/v1/threats/<id>/historical_matches/`

Runs a 2-pass lookup:

| Pass | Logic | Priority |
|---|---|---|
| **Exact Match** | Same `value` (e.g. identical blocked IP `192.168.1.5`) | Highest — direct reuse |
| **Category Match** | Same `attack_class` + `ioc_type` (e.g. another Malware hash) | Medium — pattern reuse |

Returns a structured response:
```json
{
  "has_historical_match": true,
  "has_exact_match": true,
  "has_category_match": true,
  "exact_matches": [...],
  "category_matches": [...],
  "suggested_fix": {
    "solution_playbook": "...",
    "firewall_rule": "...",
    "resolved_by": "analyst_name",
    "source": "Exact Match"
  }
}
```

### 1-Click Re-Apply — `ApplyPastSolutionView`

**Endpoint**: `POST /api/v1/threats/<id>/apply-past-solution/`

**Payload**: `{ "history_id": <int> }`

**Actions performed**:
1. Fetches the referenced `ThreatRemediationHistory` record (org-scoped for security).
2. Copies `solution_playbook`, `firewall_rule`, and `action_taken` onto the current IoC.
3. Sets the current IoC's `status = 'blocked'`, `remediation_notes` populated.
4. Increments `history.times_reused += 1`.
5. Saves both objects atomically.

### REST API Endpoints Added

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/v1/threats/history/` | Analyst+ | Org-scoped list with search (`?q=`) and type filter (`?ioc_type=`) |
| GET | `/api/v1/threats/<id>/historical_matches/` | Analyst+ | Returns exact + category historical matches for a specific IoC |
| POST | `/api/v1/threats/<id>/apply-past-solution/` | Analyst+ | Copies historical playbook onto current IoC in 1 click |

### Analytics Fields on `ThreatHistoryView` (`/api/v1/threats/history/`)

The list endpoint also returns metadata:
- `total_remediated` — count of all resolved threats for the org
- `times_reused_total` — sum of `times_reused` across all records (measures automation ROI)
- `top_attack_classes` — top 5 most-seen attack classes by count

### Frontend Components

#### `RemediationHistoryPage.jsx` (new page at `src/components/pages/`)
- **Analytics Header**: 4 KPI cards — Resolved Threats, Solutions Re-Applied, Active Playbooks, Top Threat Class.
- **Search & Filter Bar**: Free-text search by IoC value/playbook content + dropdown filter by IoC type.
- **History Cards**: Each resolved threat shown with IoC value, type badge, attack class, action taken, playbook text, generated firewall rule (monospace block), resolver name, and timestamp.
- **"Find Matching Threats"** shortcut button navigates back to Threat Feed filtered by attack class.
- Navigable via "Remediation History" menu item in the sidebar (accessible to all authenticated roles).

#### `HistoricalMatchesModal.jsx` (new component at `src/components/threats/`)
- **Triggered from**: "History" button in the Actions column of the Threat Feed table.
- **Loading state**: Animated spinner while querying the intelligence API.
- **No-history state**: Informs analyst this is a newly observed threat (will be auto-recorded once resolved).
- **Recommended Fix Banner**: Gradient card showing the highest-confidence suggested solution with an immediate "1-Click Re-Apply This Proven Solution" button.
- **Exact Match list**: All prior occurrences of the identical IoC value with individual "Apply Fix" buttons.
- **Category Match list**: Similar past threats (same class + type) with "Apply Solution Pattern" buttons.

#### Integration into `ThreatFeed.jsx`
- Imported `HistoricalMatchesModal` and `History` icon.
- Added `selectedThreatForHistory` state.
- Actions column now shows two buttons per row:
  - **History** (cyan, with History icon) → opens `HistoricalMatchesModal`.
  - **Inspect** (existing) → unchanged drill-down.
- Modal rendered at bottom of component; dismissed by `onClose` callback.
- On successful solution application, triggers a feed refresh and shows a success toast.

#### Navigation & Routing
- `src/constants/menu.js` — Added "Remediation History" item (History icon) to the sidebar under the Threats group.
- `src/components/navigation/PageRenderer.jsx` — Lazy-loaded `RemediationHistoryPage` and registered under `PAGE_ROLES` (accessible to `analyst`, `validator`, `administrator`).

---

## 23. User Segregation & Organization Registration

**Added:** August 2026

### Purpose
When users register on CyberSandbox they are **immediately segregated into isolated organizational workspaces**. All threat data, remediation history, analyst roles, and audit logs are strictly scoped to a single organization — ensuring complete privacy between companies using the platform.

### 2-Step Registration Flow

#### Step 1 — Personal Information
The user enters:
- Full Name, Email, Password
- Role selection: **Analyst** or **Validator**

On clicking "Continue → Set Up Workspace", data is validated and the user proceeds to Step 2 (no account is created yet).

#### Step 2 — Company / Workspace Setup

The user chooses one of two paths:

| Option | Action | Outcome |
|---|---|---|
| 🏢 **Create Company** | Enters a Company Name (e.g. "Acme Corp") | Creates a new `Organization` record; user becomes Organization Admin; a unique 8-character Invite Code is generated (e.g. `0E1-C6E0`) |
| 🔑 **Join Company** | Enters an existing Invite Code from their admin | User is added to that organization's workspace instantly |

### Backend Implementation

#### `Organization` model (`apps/users/models.py`)
| Field | Type | Description |
|---|---|---|
| `name` | CharField | Company display name |
| `invite_code` | CharField (8 chars, unique) | Auto-generated alphanumeric code for joining |
| `created_by` | FK → User | The founding admin of the organization |
| `created_at` | DateTimeField | Creation timestamp |

#### `User` model additions
| Field | Type | Description |
|---|---|---|
| `organization` | FK → Organization (nullable) | Scopes the user to their company workspace |
| `is_org_admin` | BooleanField | True for the user who created the organization |

#### Registration API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/auth/register/` | Full registration — creates User + Organization (or joins existing via invite code). Body: `{name, email, password, role, action: 'create'|'join', company_name?, invite_code?}` |
| GET | `/api/v1/auth/org/invite-code/` | Returns the authenticated org admin's invite code for sharing with teammates |

#### Organization Isolation
- All queryset filters on threat, history, incident, and audit views are scoped with `filter(organization=request.user.organization)`.
- `save_threat_remediation_history()` passes `organization=ioc.organization` when creating history records.
- Validators cannot see IoCs submitted by analysts in other organizations.

### Frontend — 2-Step Registration Modal (`RegisterModal.jsx`)

#### Step 1 UI
- Role selector: Radio cards for **Analyst** (shield icon) and **Validator** (check-circle icon), with description of each role's capabilities.
- Standard name/email/password fields with validation.
- "Continue" button advances to Step 2 without backend call.

#### Step 2 UI
- Two large card options:
  - **"Create Company"** card — text input for company name, submit creates org and displays the generated invite code.
  - **"Join Company"** card — text input for invite code (format hint shown), submit attaches user to existing org.
- Back button returns to Step 1 to correct personal info.
- On success: user is automatically logged in and lands on the Dashboard.

#### Invite Code Display
After creating a company, the invite code is displayed prominently with a copy-to-clipboard button so the admin can share it with teammates immediately.

---

*Document last updated: August 15, 2026*
*Sections added this session: 22 (Remediation Intelligence), 23 (User Segregation), 24 (Secure Mobile Agent)*
*Backend: Django 4.2 | Frontend: React 19 + Vite 8 | ML: XGBoost 3.2 + sklearn 1.8*

---

## 24. Secure Mobile Agent & Offline SOS Mesh

**Added:** August 2026

### Purpose
Provides a resilient, offline-capable mobile agent built with **Capacitor and Cordova Bluetooth Serial**. It ensures that even if main internet connectivity is severed, agents can securely communicate and trigger emergency lockdowns using localized Bluetooth data muling.

### Offline Mesh Architecture
- **Bluetooth Data Muling:** If the device loses internet connection (`navigator.onLine == false`), packets are cached in `localStorage` (`offline_sos_queue`).
- **Background Relay:** The agent periodically scans for nearby Bluetooth-enabled CyberSandbox agents. If it finds one, it pairs and transmits the encrypted mesh queue.
- **Sync Bridge:** Once any agent in the mesh regains internet access, the sync bridge (`pe()`) automatically flushes the queue to the backend via `POST /api/v1/agents/sos/sync/`.

### Backend Integration
- **Heartbeat & Telemetry:** `AgentHeartbeatView` ingests periodic telemetry (battery level, OS version, vulnerabilities).
- **Emergency Lockdown (SOS):** `SOSSyncView` parses synced mesh packets. If a packet is of type `EMERGENCY_LOCKDOWN`, it immediately triggers a system-wide broadcast.
- **WebSocket Broadcast:** The backend fires a real-time event to the `NotificationConsumer` using the `send_user_notification()` utility.

### React Dashboard UI
- **Notification Center:** The React dashboard listens to the `ws/notifications/` WebSocket channel.
- **Dynamic Overlay:** When the SOS packet arrives, a high-priority "Emergency Mesh SOS Received!" notification is dynamically injected into the UI, bypassing the need for a page refresh.
- **Fail-Forward:** The sync endpoint operates in a fail-forward mode, parsing SOS packets even if the origin agent UUID is unregistered, ensuring emergency alerts are never dropped during critical events.
