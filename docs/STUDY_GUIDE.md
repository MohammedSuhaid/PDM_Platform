# 📚 NexusEdu (Explain-&-Teach Platform) — Comprehensive System & Architecture Study Guide

> **Document Version**: 2.0 (Master Academic & Engineering Study Guide)  
> **Course / Capstone**: CSE470 Software Engineering Capstone Project  
> **Target Audience**: Academic Reviewers, Faculty Evaluators, System Architects & Full-Stack Developers  
> **Repository**: [NexusEdu Platform (CSE470)](../README.md)  
> **Architecture Pattern**: 3-Tier Client-Server Architecture (MVC + Micro-Services Layering)

---

## 📑 Table of Contents

1. [Executive Overview & Core Platform Vision](#1-executive-overview--core-platform-vision)
2. [3-Tier System Architecture & Core Frameworks](#2-3-tier-system-architecture--core-frameworks)
3. [Technology Stack & Package Registry](#3-technology-stack--package-registry)
4. [Deep-Dive Module Breakdown (All 10 Modules & 48 Features)](#4-deep-dive-module-breakdown-all-10-modules--48-features)
   - [Module 1: Authentication & User Profile Management](#module-1-authentication--user-profile-management)
   - [Module 2: Academic Explanations & AI Study Portal](#module-2-academic-explanations--ai-study-portal)
   - [Module 3: 1-on-1 Tutoring Marketplace & WebRTC Rooms](#module-3-1-on-1-tutoring-marketplace--webrtc-rooms)
   - [Module 4: Live Examination & Anti-Cheat Proctoring](#module-4-live-examination--anti-cheat-proctoring)
   - [Module 5: Token Economy & Privilege Shop](#module-5-token-economy--privilege-shop)
   - [Module 6: Academic Social Feed & Media Ingestion](#module-6-academic-social-feed--media-ingestion)
   - [Module 7: Educational Video Reels & Inline Range Streaming](#module-7-educational-video-reels--inline-range-streaming)
   - [Module 8: Learning Network & Connection Handshake](#module-8-learning-network--connection-handshake)
   - [Module 9: Analytics, GDPR Compliance & Content Moderation](#module-9-analytics-gdpr-compliance--content-moderation)
   - [Module 10: Cross-Cutting UX, Theming & Accessibility](#module-10-cross-cutting-ux-theming--accessibility)
5. [Life of a Request: End-to-End System Workflows](#5-life-of-a-request-end-to-end-system-workflows)
6. [Key Engineering Challenges & Forensic Bug Remediation](#6-key-engineering-challenges--forensic-bug-remediation)
7. [Viva, Evaluation & Academic Defense FAQ](#7-viva-evaluation--academic-defense-faq)

---

## 1. Executive Overview & Core Platform Vision

### 1.1 The Academic Problem
Traditional Learning Management Systems (LMS) and video platforms suffer from fragmentation:
- Social platforms lack verified academic credibility, peer rating rubrics, and structured tutoring escrow.
- Traditional LMS platforms lack real-time peer engagement, short-form micro-learning video reels, and interactive anti-cheat proctoring rooms.
- Students struggling with specific concepts cannot easily find qualified peers, while peer tutors lack a verifiable reputation ledger and token incentives.

### 1.2 The NexusEdu Solution
NexusEdu unites **5 interconnected academic pillars** into a unified real-time ecosystem:
1. **Academic Social Network**: A connection-filtered feed where students and educators publish micro-learning posts with rich media attachments (up to 100MB) and reshare content with personal commentary.
2. **Short-Form Educational Reels**: High-density video explainers streaming inline via HTTP 206 Partial Content range requests and synchronized with `IntersectionObserver` viewport observers.
3. **AI-Assisted Explanation Portal**: An indexed knowledge repository offering reading time estimates, key takeaway bullet extractions, and instant interactive practice quizzes.
4. **Peer Tutoring & WebRTC Collaboration**: Smart mentor matching (`skillsTeach` ↔ `skillsLearn`), token escrow locks, full-duplex video/audio rooms, and synchronized collaborative workspaces.
5. **Proctored Examination Suite**: Synchronized timed testing rooms featuring live webcam monitoring, Page Visibility tab blur infraction telemetry, and live instructor intervention.

---

## 2. 3-Tier System Architecture & Core Frameworks

NexusEdu is architected as a **3-Tier Distributed Web Application**:

```text
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           TIER 1: PRESENTATION (CLIENT)                         │
│                                                                                 │
│  • React 18 Single Page Application (SPA) bundled via Vite 5.4                  │
│  • Client-Side Routing: React Router DOM v6 with protected route wrappers       │
│  • Reactive State Management: Context API (AuthContext, ThemeContext, Toast)    │
│  • Design System: Pure CSS Custom Properties with Light/Dark Theme Switching    │
│  • Real-Time Transport: Socket.io Client 4.7 + WebRTC Peer Connections          │
│  • Video Player: Native HTML5 Video Element with HTTP Range Seek Controllers    │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │ HTTPS / REST API / WSS WebSockets
┌────────────────────────────────────────▼────────────────────────────────────────┐
│                        TIER 2: APPLICATION & LOGIC (SERVER)                     │
│                                                                                 │
│  • Runtime: Node.js (v18+ LTS / v20 LTS) Asynchronous Event Loop                │
│  • Web Framework: Express.js 4.19 REST API Server                               │
│  • Security Layer: Helmet (HTTP headers), CORS, Express Rate Limit, Bcrypt.js   │
│  • Authentication: Stateless JSON Web Tokens (JWT) + Secure HttpOnly Cookies    │
│  • File Ingestion: Multer Multipart Pipeline with MIME & Path-Traversal Guards  │
│  • Streaming Engine: HTTP 206 Partial Content Range Streamer for Video Reels    │
│  • Real-Time Dispatcher: Socket.io Server Rooms (Chat, Tutoring, Proctoring)    │
│  • Cryptographic Ledger: HMAC-SHA256 Transaction Signature Generator            │
└────────────────────────────────────────┬────────────────────────────────────────┘
                                         │ Mongoose ODM 8.2 (TCP Port 27017)
┌────────────────────────────────────────▼────────────────────────────────────────┐
│                           TIER 3: DATA & STORAGE (DATABASE)                     │
│                                                                                 │
│  • Database: MongoDB 6.0+ Document Database                                     │
│  • Data Modeling: Mongoose ODM with Strict Schemas & Hook Middlewares           │
│  • Indexing Architecture:                                                       │
│      - Connection Compound Unique: { requester: 1, recipient: 1 } (Bilateral)   │
│      - Post Query Index: { author: 1, createdAt: -1 } (Fast Feed Fan-Out)      │
│      - Rating Unique Compound: { explanation: 1, user: 1 } (One review/user)   │
│      - Transaction Signature Index: { signature: 1 } (HMAC tamper check)        │
│  • Testing Engine: Embedded In-Memory MongoDB (MongoMemoryServer 9.2)           │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Technology Stack & Package Registry

### 3.1 Frontend Packages (`frontend/package.json`)

| Package | Version | Architectural Purpose & Implementation Rationale |
|---|---|---|
| **`react`** | `^18.2.0` | Core UI engine providing concurrent rendering, declarative JSX components, and Hooks lifecycle management. |
| **`react-dom`** | `^18.2.0` | DOM renderer mounting the React component hierarchy into `index.html`. |
| **`react-router-dom`** | `^6.22.3` | Client-side routing engine managing SPA navigation, dynamic route params (`/exam/:id`, `/profile/:id`), and Auth Guards. |
| **`lucide-react`** | `^0.359.0` | Lightweight SVG icon library providing uniform, tree-shakable icons for UI controls and navigation bars. |
| **`socket.io-client`** | `^4.7.5` | WebSocket client handling full-duplex events for direct messages, exam infraction pings, and WebRTC signaling. |
| **`vite`** | `^5.4.21` | Next-generation frontend build tool providing lightning-fast Hot Module Replacement (HMR) and optimized Rollup bundles. |

### 3.2 Backend Packages (`backend/package.json`)

| Package | Version | Architectural Purpose & Implementation Rationale |
|---|---|---|
| **`express`** | `^4.19.2` | High-throughput asynchronous routing and HTTP request handling framework. |
| **`mongoose`** | `^8.3.4` | Object Data Modeling (ODM) library for MongoDB providing schema enforcement, validation hooks, and population pipelines. |
| **`jsonwebtoken`** | `^9.0.2` | Cryptographic JWT signing and verification for stateless Bearer authentication headers. |
| **`bcryptjs`** | `^2.4.3` | One-way cryptographic password hashing using salted bcrypt hashing with 10 salt rounds. |
| **`socket.io`** | `^4.7.5` | Real-time event transport managing room subscriptions, collaborative workspaces, and proctoring telemetry. |
| **`multer`** | `^1.4.5-lts.1` | Multipart/form-data handler managing large binary file uploads (images, PDFs, MP4 video reels up to 100MB). |
| **`helmet`** | `^8.3.0` | HTTP security middleware injecting standard protection headers (`X-Content-Type-Options`, `X-Frame-Options`, `CSP`). |
| **`cors`** | `^2.8.5` | Cross-Origin Resource Sharing middleware enabling secure cross-port communication between Vite (client) and Express (API). |
| **`express-rate-limit`** | `^8.6.2` | Rate limiting middleware protecting sensitive authentication endpoints from brute-force dictionary attacks. |
| **`dotenv`** | `^16.4.5` | Zero-dependency module loading environment variables from `.env` files into `process.env`. |

### 3.3 Testing & Quality Assurance Tooling

| Package | Version | Architectural Purpose & Implementation Rationale |
|---|---|---|
| **`jest`** | `^29.7.0` | Unit and integration test runner with ESM module support (`--experimental-vm-modules`) and assertion engines. |
| **`supertest`** | `^7.0.0` | HTTP assertion library testing Express REST routes end-to-end without binding to physical network ports. |
| **`mongodb-memory-server`** | `^9.2.0` | Spawns a real, isolated in-memory MongoDB instance per test suite, guaranteeing 100% database test isolation without external dependencies. |

---

## 4. Deep-Dive Module Breakdown (All 10 Modules & 48 Features)

---

### Module 1: Authentication & User Profile Management
- **Key Concepts**: User entity lifecycle, bcrypt password security, JWT stateless session authentication, profile customization, and initials fallback logic.
- **Features Included**:
  - **F1 (Profile Bio, Avatar & Availability)**: Users configure personal bios, teach skills (`skillsTeach[]`), learn skills (`skillsLearn[]`), and weekly availability slots. Supports avatar file upload (≤5MB) with automatic fallback to first-letter initials badges if no avatar is provided.
  - **F2 (Authentication & Password Toggle)**: Signup and login endpoints issuing Bearer JWT tokens. Password inputs feature an accessible eye icon toggle switching input types dynamically (`password` ↔ `text`) with `aria-pressed` attributes.
  - **F13 (Skill-Swap Directory)**: Directory querying users with complementary skill tags (`skillsTeach` matching user's `skillsLearn`).

```text
[User Form] ──(Bcrypt 10 Rounds)──> [Hash Password] ──(Store User)──> [MongoDB]
                                                                        │
[Login Request] ──(Verify Hash)──> [Sign JWT (7d Expiry)] ─────────────┘
                                         │
                                [Bearer Token Header] ──> [Protected Routes]
```

- **Core Files**:
  - Model: [`backend/src/models/User.js`](../backend/src/models/User.js)
  - Controller: [`backend/src/controllers/authController.js`](../backend/src/controllers/authController.js), [`backend/src/controllers/userController.js`](../backend/src/controllers/userController.js)
  - Middleware: [`backend/src/middleware/auth.js`](../backend/src/middleware/auth.js)
  - Frontend: [`frontend/src/pages/AuthPages.jsx`](../frontend/src/pages/AuthPages.jsx), [`frontend/src/components/PasswordInput.jsx`](../frontend/src/components/PasswordInput.jsx), [`frontend/src/components/AvatarPicker.jsx`](../frontend/src/components/AvatarPicker.jsx)
  - Test Suite: [`backend/tests/authService.test.js`](../backend/tests/authService.test.js), [`backend/tests/userService.test.js`](../backend/tests/userService.test.js)

---

### Module 2: Academic Explanations & AI Study Portal
- **Key Concepts**: Peer knowledge sharing, markdown & code snippet rendering, revision history schema, multi-criteria rubric ratings, Elo reputation engine, and AI summary/quiz generation.
- **Features Included**:
  - **F3 (Explanation Creation)**: Rich markdown creation with code syntax highlighting, difficulty categorization, and topic tagging.
  - **F4 & F5 (Editing, Deletion & Version History)**: Version schema snapshots retaining previous revisions whenever edits occur.
  - **F6 (Academic Taxonomy)**: Computer Science and Engineering skill taxonomy auto-suggestions.
  - **F7 & F8 (Rubric Peer Reviews & Aggregation)**: 5-Star composite score combined with rubric sliders (Clarity, Technical Depth, Structure) recalculating overall average ratings atomically.
  - **F9 (Elo Reputation Engine)**: Skill-specific Elo rating calculations with nightly decay adjustments.
  - **F10, F11, F12 (Search, AI Summary & Practice Quiz)**: Multi-parameter search filter, automated reading time estimation, key takeaway bullet extraction, and instant interactive multiple-choice practice quizzes.

- **Core Files**:
  - Models: [`backend/src/models/Explanation.js`](../backend/src/models/Explanation.js), [`backend/src/models/Rating.js`](../backend/src/models/Rating.js), [`backend/src/models/Taxonomy.js`](../backend/src/models/Taxonomy.js)
  - Services: [`backend/src/services/explanationService.js`](../backend/src/services/explanationService.js), [`backend/src/services/ratingService.js`](../backend/src/services/ratingService.js), [`backend/src/services/reputationService.js`](../backend/src/services/reputationService.js)
  - Frontend: [`frontend/src/pages/BrowsePage.jsx`](../frontend/src/pages/BrowsePage.jsx), [`frontend/src/components/CodeBlock.jsx`](../frontend/src/components/CodeBlock.jsx)
  - Test Suite: [`backend/tests/explanationService.test.js`](../backend/tests/explanationService.test.js), [`backend/tests/ratingService.test.js`](../backend/tests/ratingService.test.js)

---

### Module 3: 1-on-1 Tutoring Marketplace & WebRTC Rooms
- **Key Concepts**: Mentor matching algorithm, skill token escrow locks, WebRTC peer signaling, collaborative workspaces, and post-session escrow transfers.
- **Features Included**:
  - **F14 & F15 (Tutor Discovery & Smart Matching Algorithm)**: Tutor cards displaying hourly rates and Elo scores; matching score formula: `score = w1*rep(teach) + w2*rep(learn) + w3*availabilityOverlap + w4*proximity`.
  - **F16 & F17 (Session Booking, Escrow & Calendar)**: Booking appointment holds student's skill tokens in escrow; scheduled sessions populate the interactive calendar grid.
  - **F18 & F19 (WebRTC Video Room & Collaborative Workspace)**: WebRTC audio/video peer connection via Socket.io signaling; real-time synchronized notepad for collaborative code exchange.
  - **F20 & F21 (Post-Session Feedback & Escrow Release)**: Both parties submit evaluations; upon completion, escrowed skill points are automatically transferred to the tutor's account.
  - **F22 (Joint Explanation Co-Authoring)**: Allows tutors and learners to jointly publish explanations referencing both authors in `coAuthors[]`.

```text
[Learner Books Session] ──> [Tokens Locked in Escrow] ──> [Session Starts]
                                                                │
[WebRTC Video / Notes] <────────────────────────────────────────┘
         │
[Session Concluded] ──> [Mutual Feedback Submitted] ──> [Escrow Tokens Released to Tutor]
```

- **Core Files**:
  - Model: [`backend/src/models/TutoringSession.js`](../backend/src/models/TutoringSession.js)
  - Service & Controller: [`backend/src/services/tutoringService.js`](../backend/src/services/tutoringService.js), [`backend/src/controllers/tutoringController.js`](../backend/src/controllers/tutoringController.js)
  - Sockets: [`backend/src/sockets/socket.js`](../backend/src/sockets/socket.js)
  - Frontend: [`frontend/src/pages/TutoringPage.jsx`](../frontend/src/pages/TutoringPage.jsx), [`frontend/src/pages/CalendarPage.jsx`](../frontend/src/pages/CalendarPage.jsx), [`frontend/src/pages/LiveExamRoomPage.jsx`](../frontend/src/pages/LiveExamRoomPage.jsx)
  - Test Suite: [`backend/tests/tutoringService.test.js`](../backend/tests/tutoringService.test.js), [`backend/tests/realtime.test.js`](../backend/tests/realtime.test.js)

---

### Module 4: Live Examination & Anti-Cheat Proctoring
- **Key Concepts**: Timed assessment engine, synchronized server countdown timers, Page Visibility API monitoring, real-time proctor infraction telemetry, and live disciplinary actions.
- **Features Included**:
  - **F33 (Timed Virtual Exam Engine)**: Supervisor exam builder with automated grading and auto-submit on countdown expiry.
  - **F34 (Anti-Cheat Tab Blur Telemetry)**: Client `visibilitychange` and `blur` event listeners detecting tab switching, window minimization, or camera loss, emitting real-time infraction events to the proctor room.
  - **F46 (Multi-Invigilator Proctor Assignment)**: Multiple invigilators can join a single live exam room simultaneously.
  - **F47 (Live Screen-Share & Webcam Grid)**: Multi-camera grid allowing proctors to inspect active examinee video and screen feeds.
  - **F48 (Real-Time Infraction Alerting & Live Penalties)**: Proctor dashboard flashes visual infraction alerts with buttons to deduct marks or suspend students in real time.

- **Core Files**:
  - Model: [`backend/src/models/Exam.js`](../backend/src/models/Exam.js)
  - Service & Controller: [`backend/src/services/examService.js`](../backend/src/services/examService.js), [`backend/src/controllers/examController.js`](../backend/src/controllers/examController.js)
  - Socket Engine: [`backend/src/sockets/socket.js`](../backend/src/sockets/socket.js)
  - Frontend: [`frontend/src/pages/ExamPage.jsx`](../frontend/src/pages/ExamPage.jsx), [`frontend/src/pages/LiveExamRoomPage.jsx`](../frontend/src/pages/LiveExamRoomPage.jsx)
  - Test Suite: [`backend/tests/examService.test.js`](../backend/tests/examService.test.js)

---

### Module 5: Token Economy & Privilege Shop
- **Key Concepts**: Double-entry ledger accounting, HMAC-SHA256 cryptographic signatures, immutable audit logs, and privilege shop redemptions.
- **Features Included**:
  - **F35 (Cryptographic Token Transaction Ledger)**: Every skill token transfer or purchase generates an HMAC-SHA256 signature calculated from `{ fromUser, toUser, amount, timestamp, secret }`, ensuring zero unauthorized database balance tampering.
  - **F36 (Privilege Shop & Verified Badges)**: Users spend tokens on cosmetic profile borders, verified tutor badges, and priority explanation spotlighting.

- **Core Files**:
  - Model: [`backend/src/models/SkillPointTransaction.js`](../backend/src/models/SkillPointTransaction.js)
  - Service & Controller: [`backend/src/services/tokenService.js`](../backend/src/services/tokenService.js), [`backend/src/controllers/tokenController.js`](../backend/src/controllers/tokenController.js)
  - Frontend: [`frontend/src/pages/PrivilegeShopPage.jsx`](../frontend/src/pages/PrivilegeShopPage.jsx)
  - Test Suite: [`backend/tests/tokenService.test.js`](../backend/tests/tokenService.test.js)

---

### Module 6: Academic Social Feed & Media Ingestion
- **Key Concepts**: Multipart file ingestion, path-traversal sanitation, MIME inspection, topic filtering, and post resharing with commentary.
- **Features Included**:
  - **F37 (Post Creation & 100MB File Attachments)**: Authoring posts with topic hashtags and attachments (Images, PDFs, Videos) verified by Multer middleware with path traversal guards.
  - **F38 (Topic Onboarding & Filter Bar)**: Horizontal chip bar filtering the social feed by academic interest (`#React`, `#Algorithms`, `#Python`).
  - **F39 (Social Likes & Comment Drawers)**: Real-time like counts and collapsible comment drawers.
  - **F40 (Post Resharing with Commentary)**: Resharing peer posts to user timelines with custom thoughts while embedding original author references.

- **Core Files**:
  - Model: [`backend/src/models/Post.js`](../backend/src/models/Post.js)
  - Middleware: [`backend/src/middleware/upload.js`](../backend/src/middleware/upload.js)
  - Service & Controller: [`backend/src/services/postService.js`](../backend/src/services/postService.js), [`backend/src/controllers/postController.js`](../backend/src/controllers/postController.js)
  - Frontend: [`frontend/src/pages/SocialFeedPage.jsx`](../frontend/src/pages/SocialFeedPage.jsx), [`frontend/src/components/MediaUploader.jsx`](../frontend/src/components/MediaUploader.jsx), [`frontend/src/components/ShareModal.jsx`](../frontend/src/components/ShareModal.jsx)
  - Test Suite: [`backend/tests/postService.test.js`](../backend/tests/postService.test.js), [`backend/tests/timelineService.test.js`](../backend/tests/timelineService.test.js)

---

### Module 7: Educational Video Reels & Inline Range Streaming
- **Key Concepts**: HTTP 206 Partial Content range requests, zero-drift viewport tracking with `IntersectionObserver`, native inline HTML5 video playback, and community reel uploads.
- **Features Included**:
  - **F8-Reels (Inline Video Streaming & Range 206)**: Serves video chunks using HTTP 206 range headers (`bytes=start-end/total`), enabling instant seeking and inline playback without leaving the SPA.
  - **F9-Reels (Zero-Drift IntersectionObserver Tracking)**: Client observer (threshold 0.65) tracks which reel card occupies the viewport, automatically playing the active video and pausing background videos.
  - **F10-Reels (Educational Reel Video Uploads)**: Dedicated upload modal allowing creators to publish short educational clips (≤100MB, ≤120s) with topic categorization.

```text
[Client Requests Reel] ──> [HTTP Range Header: bytes=0-1048576]
                                      │
[Server Reads File Chunk] ──> [HTTP 206 Partial Content (Content-Range)]
                                      │
[Native HTML5 Video] <────────────────┘ (Plays Inline; Zero Viewport Drift)
```

- **Core Files**:
  - Service & Controller: [`backend/src/services/reelsService.js`](../backend/src/services/reelsService.js), [`backend/src/controllers/postController.js`](../backend/src/controllers/postController.js)
  - Frontend: [`frontend/src/pages/ReelsPage.jsx`](../frontend/src/pages/ReelsPage.jsx), [`frontend/src/components/ReelMedia.jsx`](../frontend/src/components/ReelMedia.jsx)
  - Test Suites: [`backend/tests/reelsService.test.js`](../backend/tests/reelsService.test.js), [`backend/tests/reelsDiagnosis.test.js`](../backend/tests/reelsDiagnosis.test.js), [`backend/tests/reelsPhase9.test.js`](../backend/tests/reelsPhase9.test.js)

---

### Module 8: Learning Network & Connection Handshake
- **Key Concepts**: Bilateral network graphs, compound unique indexing `{ requester: 1, recipient: 1 }`, mutual ping-pong auto-accept, connection-filtered feeds, and HTTP 403 DM gating.
- **Features Included**:
  - **F41 (LinkedIn-Style Multi-State Connection Flow)**: State transitions (`none` → `pending_out` → `pending_in` → `accepted` → `declined`). If Alice sends a request to Bob while Bob has a pending request to Alice, the system automatically transitions both to `accepted`.
  - **F42 (Direct Messaging & HTTP 403 Privacy Gating)**: Direct chat threads are restricted to accepted connections or active tutoring participants; unauthorized DM requests are rejected with HTTP 403 `not_connected`.
  - **F43 & F44 (Group Chats & Real-Time Socket Messaging)**: Group study circle threads with real-time Socket.io relays and typing indicators.
  - **F45 (In-Chat Tutoring Dispatch)**: Quick CTA to initiate tutoring directly from a conversation.

- **Core Files**:
  - Models: [`backend/src/models/Connection.js`](../backend/src/models/Connection.js), [`backend/src/models/Conversation.js`](../backend/src/models/Conversation.js), [`backend/src/models/Message.js`](../backend/src/models/Message.js)
  - Services: [`backend/src/services/connectionService.js`](../backend/src/services/connectionService.js), [`backend/src/services/messageService.js`](../backend/src/services/messageService.js)
  - Sockets: [`backend/src/sockets/socket.js`](../backend/src/sockets/socket.js)
  - Frontend: [`frontend/src/pages/NetworkPage.jsx`](../frontend/src/pages/NetworkPage.jsx), [`frontend/src/pages/MessagingPage.jsx`](../frontend/src/pages/MessagingPage.jsx), [`frontend/src/components/ConnectButton.jsx`](../frontend/src/components/ConnectButton.jsx)
  - Test Suites: [`backend/tests/connectionService.test.js`](../backend/tests/connectionService.test.js), [`backend/tests/connectionsPhase6.test.js`](../backend/tests/connectionsPhase6.test.js), [`backend/tests/messageService.test.js`](../backend/tests/messageService.test.js)

---

### Module 9: Analytics, GDPR Compliance & Content Moderation
- **Key Concepts**: Student study tracking, tutor revenue charts, GDPR Article 20 data portability, and administrative moderation queues.
- **Features Included**:
  - **F25 & F26 (Learner & Tutor Analytics)**: Study duration charts, quiz accuracy metrics, peer review history, and revenue progression.
  - **F27 (GDPR Data Portability Package)**: 1-Click download generating a structured JSON archive containing all user profile attributes, authored posts, messages, ratings, and exam logs.
  - **F28 (Admin Moderation Queue & Audit Log)**: Admin interface displaying reported posts and explanations with instant resolution and takedown tools.

- **Core Files**:
  - Model: [`backend/src/models/Report.js`](../backend/src/models/Report.js)
  - Services: [`backend/src/services/analyticsService.js`](../backend/src/services/analyticsService.js), [`backend/src/services/adminService.js`](../backend/src/services/adminService.js)
  - Frontend: [`frontend/src/pages/AnalyticsDashboardPage.jsx`](../frontend/src/pages/AnalyticsDashboardPage.jsx), [`frontend/src/pages/AdminModerationPage.jsx`](../frontend/src/pages/AdminModerationPage.jsx)
  - Test Suites: [`backend/tests/analyticsService.test.js`](../backend/tests/analyticsService.test.js), [`backend/tests/adminService.test.js`](../backend/tests/adminService.test.js)

---

### Module 10: Cross-Cutting UX, Theming & Accessibility
- **Key Concepts**: Pure CSS design tokens, pre-hydration head scripts preventing Flash of Unstyled Content (FOUC), WCAG 2.1 AA contrast standards, global Command Palette (`Ctrl+K`), and containerized CI/CD.
- **Features Included**:
  - **F29 (Universal Dark/Light Theme Switcher)**: Comprehensive CSS token system with instant switching without page reload. Pre-hydration head script in `index.html` loads stored themes before DOM rendering.
  - **F30 (Global Command Palette - `Ctrl+K`)**: Modal search index for instant navigation to any platform feature, page, or user.
  - **F31 (Responsive Mobile Navigation)**: Touch-optimized bottom navigation bar for handheld viewports (320px–480px).
  - **F32 (DevOps, Docker & GitHub Actions CI)**: Multi-stage container builds, health probes, and automated GitHub Actions CI testing matrix.

- **Core Files**:
  - Styles: [`frontend/src/index.css`](../frontend/src/index.css)
  - Context & Shell: [`frontend/src/context/ThemeContext.jsx`](../frontend/src/context/ThemeContext.jsx), [`frontend/index.html`](../frontend/index.html), [`frontend/src/components/CommandPalette.jsx`](../frontend/src/components/CommandPalette.jsx), [`frontend/src/components/MobileBottomNav.jsx`](../frontend/src/components/MobileBottomNav.jsx)
  - DevOps: [`docker-compose.yml`](../docker-compose.yml), [`Dockerfile`](../Dockerfile), [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)

---

## 5. Life of a Request: End-to-End System Workflows

---

### 🔄 Journey 1: User Registration, Connection Handshake & DM Gating
```text
1. User Alice registers at /register ➔ Backend validates email uniqueness ➔ Hashes password with bcrypt (10 rounds) ➔ Stores User with avatar=null.
2. Alice navigates to /network ➔ Locates Bob ➔ Clicks "+ Connect" ➔ POST /api/connections/request creates Connection record with status "pending".
3. Bob logs in ➔ Sees Alice under "Pending Requests" on /network ➔ Clicks "✓ Accept" ➔ PUT /api/connections/respond updates status to "accepted".
4. Alice opens /feed ➔ Query filters posts authored by Alice + Accepted Connections ➔ Bob's posts render in Alice's feed; Stranger Charlie's posts are excluded.
5. Alice opens /messages ➔ POST /api/conversations checks Connection status ➔ Status is "accepted" ➔ Chat room opens. If Alice attempts to message Stranger Charlie, messageService throws HTTP 403 "not_connected".
```

---

### 🔄 Journey 2: Tutoring Session Booking, Token Escrow & WebRTC Room
```text
1. Student Alice browses /tutoring ➔ Finds Tutor Bob (Rate: 50 Tokens/hr).
2. Alice submits booking request ➔ POST /api/tutoring/sessions locks 50 Skill Tokens in escrow inside TutoringSession record.
3. Bob accepts session ➔ Scheduled time arrives ➔ Both navigate to the session room.
4. Client establishes Socket.io signaling handshake ➔ Exchanges WebRTC SDP offer/answer & ICE candidates ➔ Direct P2P Video/Audio stream established.
5. In-session collaborative workspace synchronizes code edits in real time.
6. Session ends ➔ Both submit post-session feedback ➔ Escrow tokens are atomically transferred to Bob's tokenBalance with an HMAC-SHA256 signed transaction ledger record.
```

---

### 🔄 Journey 3: Live Proctored Exam & Tab Blur Infraction Telemetry
```text
1. Instructor creates timed exam at /exams with 45-minute countdown.
2. Examinee launches exam room at /exam/:id ➔ Server validates startTime and active session.
3. Examinee starts test ➔ Browser Page Visibility API monitors window focus.
4. Examinee switches tabs to search answers ➔ document.addEventListener('visibilitychange') fires.
5. Client emits Socket.io event: exam:infraction { examId, examineeId, type: 'tab_blur' }.
6. Proctor Live Dashboard instantly receives alert ping ➔ Displays infraction count banner.
7. Proctor clicks "Deduct 5 Marks" ➔ PUT /api/exams/:id/penalize adjusts examinee score in real time.
```

---

## 6. Key Engineering Challenges & Forensic Bug Remediation

| Issue Encountered | Root Cause | Engineering Solution Implemented | Verified Test Suite |
|---|---|---|---|
| **Reels Video Redirect Bug** | Clicking play redirected users to raw `.mp4` URLs outside the SPA. | Replaced external redirects with native HTML5 `<video>` player and HTTP 206 Partial Content range requests. | [`reelsDiagnosis.test.js`](../backend/tests/reelsDiagnosis.test.js) |
| **Reels Scroll Drift** | Card viewport math desynchronized past card #2. | Implemented `IntersectionObserver` (threshold 0.65) to accurately track the visible reel and auto-play/pause without drift. | [`reelsPhase9.test.js`](../backend/tests/reelsPhase9.test.js) |
| **Light Mode Form Input Inversion** | Inputs used hardcoded `#0b1120` backgrounds, rendering text unreadable in light mode. | Introduced `--bg-input`, `--bg-subtle` theme tokens in `index.css` and linked all form elements to dynamic CSS variables. | Playwright Screenshots & E2E Suite |
| **Theme FOUC (Flash of Unstyled Content)** | React context theme hydration occurred after DOM paint, causing dark/light screen flashes. | Embedded inline pre-hydration script in `index.html` `head` to read `localStorage` and set `dataset.theme` before initial paint. | [`qa/e2e-suite.cjs`](../qa/e2e-suite.cjs) (Asserts F10) |
| **Dead "+ Connect" Button** | Missing standalone component state and un-indexed connection routes. | Created multi-state `ConnectButton` (`none`, `pending_out`, `pending_in`, `accepted`) and compound index `{ requester: 1, recipient: 1 }`. | [`connectionService.test.js`](../backend/tests/connectionService.test.js) |
| **DM Privacy Gating Bypass** | Message creation lacked relationship verification, allowing unsolicited DMs. | Enforced HTTP 403 `not_connected` gating in `messageService.js` unless users share an accepted connection or tutoring session. | [`messageService.test.js`](../backend/tests/messageService.test.js) |

---

## 7. Viva, Evaluation & Academic Defense FAQ

### Q1: Why was MongoDB chosen over a Relational Database (e.g., PostgreSQL)?
> **Answer**: NexusEdu requires polymorphic and hierarchical academic data: explanations feature variable revision histories (`versionHistory[]`), interactive steps (`interactiveSteps[]`), dynamic multi-criteria rubric breakdowns, and varied question formats in exams. MongoDB's BSON document model allows flexible schema nesting with compound indexing (`{ requester: 1, recipient: 1 }`), while Mongoose ODM ensures strict runtime validation.

### Q2: How does the system prevent token forgery in the Privilege Shop?
> **Answer**: All skill token transfers and shop purchases pass through [`tokenService.js`](../backend/src/services/tokenService.js), which calculates a cryptographic HMAC-SHA256 signature using a server-side secret key over the transaction payload (`fromUser`, `toUser`, `amount`, `timestamp`). Any direct tampering with MongoDB balances fails signature validation.

### Q3: How is video streaming optimized for low-bandwidth student connections?
> **Answer**: Video reels utilize **HTTP 206 Partial Content range requests** in [`reelsService.js`](../backend/src/services/reelsService.js). Instead of downloading entire 100MB video files upfront, the browser requests specific byte chunks (e.g., `bytes=0-1048576`). Paired with client-side `IntersectionObserver` threshold tracking, off-screen videos are automatically paused to conserve network bandwidth and memory.

### Q4: How is proctoring privacy maintained during virtual exams?
> **Answer**: NexusEdu employs passive behavioral telemetry (Page Visibility API, window blur, and loss of focus) rather than intrusive local software installation. Infraction telemetry is streamed in real time via secure Socket.io rooms directly to assigned invigilators without persistent third-party recording.

---

## 🎯 Verification & Master Links

- 📄 **[Master Software Requirement Specification (SRS)](./SRS_DOCUMENT.md)**
- 📐 **[Full System Class Diagram](./CLASS_DIAGRAM.md)**
- 📋 **[Master Feature & Testing Guide](./FEATURE_GUIDE.md)**
- 🧪 **[Master 48-Feature QA Checklist](../qa/MASTER_CHECKLIST.md)**
- 🏆 **[Final SRE Audit Report](../qa/FINAL_AUDIT_REPORT.md)**
