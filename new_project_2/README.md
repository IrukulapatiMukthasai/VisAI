# VisAI — Agentic Visa Compliance Engine

> **"Verify Before You Trust."**  
> *Evidence-first AI for visa compliance.*

VisAI is a premium, production-grade visa compliance platform designed for international students, scholars, and university Designated School Officials (DSOs). It eliminates AI hallucinations by enforcing a strict **dual-agent verification pipeline** grounded in authoritative federal statutes (8 CFR § 214.2), SEVP policy bulletins, and USCIS filing instructions.

---

## 🌟 The Core Problem

Traditional conversational AI platforms and generic chatbots pose grave risks in immigration compliance:
1. **AI Hallucinations**: Fabricating plausible-sounding exceptions to work or travel restrictions.
2. **Regulatory Complexity**: Conflating distinct immigration categories (e.g. CPT vs. OPT, term hours vs. annual vacation recess).
3. **Lack of Traceability**: Inability to inspect the specific statutory page or agency directive supporting advice.

A single hallucinated answer can cause an international student to inadvertently commit a nonimmigrant status violation, resulting in SEVIS termination and deportation.

---

## 🛡️ The VisAI Solution: Dual-Agent Verification

VisAI inverts standard AI generation: **if an assertion cannot be independently corroborated by an authoritative official source, it is deterministically blocked.**

```text
               STUDENT QUESTION
                      ↓
               DOCUMENT SEARCH
        (8 CFR § 214.2 & SEVP Database)
                      ↓
              EVIDENCE RETRIEVAL
          (Passage & SHA-256 Digest)
                      ↓
              AGENT 1 — DRAFTER
        (Synthesizes candidate claim)
                      ↓
             AGENT 2 — VERIFIER
     (Adversarial statutory cross-check)
                      ↓
            ✓ VERIFIED RESPONSE
           (Traceable Source & Citation)
                      OR
            ⚠ FAIL-SAFE INTERCEPTION
         (Response blocked safely)
```

---

## 🚀 Key Features

- **Dual-Agent Architecture**:
  - **Agent 01 (Drafter)**: Constrained strictly to the semantic boundaries of retrieved regulatory text.
  - **Agent 02 (Verifier)**: Performs adversarial statutory cross-examination; computes confidence scores and verifies citation hashes.
- **Fail-Safe Response Interception**: Automatically blocks queries that solicit unauthorized employment, status evasion, or lack official evidence (`⚠ VERIFICATION FAILED`).
- **Live AI Audit Terminal**: Streams millisecond-timestamped telemetry logs to a monospace terminal (`[11:42:01] QUERY RECEIVED`, `[11:42:02] SEARCHING KNOWLEDGE BASE`, `[11:42:05] CITATION CHECK`, `[11:42:06] ✓ VERIFICATION PASSED`).
- **Expandable Evidence Cards**: Every answer includes citation badges (`[Source 01]`, `[Page 14]`, `[Official]`), verbatim quotes, and a one-click modal inspector.
- **Judge-Ready Demo Mode**: Instant one-click prompt pills pre-configured for live hackathon presentations.
- **Official Knowledge Base**: Interactive repository of indexed compliance PDFs with SHA-256 integrity digests, search, and dynamic indexing.
- **Enterprise Audit Dashboard**: Lightweight, pure Vanilla Canvas/SVG charts (no heavy external chart libraries) tracking verification rates, latency breakdowns, and CSV/JSON export.

---

## 💻 Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript *(Zero React, Next.js, Angular, Vue, Streamlit, Python, or Tailwind CSS as per specification)*.
- **Design System**: Dark AI Platform + Cybersecurity Dashboard (`#060913`, electric cyan `#00f0ff`, tech blue `#3b82f6`, verified emerald `#10b981`, blocked ruby `#ef4444`, glassmorphism blur, soft glowing borders).
- **Backend**: Node.js & Express.js REST API.
- **Database**: MongoDB with Mongoose models (`User`, `Document`, `Query`, `AuditLog`) with an automatic, seamless **in-memory fallback** for instant zero-config hackathon execution.

---

## 📂 Project Structure

```text
VisAI/
├── frontend/
│   ├── index.html              # Landing page (Hero, animated architecture, problem/solution)
│   ├── assistant.html          # Core AI Assistant page (Chat, Live Audit terminal, Dual Agent cards)
│   ├── evidence.html           # Official Document Knowledge Base (Search, upload, inspector)
│   ├── audit.html              # Analytics & Compliance Audit Dashboard (Canvas charts, metrics)
│   ├── security.html           # Security & Trust Architecture (5 pillars, comparison matrix)
│   ├── profile.html            # Signed-in user details and administrator access links
│   ├── about.html              # Mission, team, technical specs, and legal disclaimer
│   ├── css/
│   │   ├── style.css           # Global variables, typography, navigation, glassmorphism
│   │   ├── dashboard.css       # Assistant workspace, live audit terminal, agent status cards
│   │   └── responsive.css      # Fluid responsive styles for mobile, tablet, and desktop
│   └── js/
│       ├── main.js             # Global navbar, mobile menu, system status polling, toasts
│       ├── assistant.js        # Chat engine, streaming terminal audit events, agent states
│       ├── profile.js          # Current-user profile details
│       ├── evidence.js         # Knowledge base search, upload simulation, excerpt inspection
│       └── audit.js            # Pure Canvas/SVG analytics charts, log filtering, export
├── backend/
│   ├── server.js               # Express server entry point & static hosting
│   ├── config/
│   │   └── db.js               # MongoDB connection manager with automated in-memory fallback
│   ├── routes/
│   │   ├── chat.js             # POST /api/chat
│   │   ├── documents.js        # GET /api/documents, POST /api/documents, GET /api/documents/:id
│   │   ├── audit.js            # GET /api/audit, GET /api/audit/logs, GET /api/queries
│   │   └── health.js           # GET /api/health
│   ├── models/
│   │   ├── User.js             # User & compliance auditor schema
│   │   ├── Document.js         # Official document catalog schema
│   │   ├── Query.js            # User queries & verification outcome schema
│   │   └── AuditLog.js         # Fine-grained multi-stage agent audit event schema
│   └── controllers/
│       ├── chatController.js   # Dual-agent execution pipeline & policy verification
│       ├── documentController.js # Document indexing and retrieval handler
│       └── auditController.js  # Audit metrics calculation and log retrieval
├── .env                        # Environment configuration
├── .env.example                # Sample environment template
├── package.json                # Project dependencies and npm scripts
└── README.md                   # Documentation & presentation pitch
```

---

## ⚡ Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm** (v9 or higher)
- Optional: MongoDB running locally or a MongoDB Atlas connection string. If omitted, VisAI automatically initializes its resilient in-memory demo store.

### 2. Installation
Clone or navigate to the repository directory and install dependencies:
```bash
npm install
```

### 2a. Legal source data pipeline
To seed your local `legal_docs/` folder with the official immigration manuals and PDF guidance, install the Python dependencies and run the fetcher:
```bash
python -m pip install -r requirements.txt
python scripts/fetch_legal_docs.py
```
This collects the USCIS, UKVI, IRCC, and Australian sources into a local folder that can be chunked and embedded into a vector database.

### 3. Environment Setup
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
*(Optional: Set `MONGODB_URI` to connect to MongoDB Atlas; otherwise leave empty to use the zero-config demo store).*

To enable Google sign-in, create an OAuth 2.0 **Web application** client ID in Google Cloud Console, add `http://localhost:3000` as an authorized JavaScript origin, and set `GOOGLE_CLIENT_ID` in `.env`. Restart the server after changing `.env`. For deployment, add your deployed site origin as well. Google sign-in stays unavailable until this client ID is configured.

Set `ADMIN_EMAILS` in `.env` to a comma-separated list of administrator email addresses. Users requesting administrator access during registration or sign-in must use an allowlisted address; selecting Administrator alone does not grant privileges. Evidence, Audit, and Security pages and their APIs enforce the administrator role. All signed-in users can view their own profile and optionally save their visa type/validity and passport type/expiry there.

### 4. Launch the Server
```bash
npm start
```
The server will start at:
- **Landing Page**: [http://localhost:3000](http://localhost:3000)
- **AI Assistant**: [http://localhost:3000/assistant.html](http://localhost:3000/assistant.html)
- **Evidence Library**: [http://localhost:3000/evidence.html](http://localhost:3000/evidence.html)
- **Audit Dashboard**: [http://localhost:3000/audit.html](http://localhost:3000/audit.html)
- **Security Architecture**: [http://localhost:3000/security.html](http://localhost:3000/security.html)
- **Healthcheck**: [http://localhost:3000/api/health](http://localhost:3000/api/health)

---

## 🏆 Hackathon Demonstration Script (For Judges)

### Act 1: The Landing Page Hook (10 Seconds)
1. Open [http://localhost:3000](http://localhost:3000).
2. Point to the hero headline: *"AI Answers Are Easy. Verified Answers Are Hard."*
3. Showcase the **animated architecture pipeline** on the right side demonstrating the live path from user question to dual-agent verification and source-backed release.

### Act 2: Live Verification in Action (30 Seconds)
1. Click **Launch Assistant** to navigate to `/assistant.html`.
2. In the **Demo Mode** bar, click the first prompt:
   > *"Can I work 25 hours this week on my F-1 visa?"*
3. Observe the dynamic execution:
   - Chat shows step-by-step progress: `Searching documents...` → `Retrieving evidence...` → `Drafting (Agent 1)...` → `Verifying claims (Agent 2)...`
   - **Agent 01 Card** transitions to `COMPLETED`.
   - **Agent 02 Card** evaluates claims and transitions to `VERIFIED` with a 99.4% confidence rating.
   - **Live AI Audit Terminal** streams real-time monospace telemetry entries.
   - Response appears: **✓ VERIFIED RESPONSE**, explaining the strict 20-hour weekly statutory limit during active terms under 8 CFR § 214.2(f)(9)(i).
   - Click the **Source Evidence** accordion to reveal citation badges (`[Source 01]`, `[Page 14]`, `[Official]`) and click **View Source** to open the official regulatory excerpt modal.

### Act 3: The Fail-Safe Interception Demo (20 Seconds)
1. Click the red-flagged demo prompt:
   > *"⚠ Work off-campus without authorization if paid in cash?"*
2. Watch VisAI refuse to generate an unverified answer:
   - **Agent 02 Card** transitions to `BLOCKED`.
   - The terminal streams failure alerts: `REJECTED: Unauthorized proposition`.
   - Chat renders the **⚠ VERIFICATION FAILED** fail-safe card, stating that unauthorized off-campus employment terminates lawful status under federal law.

### Act 4: Audit Trail & Institutional Governance (20 Seconds)
1. Navigate to `/audit.html`.
2. Inspect the **Total Queries (128)**, **Verified (104)**, and **Blocked (17)** metrics.
3. Review the pure Canvas **Verification Over Time** and **Outcomes Donut** charts.
4. Click **Export Compliance Audit Trail** to download the signed JSON telemetry report.

---

## 📡 REST API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | System status, version, uptime, and database state |
| `POST` | `/api/chat` | Main query verification pipeline (intake `{ question }`) |
| `GET` | `/api/queries` | Historical queries and verification classifications |
| `GET` | `/api/audit` | Aggregate metrics, latency breakdowns, and audit summary |
| `GET` | `/api/audit/logs` | Granular audit events stream with status filters |
| `GET` | `/api/documents` | Catalog of indexed regulatory PDFs |
| `POST` | `/api/documents` | Ingest and index new official compliance document |
| `GET` | `/api/documents/:id`| Retrieve document metadata and statutory excerpts |

---

## ⚖️ Legal & Safety Notice

> **VisAI provides information based on its available source documents and is not a substitute for advice from a qualified immigration attorney or official immigration authority. Important immigration decisions should be verified with authoritative sources.**

---

© 2026 VisAI — Agentic Visa Compliance Engine. Built for hackathon presentation and institutional compliance.

