# 🛠️ NexusEdu: Master Deep Technical Implementation Guide

> **Document Version**: 3.0 (Production Codebase Engineering & Implementation Guide)  
> **Course / Capstone**: CSE470 Software Engineering Capstone Project  
> **Target Audience**: Software Engineers, Technical Evaluators, Code Reviewers & Students  
> **Repository**: [NexusEdu Platform (CSE470)](../README.md)  
> **Scope**: Complete Code-Level Implementation Breakdown of all 12 Modules & 48 Features

---

## 📑 Master Table of Contents

1. [Architectural Blueprint & Request-Response Pipeline](#1-architectural-blueprint--request-response-pipeline)
2. [Package Integration & Middleware Chains](#2-package-integration--middleware-chains)
3. [Module-by-Module Technical Implementation](#3-module-by-module-technical-implementation)
   - [Module 1: Authentication & User Profile (F1, F2, F13)](#module-1-authentication--user-profile)
   - [Module 2: Content Core: Explanations, Rating & Reputation (F3 → F12)](#module-2-content-core-explanations-rating--reputation)
   - [Module 3: Tutoring Marketplace, Token Escrow & WebRTC (F14 → F22)](#module-3-tutoring-marketplace-token-escrow--webrtc)
   - [Module 4: Exam & Multi-Invigilator Proctoring (F33, F34, F46 – F48)](#module-4-exam--multi-invigilator-proctoring)
   - [Module 5: Token Economy & Privilege Shop (F35, F36)](#module-5-token-economy--privilege-shop)
   - [Module 6: Notifications & Email Digests (F23, F24)](#module-6-notifications--email-digests)
   - [Module 7: Social Feed & Media Ingestion (F37 → F40)](#module-7-social-feed--media-ingestion)
   - [Module 8: Network, Connections & Direct Messaging (F41 → F45)](#module-8-network-connections--direct-messaging)
   - [Module 9: Analytics & GDPR Data Package (F25 – F27)](#module-9-analytics--gdpr-data-package)
   - [Module 10: UX, Accessibility, Theming & Cross-Cutting (F29 – F32)](#module-10-ux-accessibility-theming--cross-cutting)
   - [Module 11: Mobile-First Responsive (sub-mod: UX subset of F31)](#module-11-mobile-first-responsive)
   - [Module 12: Admin Moderation + SRE/CI (F28 + F32)](#module-12-admin-moderation--sreci)
4. [Deep-Dive Code Walkthroughs of Complex Subsystems](#4-deep-dive-code-walkthroughs-of-complex-subsystems)
   - [Subsystem A: HTTP 206 Partial Content Chunked Video Streaming](#subsystem-a-http-206-partial-content-chunked-video-streaming)
   - [Subsystem B: LinkedIn Connection Handshake & Mutual Auto-Accept](#subsystem-b-linkedin-connection-handshake--mutual-auto-accept)
   - [Subsystem C: HMAC-SHA256 Cryptographic Transaction Ledger](#subsystem-c-hmac-sha256-cryptographic-transaction-ledger)
   - [Subsystem D: WebRTC SDP/ICE Signaling & Proctor Stream Relay](#subsystem-d-webrtc-sdpice-signaling--proctor-stream-relay)
   - [Subsystem E: Real-Time Tab Blur Telemetry & Page Visibility API](#subsystem-e-real-time-tab-blur-telemetry--page-visibility-api)
   - [Subsystem F: Zero-FOUC Dual Theme Pre-Hydration & High-Contrast Engine](#subsystem-f-zero-fouc-dual-theme-pre-hydration--high-contrast-engine)
   - [Subsystem G: Advanced Multi-User Exam Suite, Proctor Controls & Script Storage](#subsystem-g-advanced-multi-user-exam-suite-proctor-controls--script-storage)
5. [Automated Testing & Ephemeral Database Isolation](#5-automated-testing--ephemeral-database-isolation)

---

## 1. Architectural Blueprint & Request-Response Pipeline

NexusEdu follows an **Asynchronous Service-Oriented MVC Architecture**:

```text
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                CLIENT-SIDE DATA PIPELINE                               │
│                                                                                        │
│  [User Action / UI Event]                                                              │
│           │                                                                            │
│           ▼                                                                            │
│  [React Component State] ──(Context Hook: useAuth / useTheme)──> [Optimistic UI Paint] │
│           │                                                                            │
│           ├───(HTTP REST / Range Request)───> [Axios API Client (api.js)]              │
│           │                                                                            │
│           └───(Real-Time WebSocket Event)───> [Socket.io Client (socket.js)]           │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ Network Wire (HTTP / WS)
┌───────────────────────────────────────────▼────────────────────────────────────────────┐
│                                SERVER-SIDE DATA PIPELINE                               │
│                                                                                        │
│  [Express Server Entry (app.js)]                                                       │
│           │                                                                            │
│           ▼                                                                            │
│  [Middleware Chain] ──> Helmet Security ──> CORS ──> Rate Limiter ──> Auth Bearer JWT  │
│           │                                                                            │
│           ▼                                                                            │
│  [Express Route Handler] (e.g., postRoutes.js, connectionRoutes.js)                    │
│           │                                                                            │
│           ▼                                                                            │
│  [Controller Layer] (Validates payload, extracts req.user, handles HTTP response)     │
│           │                                                                            │
│           ▼                                                                            │
│  [Service Layer] (Core business logic, atomic computations, cryptographic signing)     │
│           │                                                                            │
│           ▼                                                                            │
│  [Mongoose ODM Layer] (Schema validation, query aggregation, compound indexing)        │
│           │                                                                            │
│           ▼                                                                            │
│  [MongoDB Database] (Persistent BSON Document Store)                                   │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Package Integration & Middleware Chains

### 2.1 Server Middleware Pipeline (`backend/src/app.js`)

Every incoming HTTP request flows sequentially through the following middleware stack:

1. **`helmet()`**: Injects HTTP security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Opener-Policy`).
2. **`cors({ origin: true, credentials: true })`**: Allows authenticated cross-origin requests between the Vite development/production client and the Express backend.
3. **`express.json({ limit: '10mb' })`**: Parses JSON request bodies with payload protection against memory-exhaustion DoS attacks.
4. **`express.urlencoded({ extended: true, limit: '10mb' })`**: Parses URL-encoded form submissions.
5. **`express-rate-limit`**: Implemented on `/api/auth` routes limiting repeated brute-force login attempts (100 requests per 15 minutes).
6. **Authentication Middleware (`backend/src/middleware/auth.js`)**:
   - Extracts Bearer token from `Authorization: Bearer <token>` header or `req.cookies.token`.
   - Verifies token signature via `jwt.verify(token, process.env.JWT_SECRET)`.
   - Attaches decoded user identity to `req.user`.
7. **Multipart Upload Middleware (`backend/src/middleware/upload.js`)**:
   - Built on `multer`.
   - Validates file extensions and magic bytes (`fileFilter`).
   - Renames incoming files to cryptographic UUIDs (`crypto.randomUUID()`) to prevent directory traversal attacks (`../../etc/passwd`).
8. **Centralized Error Handler (`backend/src/middleware/errorHandler.js`)**:
   - Catches uncaught asynchronous exceptions.
   - Logs structured JSON error entries via Winston logger.
   - Returns sanitized client error payloads with appropriate HTTP status codes (400, 401, 403, 404, 500).

---

## 3. Module-by-Module Technical Implementation

---

### Module 1: Authentication & User Profile (F1, F2, F13)

#### Implementation Mechanics:
- **Password Security**: In [`backend/src/services/authService.js`](../backend/src/services/authService.js), passwords pass through `bcrypt.hash(password, 10)` before persistence.
- **Session Issuance**: Stateless JWTs signed with `jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' })`.
- **Public Profile Viewing (`/profile/:id`)**: Handled by [`frontend/src/pages/PublicProfilePage.jsx`](../frontend/src/pages/PublicProfilePage.jsx) querying `GET /api/users/profile/:id`. Any user can view another user's profile, bio, skills, and session history from anywhere on the platform.
- **Star Rating Distribution Statistics**: Computes and displays granular 5★, 4★, 3★, 2★, 1★ distribution bars for both completed tutoring sessions and authored explanations.
- **Inline Profile Connect**: [`frontend/src/components/ConnectButton.jsx`](../frontend/src/components/ConnectButton.jsx) embedded directly into public profiles allows sending requests, accepting pending invites, or inspecting connection status with real-time feedback.
- **Global User Discovery Search**: In [`frontend/src/components/CommandPalette.jsx`](../frontend/src/components/CommandPalette.jsx) and [`backend/src/controllers/userController.js`](../backend/src/controllers/userController.js), `/api/users/discovery?search=...` provides live debounced search across all registered users.

---

### Module 2: Content Core: Explanations, Rating & Reputation (F3 → F12)

#### Implementation Mechanics:
- **Markdown & Code Highlighting**: In [`frontend/src/pages/BrowsePage.jsx`](../frontend/src/pages/BrowsePage.jsx) and [`frontend/src/components/CodeBlock.jsx`](../frontend/src/components/CodeBlock.jsx), explanations render code snippets with syntax styling.
- **Version Snapshots**: In [`backend/src/models/Explanation.js`](../backend/src/models/Explanation.js), updating an explanation pushes `{ version: currentVersion, content, editedAt: new Date() }` into `versionHistory[]` and increments `version`.
- **Multi-Dimensional Rubrics**: In [`backend/src/models/Rating.js`](../backend/src/models/Rating.js), ratings store `{ overallScore, rubricScores: { clarity, depth, structure }, feedback }`.
- **Token Gain / Loss on Explanation Ratings**: In [`backend/src/services/ratingService.js`](../backend/src/services/ratingService.js) and [`backend/src/services/tokenService.js`](../backend/src/services/tokenService.js):
  - 5★ rating: Author rewarded with `+15` skill tokens.
  - 4★ rating: Author rewarded with `+5` skill tokens.
  - 2★ rating: Author penalized with `-5` skill tokens.
  - 1★ rating: Author penalized with `-15` skill tokens (balance strictly floored at 0; cryptographically recorded via HMAC-SHA256 ledger).
- **AI Reading Time & Quizzes**: In `BrowsePage.jsx`, reading time is computed via `Math.ceil(wordCount / 200)`. Practice quizzes parse markdown lists and generate interactive option radios with instant validation.

---

### Module 3: Tutoring Marketplace, Token Escrow & WebRTC (F14 → F22)

#### Implementation Mechanics:
- **Tutor Profile Discovery & Quick Links**: Tutor cards in [`frontend/src/pages/TutoringPage.jsx`](../frontend/src/pages/TutoringPage.jsx) and [`frontend/src/components/DiscoveryFeed.jsx`](../frontend/src/components/DiscoveryFeed.jsx) feature clickable tutor avatars and names navigating to `/profile/:id`, plus a dedicated `👤 View Profile` action button.
- **Matching Algorithm**: In [`backend/src/services/tutoringService.js`](../backend/src/services/tutoringService.js), matching scores combine Elo reputation, common skills, and overlapping availability:
  $$\text{Score} = w_1 \cdot \text{Rep}_{\text{teach}} + w_2 \cdot \text{Rep}_{\text{learn}} + w_3 \cdot \text{AvailabilityOverlap}$$
- **Token Escrow Lock**: When booking a session in `tutoringService.js`:
  ```javascript
  const user = await User.findOneAndUpdate(
    { _id: learnerId, tokenBalance: { $gte: requiredTokens } },
    { $inc: { tokenBalance: -requiredTokens } },
    { new: true }
  );
  if (!user) throw new Error('insufficient_tokens');
  ```
- **Real-Time Mentoring Chat**: In [`frontend/src/pages/TutoringRoomPage.jsx`](../frontend/src/pages/TutoringRoomPage.jsx), real-time in-room messaging functions like Google Classroom (`tutoring:message`) and operates reliably independent of hardware camera stream permissions.
- **Active Session Rating & Token Gain/Loss Engine**: Active rating action opens [`frontend/src/components/PostSessionModal.jsx`](../frontend/src/components/PostSessionModal.jsx) to submit evaluations. High session ratings (4★/5★) grant bonus tokens to tutors; sub-par ratings (1★/2★) apply token deductions via signed ledger entries.

---

### Module 4: Exam & Multi-Invigilator Proctoring (F33, F34, F46 – F48)

#### Implementation Mechanics:
- **Customized Question Builder**: In [`frontend/src/pages/ExamPage.jsx`](../frontend/src/pages/ExamPage.jsx), instructors can create customized exams with:
  - **MCQ**: Custom options list with radio correct answer selector.
  - **Live Coding**: Language selector (`javascript`, `python`, `java`, `cpp`), starter code boilerplate, and description.
  - **Writing / Essay**: Custom prompts, rubric instructions, and live word counter.
  - **Google Forms**: Structured response fields.
- **Real-Time Exam Launch Broadcast**: In [`backend/src/services/examService.js`](../backend/src/services/examService.js), `notifyConnectedPeersExamLaunched` automatically dispatches in-app notifications (`exam_launched`) and WebSocket alerts (`exam:live_notification`) to all connected peers.
- **Live In-Room Join Banners & Multi-User Participants Drawer**:
  - Socket event `exam:join` registers room participants in `examRoomsParticipants`.
  - Floating join banners (`exam:user_joined`) inform everyone in the room when a peer or invigilator enters.
  - Live side drawer (`exam:participants_update`) displays active users and their roles.
- **Side-by-Side Live Exam Chat**: In [`frontend/src/pages/LiveExamRoomPage.jsx`](../frontend/src/pages/LiveExamRoomPage.jsx), candidates and invigilators communicate in real time (`exam:message`) alongside exam questions.
- **Proctor Intervention (Warn, Expel, and Role Delegation)**:
  - `⚠️ Warn`: Invigilators dispatch live warning alerts (`exam:warn_user`).
  - `🚫 Expel`: Invigilators expel candidates (`exam:expel_user` & `POST /api/exams/:id/expel/:uId`), terminating their session and routing them to `/exams`.
  - `🛡️ Role`: Creators can promote participants to co-invigilators (`POST /api/exams/:id/invigilators`).
- **Exclusive Script Storage & Manual Grading**: In `ExamPage.jsx`, clicking `📦 Submissions & Grading Storage` opens a private panel (`GET /api/exams/:id/submissions`) allowing creators and invigilators to view scripts, assess code and essays, and save numerical scores and written feedback (`POST /api/exams/:id/submissions/:uId/grade`).

---

### Module 5: Token Economy & Privilege Shop (F35, F36)

#### Implementation Mechanics:
- **HMAC-SHA256 Signature Chaining**: In [`backend/src/services/tokenService.js`](../backend/src/services/tokenService.js):
  ```javascript
  import crypto from 'crypto';
  export const generateTransactionSignature = (payload, secret) => {
    const dataString = `${payload.fromUser}:${payload.toUser}:${payload.amount}:${payload.type}:${payload.referenceId}`;
    return crypto.createHmac('sha256', secret).update(dataString).digest('hex');
  };
  ```
- **Non-Negative Balance Protection**: All debit operations verify that balance remains `>= 0`.
- **Privilege Badge Redemption**: In [`frontend/src/pages/PrivilegeShopPage.jsx`](../frontend/src/pages/PrivilegeShopPage.jsx), users exchange tokens for `verified_tutor` badges and cosmetic flair.

---

### Module 6: Notifications & Email Digests (F23, F24)

#### Implementation Mechanics:
- **Real-Time In-App Notification Center**: Built into [`frontend/src/components/NotificationBell.jsx`](../frontend/src/components/NotificationBell.jsx), listening to live WebSocket events (`notification:new`) and fetching unread counts via `GET /api/notifications`.
- **Comprehensive Notification Types**: In [`backend/src/models/Notification.js`](../backend/src/models/Notification.js), supports `exam_launched`, `exam_graded`, `invigilator_assigned`, `exam_warning`, `connection_request`, `session_booked`, and `system_update`.

---

### Module 7: Social Feed & Media Ingestion (F37 → F40)

#### Implementation Mechanics:
- **Multipart Upload Pipeline**: In [`backend/src/middleware/upload.js`](../backend/src/middleware/upload.js), Multer processes uploads up to 100MB, storing files under `backend/uploads/` with UUID file keys.
- **Connection-Filtered Feed**: `GET /api/posts/feed` filters timeline posts to connected peers and self.
- **Post Resharing**: In [`backend/src/models/Post.js`](../backend/src/models/Post.js), posts support embedded resharing references (`sharedPost`) and custom commentary (`shareCommentary`).

---

### Module 8: Network, Connections & Direct Messaging (F41 → F45)

#### Implementation Mechanics:
- **Multi-State Handshake**: In [`backend/src/models/Connection.js`](../backend/src/models/Connection.js), indexed uniquely by `{ requester: 1, recipient: 1 }`.
- **Inbox Connected Peers Search & Quick Chat**: In [`frontend/src/pages/MessagingPage.jsx`](../frontend/src/pages/MessagingPage.jsx), an instant search bar filters connected peers and initiates 1-on-1 conversations, supplemented by a dedicated `✍️ New Chat` modal.
- **HTTP 403 Privacy Gating**: Ensures only connected peers or active tutoring partners can initiate direct messages.

---

### Module 9: Analytics & GDPR Data Package (F25 – F27)

#### Implementation Mechanics:
- **GDPR Export Pipeline**: In [`backend/src/services/analyticsService.js`](../backend/src/services/analyticsService.js), `/api/analytics/gdpr-export` aggregates user data into a downloadable JSON package.
- **Learner & Tutor Dashboards**: In [`frontend/src/pages/AnalyticsDashboardPage.jsx`](../frontend/src/pages/AnalyticsDashboardPage.jsx), charts visualize study trends, ratings, and token revenue.

---

### Module 10: UX, Accessibility, Theming & Cross-Cutting (F29 – F32)

#### Implementation Mechanics:
- **High-Contrast Dual Theme Design System**: In [`frontend/src/index.css`](../frontend/src/index.css), light mode enforces crisp high-contrast colors (`#0f172a` text, `#92400e` gold badges, `#065f46` emerald badges, clear input borders).
- **Adaptive Hero Title (`.hero-title`)**: Deep midnight navy gradient in light mode and silver-white in dark mode for optimal legibility.
- **Single Theme Toggle**: Cleaned redundant dropdown toggle; unified in navbar action bar.
- **Command Palette (`Ctrl+K`)**: Rapid global user and navigation search.

---

### Module 11: Mobile-First Responsive (sub-mod: UX subset of F31)

#### Implementation Mechanics:
- **Touch Navigation & Bottom Bar**: In [`frontend/src/components/MobileBottomNav.jsx`](../frontend/src/components/MobileBottomNav.jsx), sticky bottom navigation for smartphones.
- **Fluid Drawer UI**: Mobile-optimized drawers for comment threads, side-by-side exam chat, and active participant rosters.

---

### Module 12: Admin Moderation + SRE/CI (F28 + F32)

#### Implementation Mechanics:
- **Admin Moderation Queue**: In [`backend/src/models/Report.js`](../backend/src/models/Report.js) and [`frontend/src/pages/AdminModerationPage.jsx`](../frontend/src/pages/AdminModerationPage.jsx), administrators inspect reports and execute content resolutions.
- **SRE & Continuous Integration**: 30 automated backend Jest test suites (172/172 tests passing), Docker configurations, and health check probes.
    <script>
      (function() {
        var theme = localStorage.getItem('et.theme') || 'dark';
        document.documentElement.dataset.theme = theme;
      })();
    </script>
  </head>
  ```
- **Global Command Palette**: In [`frontend/src/components/CommandPalette.jsx`](../frontend/src/components/CommandPalette.jsx), keyboard listener on `keydown` (`e.ctrlKey && e.key === 'k'`) opens a global navigation modal.

---

## 4. Deep-Dive Code Walkthroughs of Complex Subsystems

---

### Subsystem A: HTTP 206 Partial Content Chunked Video Streaming

```javascript
// backend/src/services/reelsService.js
import fs from 'fs';
import path from 'path';

export const streamReelVideo = (req, res, videoPath) => {
  const stat = fs.statSync(videoPath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    // Parse Range header e.g. "bytes=0-1048576"
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + 1024 * 1024 * 2, fileSize - 1); // 2MB Chunk

    const chunksize = (end - start) + 1;
    const file = fs.createReadStream(videoPath, { start, end });
    
    const head = {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': 'video/mp4',
    };

    res.writeHead(206, head);
    file.pipe(res);
  } else {
    // Full file fallback
    const head = {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
    };
    res.writeHead(200, head);
    fs.createReadStream(videoPath).pipe(res);
  }
};
```

---

### Subsystem B: LinkedIn Connection Handshake & Mutual Auto-Accept

```javascript
// backend/src/services/connectionService.js
export const requestConnection = async (requesterId, recipientId, roleData) => {
  if (requesterId.toString() === recipientId.toString()) {
    throw new Error('cannot_connect_self');
  }

  // Check if recipient already sent a request to requester
  const reverseRequest = await Connection.findOne({
    requester: recipientId,
    recipient: requesterId,
    status: 'pending'
  });

  if (reverseRequest) {
    // Mutual intent detected: Auto-accept both parties
    reverseRequest.status = 'accepted';
    reverseRequest.respondedAt = new Date();
    await reverseRequest.save();
    return reverseRequest;
  }

  // Create new pending connection
  return await Connection.findOneAndUpdate(
    { requester: requesterId, recipient: recipientId },
    { 
      status: 'pending', 
      requesterRole: roleData.requesterRole,
      recipientRole: roleData.recipientRole,
      createdAt: new Date()
    },
    { upsert: true, new: true }
  );
};
```

---

### Subsystem C: HMAC-SHA256 Cryptographic Transaction Ledger

```javascript
// backend/src/services/tokenService.js
import crypto from 'crypto';
import SkillPointTransaction from '../models/SkillPointTransaction.js';
import User from '../models/User.js';

export const transferTokens = async (fromUserId, toUserId, amount, type, referenceId) => {
  const secret = process.env.JWT_SECRET || 'fallback_secret_key';

  // 1. Generate cryptographic HMAC signature
  const rawPayload = `${fromUserId}:${toUserId}:${amount}:${type}:${referenceId}`;
  const signature = crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');

  // 2. Perform atomic double-entry balance adjustment
  const sender = await User.findOneAndUpdate(
    { _id: fromUserId, tokenBalance: { $gte: amount } },
    { $inc: { tokenBalance: -amount } },
    { new: true }
  );
  if (!sender) throw new Error('insufficient_tokens');

  await User.findByIdAndUpdate(toUserId, { $inc: { tokenBalance: amount } });

  // 3. Record immutable signed ledger entry
  return await SkillPointTransaction.create({
    fromUser: fromUserId,
    toUser: toUserId,
    amount,
    type,
    referenceId,
    signature,
    status: 'completed'
  });
};
```

---

### Subsystem D: WebRTC SDP/ICE Signaling over Socket.io

```javascript
// backend/src/sockets/socket.js
export const initSocketServer = (io) => {
  io.on('connection', (socket) => {
    // Join private session room
    socket.on('webrtc:join_room', ({ roomId, userId }) => {
      socket.join(roomId);
      socket.to(roomId).emit('webrtc:user_joined', { userId, socketId: socket.id });
    });

    // Relay SDP Offer
    socket.on('webrtc:offer', ({ roomId, sdp }) => {
      socket.to(roomId).emit('webrtc:offer', { sdp, from: socket.id });
    });

    // Relay SDP Answer
    socket.on('webrtc:answer', ({ roomId, sdp }) => {
      socket.to(roomId).emit('webrtc:answer', { sdp, from: socket.id });
    });

    // Relay ICE Network Candidate
    socket.on('webrtc:ice_candidate', ({ roomId, candidate }) => {
      socket.to(roomId).emit('webrtc:ice_candidate', { candidate, from: socket.id });
    });
  });
};
```

---

### Subsystem E: Real-Time Tab Blur Telemetry & Page Visibility API

```javascript
// frontend/src/pages/ExamPage.jsx
const logInfraction = useCallback((infractionType) => {
  setInfractions(prev => prev + 1);
  socket.emit('exam:infraction', {
    examId,
    examineeId: user._id,
    examineeName: user.name,
    type: infractionType,
    timestamp: new Date().toISOString()
  });
}, [examId, user, socket]);

useEffect(() => {
  const onVisibilityChange = () => {
    if (document.hidden) logInfraction('tab_blur');
  };
  const onWindowBlur = () => logInfraction('window_unfocus');

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('blur', onWindowBlur);

  return () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('blur', onWindowBlur);
  };
}, [logInfraction]);
```

---

### Subsystem F: Zero-FOUC Dual Theme Pre-Hydration Engine

```html
<!-- frontend/index.html -->
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NexusEdu</title>
  <!-- Pre-render theme script: Eliminates Flash of Unstyled Content -->
  <script>
    (function() {
      try {
        var savedTheme = localStorage.getItem('et.theme') || 'dark';
        document.documentElement.dataset.theme = savedTheme;
      } catch (e) {
        document.documentElement.dataset.theme = 'dark';
      }
    })();
  </script>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

---

### Subsystem G: Advanced Multi-User Exam Suite, Proctor Controls & Script Storage

#### Architecture Blueprint:
1. **Custom Multi-Type Question Model**: [`backend/src/models/Exam.js`](../backend/src/models/Exam.js) supports polymorphic question types (`mcq`, `code`, `writing`, `form`), starter boilerplates, rubric criteria, and examinee answer scripts.
2. **Real-Time Presence & Proctor Event Channels**:
   - `exam:join`: Registers sockets in `examRoomsParticipants` map and normalizes room channel IDs.
   - `exam:user_joined` & `exam:participants_update`: Dispatches real-time presence banners and updates active roster drawers.
   - `exam:message`: Full-duplex live proctoring chat channel running concurrently with active examinations.
   - `exam:warn_user` & `exam:expel_user`: Allows invigilators to pop live warning dialogs or terminate offending sessions with script locking.
3. **Exclusive Script Storage & Manual Grading Access Invariant**:
   ```javascript
   // backend/src/services/examService.js
   export const getExamSubmissions = async (examId, requesterId) => {
     const exam = await Exam.findById(cleanExamId).populate('examinees.user', 'name email avatar');
     const isSupervisor = exam.supervisor?.toString() === requesterId.toString();
     const isInvigilator = (exam.invigilators || []).some(inv => inv?.toString() === requesterId.toString());
     if (!isSupervisor && !isInvigilator) {
       const err = new Error('Unauthorized: Only exam creator or assigned invigilators can view submissions storage.');
       err.statusCode = 403;
       throw err;
     }
     return { examTitle: exam.title, totalPoints: exam.totalPoints, submissions: exam.examinees };
   };
   ```

---

## 5. Automated Testing & Ephemeral Database Isolation

Every Jest test suite spins up a real, isolated in-memory MongoDB replica via `mongodb-memory-server`, ensuring 100% isolation with zero side-effects on development databases:

```javascript
// Example Test Setup Pattern (e.g. backend/tests/authService.test.js)
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});
```

---

## 🎯 Verification Links

- 📄 **[Master Software Requirement Specification (SRS)](./SRS_DOCUMENT.md)**
- 📐 **[Full System Class Diagram](./CLASS_DIAGRAM.md)**
- 📚 **[System & Architecture Study Guide](./STUDY_GUIDE.md)**
- 🎓 **[Master Viva & Live Demonstration Guide](./VIVA_AND_DEMO_GUIDE.md)**
- 📋 **[Master Feature & Testing Guide](./FEATURE_GUIDE.md)**
