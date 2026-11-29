# 🛡️ AML Shield — Enterprise Anti-Money-Laundering (AML) Detection & Financial Crime Intelligence Platform

[![Vercel Deployment](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://anti-money-zxrc.vercel.app)
[![API Status](https://img.shields.io/badge/API%20Status-Live%20&%20Healthy-success?style=for-the-badge)](https://anti-money-zxrc.vercel.app/api/health)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://anti-money-zxrc.vercel.app/docs)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://anti-money-zxrc.vercel.app)

---

## 🌐 Live Deployment & Interactive Demo

The complete full-stack application (React 18 frontend + Python FastAPI backend + SQLite ML analytics engine) is deployed and publicly accessible 24/7 on Vercel:

| Resource | Direct Link | Description |
|---|---|---|
| **Web Dashboard** | **[https://anti-money-zxrc.vercel.app](https://anti-money-zxrc.vercel.app)** | Production frontend with live transaction feeds, alerts, and graphs |
| **API Swagger UI** | **[https://anti-money-zxrc.vercel.app/docs](https://anti-money-zxrc.vercel.app/docs)** | Interactive OpenAPI Swagger documentation for all REST endpoints |
| **Backend Health** | **[https://anti-money-zxrc.vercel.app/api/health](https://anti-money-zxrc.vercel.app/api/health)** | Real-time service, database, and ML engine operational status |

### 🔑 Demo Login Credentials

You can log in directly using any of the pre-seeded compliance roles below:

| Role | Username | Email | Password | Access Level |
|---|---|---|---|---|
| **Admin** *(Full Access)* | `admin` | `admin@aml-shield.com` | `Password123!` | Full system administration, surveillance rule management, ML retraining, user access |
| **AML Analyst** | `analyst` | `analyst@aml-shield.com` | `Password123!` | Transaction surveillance, alerts triage queue, feedback loop submissions |
| **Investigator** | `investigator` | `investigator@aml-shield.com` | `Password123!` | Case dossiers, evidence locker, investigator notes, FinCEN SAR filing workflows |
| **Auditor / Viewer** | `viewer` | `viewer@aml-shield.com` | `Password123!` | Read-only compliance audits, executive KPI summaries, and export downloads |

---

**AML Shield** is a production-ready, full-stack Anti-Money-Laundering surveillance web application designed for financial institutions, compliance teams, and forensic investigators. The system combines rule-based heuristics, statistical anomaly detection, unsupervised Machine Learning (Isolation Forest), graph network analytics (NetworkX), Explainable AI (natural language risk drivers and feature contributions), case management workflows, and an analyst feedback loop for false-positive reduction.

---

## 🌟 Key Features

1. **Multi-Tier Detection Pipeline**:
   - **Rule-Based Engine**: Configurable regulatory thresholds ($10k+ CTR mandate), structuring/smurfing detection ($8,000–$9,999 bursts), high-velocity spikes, FATF grey/black listed corridors, and tax haven secrecy indices.
   - **Statistical Outliers**: Z-scores against individual and peer baselines, turnover utilization rates, and counterparty dispersion.
   - **Machine Learning**: Unsupervised **Isolation Forest** with 11 engineered features predicting continuous anomaly scores without quantum dependencies.
   - **Graph Network Analytics**: Directed multigraph cycle finding ($A \to B \to C \to A$), Fan-In aggregation clusters, Fan-Out dispersion hubs, layering chains, and betweenness centrality.
   - **Normalized Composite Risk Score (0–100)**: Categorized into `Low (0-24)`, `Medium (25-49)`, `High (50-74)`, and `Critical (75-100)`.

2. **Explainable AI (XAI)**:
   - Dynamic natural language driver statements (e.g. `+ Transaction amount is 4.2x customer baseline average`, `+ 7 transactions occurred within 15 minutes`, `+ Circular transaction pattern detected`).
   - Component risk breakdown and feature importance weights with confidence metrics.

3. **Interactive Transaction Network Graph**:
   - Canvas-based physics simulation with zoom, pan, search, amount filtering, and topology highlighting (Circular, Layering, Fan-In, Fan-Out, Shells).

4. **False-Positive Reduction & Feedback Loop**:
   - Analysts submit feedback dispositions (`True Positive`, `False Positive`, `Needs Investigation`, `Confirmed Suspicious`) with override reasons to calibrate thresholds.
   - Performance metrics dashboard tracking False Positive Rate (FPR), Model Precision, Recall, and F1-Score.

5. **Investigation & Case Management**:
   - Case dossier, evidence locker, timestamped investigator notes timeline, and FinCEN SAR/STR regulatory filing tracking.

6. **Reporting & Regulatory Exports**:
   - Daily AML Reports, Suspicious Activity Reports (SAR), and Model Calibration Audits with instant download in **CSV** and **PDF** formats.

7. **Role-Based Access Control (RBAC)**:
   - `Admin`: Full access, rule management, user management, and ML retraining.
   - `AML Analyst`: Transaction monitoring, alert queue triage, and feedback submission.
   - `Investigator`: Case workspace, evidence locker, notes, and SAR drafting.
   - `Viewer`: Read-only audit access.

---

## 🏗️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Tailwind CSS, Vite, Recharts, Lucide Icons, Axios |
| **Backend** | Python 3.10+, FastAPI, Pydantic v2, SQLAlchemy 2.0, ReportLab |
| **Analytics & ML** | Scikit-learn (Isolation Forest), NetworkX, NumPy, Pandas |
| **Security** | JWT (HS256), Native Bcrypt password hashing, RBAC Middleware |
| **Database** | SQLite (zero-config local dev & tests) / PostgreSQL (production/Docker) |

---

## 🚀 Quick Start (Local Development)

### 1. Prerequisites
- Python 3.10+
- Node.js 18+ and npm

### 2. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Install Python dependencies
python -m pip install -r requirements.txt

# Seed realistic synthetic dataset (1,050+ customers, 1,600+ accounts, 20,500+ transactions)
python seed_data.py

# Start FastAPI backend server (http://localhost:8000)
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Frontend Setup
```bash
# In a separate terminal, navigate to frontend directory
cd frontend

# Install Node dependencies
npm install

# Start Vite frontend development server (http://localhost:5173)
npm run dev
```

Open your browser at: `http://localhost:5173`

---

## 🐳 Docker Deployment

The application includes a production-ready `docker-compose.yml` with PostgreSQL, backend, and frontend (Nginx):

```bash
# Build and run the entire stack
docker compose up --build
```
- **Frontend Dashboard**: `http://localhost:3000`
- **Backend API & Swagger Docs**: `http://localhost:8000/docs`
- **PostgreSQL**: `localhost:5432`

---

## 🔑 Default System Accounts

| Role | Username / Email | Password |
|---|---|---|
| **Admin** | `admin` / `admin@aml-shield.com` | `Password123!` |
| **AML Analyst** | `analyst` / `analyst@aml-shield.com` | `Password123!` |
| **Investigator** | `investigator` / `investigator@aml-shield.com` | `Password123!` |
| **Viewer** | `viewer` / `viewer@aml-shield.com` | `Password123!` |

---

## 🧪 Running Automated Tests

Run the full backend unit & integration test suite covering auth, rules, graph cycle algorithms, ML inference, risk scoring, and REST APIs:

```bash
python -m pytest backend/tests -v
```

---

## 📡 REST API Summary

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticate user and receive JWT bearer token |
| `GET` | `/api/dashboard/summary` | Executive AML KPIs and false-positive metrics |
| `GET` | `/api/dashboard/trends` | Historical volume & suspicious anomaly trends |
| `GET` | `/api/transactions` | Filterable, paginated transaction surveillance list |
| `GET` | `/api/transactions/{id}` | Detailed transaction dossier with XAI explanation |
| `GET` | `/api/customers` | Customer risk profiles and KYC verification status |
| `GET` | `/api/customers/{id}` | Behavioral baseline, counterparties, and history |
| `GET` | `/api/network` | Global transaction directed multigraph payload |
| `GET` | `/api/network/patterns/detected`| Detected circular loops, fan-in, fan-out, and hubs |
| `POST` | `/api/detection/analyze` | Real-time single transaction AML evaluation sandbox |
| `POST` | `/api/detection/batch` | Batch transaction analysis pipeline |
| `GET` | `/api/alerts` | Active AML alerts triage queue |
| `POST` | `/api/alerts/{id}/feedback` | Submit analyst true/false positive feedback |
| `GET` | `/api/cases` | Active financial crime investigation cases |
| `POST` | `/api/cases/{id}/notes` | Attach timestamped forensic notes |
| `GET` | `/api/reports/export/pdf` | Export compliance report in printable PDF format |
| `GET` | `/api/reports/export/csv` | Export compliance data in CSV spreadsheet format |
| `GET` | `/api/admin/rules` | Manage active surveillance rules and thresholds |
| `POST` | `/api/admin/models/retrain` | Calibrate ML model with latest feedback |

---

## 🔒 Security Compliance
- Zero Quantum Computing references or dependencies.
- Passwords hashed using standard native Bcrypt.
- Role-Based Access Control enforced on both backend API routes and frontend navigation.
- Audit logging for all authentication events, status updates, rule modifications, and case actions.
