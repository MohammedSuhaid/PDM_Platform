# 🎓 NexusEdu: Explain-and-Teach (E-T) Platform

<div align="center">

![Build Status](https://img.shields.io/badge/build-passing-brightgreen?style=for-the-badge&logo=github-actions)
![Jest Tests](https://img.shields.io/badge/jest%20tests-172%2F172%20passed%20(100%25)-success?style=for-the-badge&logo=jest)
![Coverage](https://img.shields.io/badge/coverage-30%2F30%20suites%20green-blue?style=for-the-badge)
![Node Version](https://img.shields.io/badge/node.js-%3E%3D18.0.0-339933?style=for-the-badge&logo=node.js)
![React Version](https://img.shields.io/badge/react-18.2.0-61DAFB?style=for-the-badge&logo=react)
![MongoDB](https://img.shields.io/badge/mongodb-6.0%2B-47A248?style=for-the-badge&logo=mongodb)
![License](https://img.shields.io/badge/license-MIT-purple?style=for-the-badge)

**A next-generation, real-time academic social network, peer-to-peer tutoring matching platform, educational short-form video streaming service, and proctored assessment system.**

[📄 Software Requirement Specification (SRS)](./docs/SRS_DOCUMENT.md) • [📐 Class Diagram](./docs/CLASS_DIAGRAM.md) • [📥 Word Document (DOCX)](./docs/SRS_DOCUMENT.docx) • [🌐 Google Docs HTML](./docs/SRS_DOCUMENT_GoogleDocs_Ready.html) • [🧪 QA Master Checklist](./qa/MASTER_CHECKLIST.md)

</div>

---

## 🌟 Executive Summary & Core Pillars

NexusEdu converges collaborative social learning, micro-tutoring, and verified academic assessment into a single seamless web ecosystem:

1. **📱 Academic Social Feed**: Micro-learning posts with rich media attachments (up to 100MB), nested resharing with commentary, and connection-filtered privacy.
2. **🎬 Short-Form Educational Reels**: Fast inline HTML5 video streaming with HTTP 206 Partial Content range requests, zero-drift `IntersectionObserver` scroll synchronization, and community video uploads.
3. **🧠 AI Study Portal & Explanations**: Interactive explanation repository with automated reading time estimates, key takeaway bullet summaries, and instant practice quiz generation.
4. **🤝 1-on-1 Tutoring & WebRTC Collaboration**: Skill-based mentor matching (`skillsTeach` ↔ `skillsLearn`), token escrow booking, real-time video, and collaborative notes.
5. **🛡️ Live Examination & Anti-Cheat Proctoring**: Synchronized timed examination rooms with live webcam feeds, window focus monitoring, and instant infraction telemetry.
6. **🌐 LinkedIn-Style Learning Network**: Complete connection graph (`request` → `pending` → `accept` → `connected`) with mutual ping-pong auto-accept and DM 403 gating.
7. **💎 Reputation & Privilege Shop**: Dynamic Elo rating updates, skill token transfers, and profile cosmetic / verified badge redemptions.

---

## 📐 System Architecture & Class Diagram

The system is built on a 13-entity domain model with strict indexing, cryptographic transaction signatures, and bi-directional real-time event rooms.

<div align="center">

![NexusEdu Full System Class Diagram](./docs/class_diagram.png)

*Figure 1: NexusEdu Full System Object-Oriented Class & Entity Architecture*

</div>

For detailed entity specifications, schema definitions, and relationship matrices, please refer to [**`docs/CLASS_DIAGRAM.md`**](./docs/CLASS_DIAGRAM.md).

---

## 🛠️ Technology Stack

| Layer | Technologies & Frameworks | Description |
|---|---|---|
| **Frontend Core** | **React 18.2, React Router v6, Vite 5.4** | Declarative SPA rendering, client-side routing, and high-speed HMR bundling. |
| **Frontend UI/UX** | **Vanilla CSS3 Custom Tokens, ThemeContext** | Glassmorphism design system supporting Light/Dark theming with zero FOUC. |
| **Backend Core** | **Node.js 18+ LTS, Express.js 4.19** | Asynchronous REST API server, rate limiting, and range streaming engine. |
| **Database & ODM** | **MongoDB 6.0+, Mongoose ODM 8.2** | Document store with compound indexes, transactions, and schema validations. |
| **Real-Time & Media** | **Socket.io 4.7, WebRTC, Multer 1.4** | Full-duplex event messaging, video streaming, and multipart file uploads. |
| **Security & Auth** | **JSON Web Tokens (JWT), Bcrypt.js (10 rounds)** | Stateless authentication, encrypted passwords, and HMAC-SHA256 ledger signatures. |
| **Testing & SRE** | **Jest 29.7, Supertest, Playwright** | 24 Jest test suites (113/113 passing) and automated E2E validation runners. |

---

## 📂 Project Directory Structure

```text
nexusedu/
├── .github/                      # GitHub Actions CI/CD workflows
│   └── workflows/ci.yml          # Automated test & build pipeline
├── backend/                      # Express.js REST API & Socket.io Server
│   ├── src/
│   │   ├── config/               # Database & environment configurations
│   │   ├── controllers/          # Business logic handlers (auth, post, connection, etc.)
│   │   ├── middlewares/          # Auth, gating, upload, and error middlewares
│   │   ├── models/               # 13 Mongoose domain schemas (User, Post, Connection, etc.)
│   │   ├── routes/               # Express REST endpoint declarations
│   │   ├── services/             # Core service layers & aggregation logic
│   │   └── sockets/              # Socket.io room handlers & real-time dispatchers
│   ├── tests/                    # 24 Jest unit & integration test suites
│   ├── .env.example              # Backend environment template
│   └── package.json
├── frontend/                     # React 18 + Vite Single Page Application
│   ├── src/
│   │   ├── components/           # Reusable UI components (ConnectButton, PasswordInput, etc.)
│   │   ├── context/              # Auth, Theme, and Toast React Context providers
│   │   ├── pages/                # Application views (SocialFeed, Reels, Network, Exams, etc.)
│   │   ├── services/             # Axios API client & socket connections
│   │   └── index.css             # Theme design system & CSS variables
│   ├── public/                   # Static assets & icons
│   ├── .env.example              # Frontend environment template
│   ├── index.html                # Pre-hydration script for FOUC prevention
│   └── vite.config.js
├── docs/                         # Comprehensive Academic & Reviewer Documentation
│   ├── SRS_DOCUMENT.md           # Software Requirement Specification (Markdown)
│   ├── SRS_DOCUMENT.docx         # Formatted Microsoft Word Document
│   ├── SRS_DOCUMENT_GoogleDocs_Ready.html # Google Docs Import Format
│   ├── CLASS_DIAGRAM.md          # Standalone Class Diagram & Models
│   ├── class_diagram.png         # High-resolution 2400x1200 architecture image
│   └── FEATURE_GUIDE.md          # 48-Feature Test & Compliance Guide
├── qa/                           # Quality Assurance & Verification Reports
│   ├── e2e-suite.cjs             # Automated E2E Test Suite Runner
│   ├── MASTER_CHECKLIST.md       # Master 48-feature verification matrix
│   ├── FINAL_AUDIT_REPORT.md     # Production readiness & remediation report
│   └── BUGS_DIAGNOSIS_LOG.md     # Defect diagnosis & resolution log
├── .gitignore                    # Production gitignore
├── .dockerignore                 # Docker ignore rules
├── docker-compose.yml            # Multi-container Docker configuration
├── Dockerfile                    # Production multi-stage Docker build
├── CONTRIBUTING.md               # Developer & contributor guidelines
├── SECURITY.md                   # Security policy & vulnerability reporting
├── LICENSE                       # MIT License
├── package.json                  # Root monorepo orchestration scripts
└── start.js                      # Unified dual-server launcher
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** (v18.0.0 or higher)
- **npm** (v9.0.0 or higher)
- **MongoDB** (Local instance or MongoDB Atlas URI)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/syedkafi-lab/CSE470_Project_NexusEdu.git
   cd CSE470_Project_NexusEdu
   ```

2. **Install all dependencies**:
   ```bash
   npm install
   npm --prefix backend install
   npm --prefix frontend install
   ```

3. **Configure Environment Variables**:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

4. **Seed Sample Academic Data (Optional)**:
   ```bash
   npm run seed
   ```

5. **Start the Platform**:
   ```bash
   npm start
   ```
   *The application will launch at **`http://localhost:5000`** with hot module replacement.*

---

## 🧪 Testing & Verification

NexusEdu is rigorously tested with automated regression suites:

```bash
# 1. Run all 24 Backend Jest Test Suites (113/113 Passing)
npm run test:backend

# 2. Validate Frontend Production Build
npm run test:frontend

# 3. Run Automated E2E Flow (F1-F10)
node qa/e2e-suite.cjs
```

---

## 📑 Documentation Links for Reviewers & Clients

| Document Title | Markdown Specification | Word Document (.docx) | Google Docs Import (.html) |
|---|:---:|:---:|:---:|
| **Software Requirement Specification (SRS)** | [SRS_DOCUMENT.md](./docs/SRS_DOCUMENT.md) | [📥 Download DOCX](./docs/SRS_DOCUMENT.docx) | [🌐 Open HTML](./docs/SRS_DOCUMENT_GoogleDocs_Ready.html) |
| **Technical Implementation Guide** | [IMPLEMENTATION_GUIDE.md](./docs/IMPLEMENTATION_GUIDE.md) | [📥 Download DOCX](./docs/IMPLEMENTATION_GUIDE.docx) | [🌐 Open HTML](./docs/IMPLEMENTATION_GUIDE_GoogleDocs_Ready.html) |
| **System & Architecture Study Guide** | [STUDY_GUIDE.md](./docs/STUDY_GUIDE.md) | [📥 Download DOCX](./docs/STUDY_GUIDE.docx) | [🌐 Open HTML](./docs/STUDY_GUIDE_GoogleDocs_Ready.html) |
| **Feature Mapping & Testing Guide** | [FEATURE_GUIDE.md](./docs/FEATURE_GUIDE.md) | [📥 Download DOCX](./docs/FEATURE_GUIDE.docx) | [🌐 Open HTML](./docs/FEATURE_GUIDE_GoogleDocs_Ready.html) |
| **Master Viva & Live Demonstration Guide** | [VIVA_AND_DEMO_GUIDE.md](./docs/VIVA_AND_DEMO_GUIDE.md) | [📥 Download DOCX](./docs/VIVA_AND_DEMO_GUIDE.docx) | [🌐 Open HTML](./docs/VIVA_AND_DEMO_GUIDE_GoogleDocs_Ready.html) |
| **Full System Class Diagram** | [CLASS_DIAGRAM.md](./docs/CLASS_DIAGRAM.md) | — | [🖼️ View Image](./docs/class_diagram.png) |
| **Master 48-Feature Quality Checklist** | [MASTER_CHECKLIST.md](./qa/MASTER_CHECKLIST.md) | — | — |
| **Final SRE & Audit Report** | [FINAL_AUDIT_REPORT.md](./qa/FINAL_AUDIT_REPORT.md) | — | — |

---

## ⚖️ License & Academic Notice

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.  
Developed as part of the **CS470 Software Engineering Capstone Project**.
