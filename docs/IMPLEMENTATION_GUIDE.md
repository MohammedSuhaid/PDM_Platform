# 🛠️ NexusEdu: Master Deep Technical Implementation Guide

> **Document Version**: 2.0 (Production Codebase Engineering & Implementation Guide)  
> **Course / Capstone**: CSE470 Software Engineering Capstone Project  
> **Target Audience**: Software Engineers, Technical Evaluators, Code Reviewers & Students  
> **Repository**: [NexusEdu Platform (CSE470)](../README.md)  
> **Scope**: Complete Code-Level Implementation Breakdown of all 10 Modules & 48 Features

---

## 📑 Master Table of Contents

1. [Architectural Blueprint & Request-Response Pipeline](#1-architectural-blueprint--request-response-pipeline)
2. [Package Integration & Middleware Chains](#2-package-integration--middleware-chains)
3. [Module-by-Module Technical Implementation](#3-module-by-module-technical-implementation)
   - [Module 1: Identity, Auth & Avatar Pipeline (F1, F2, F13)](#module-1-identity-auth--avatar-pipeline)
   - [Module 2: Academic Explanations & AI Study Portal (F3 → F12)](#module-2-academic-explanations--ai-study-portal)
   - [Module 3: 1-on-1 Tutoring, Token Escrow & WebRTC (F14 → F22)](#module-3-1-on-1-tutoring-token-escrow--webrtc)
   - [Module 4: Virtual Exam Engine & Anti-Cheat Proctoring (F33, F34, F46, F47, F48)](#module-4-virtual-exam-engine--anti-cheat-proctoring)
   - [Module 5: Cryptographic Token Ledger & Privilege Shop (F35, F36)](#module-5-cryptographic-token-ledger--privilege-shop)
   - [Module 6: Academic Social Feed & Media Ingestion (F37 → F40)](#module-6-academic-social-feed--media-ingestion)
   - [Module 7: Educational Reels & HTTP 206 Range Streaming (F8-Reels, F9-Reels, F10-Reels)](#module-7-educational-reels--http-206-range-streaming)
   - [Module 8: Learning Network & DM Privacy Gating (F41 → F45)](#module-8-learning-network--dm-privacy-gating)
   - [Module 9: Analytics, GDPR Portability & Moderation (F25, F26, F27, F28)](#module-9-analytics-gdpr-portability--moderation)
   - [Module 10: Pure CSS Design Tokens, Theming & SRE (F29, F30, F31, F32)](#module-10-pure-css-design-tokens-theming--sre)
4. [Deep-Dive Code Walkthroughs of Complex Subsystems](#4-deep-dive-code-walkthroughs-of-complex-subsystems)
   - [Subsystem A: HTTP 206 Partial Content Chunked Video Streaming](#subsystem-a-http-206-partial-content-chunked-video-streaming)
   - [Subsystem B: LinkedIn Connection Handshake & Mutual Auto-Accept](#subsystem-b-linkedin-connection-handshake--mutual-auto-accept)
   - [Subsystem C: HMAC-SHA256 Cryptographic Transaction Ledger](#subsystem-c-hmac-sha256-cryptographic-transaction-ledger)
   - [Subsystem D: WebRTC SDP/ICE Signaling over Socket.io](#subsystem-d-webrtc-sdpice-signaling-over-socketio)
   - [Subsystem E: Real-Time Tab Blur Telemetry & Page Visibility API](#subsystem-e-real-time-tab-blur-telemetry--page-visibility-api)
   - [Subsystem F: Zero-FOUC Dual Theme Pre-Hydration Engine](#subsystem-f-zero-fouc-dual-theme-pre-hydration-engine)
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

### Module 1: Identity, Auth & Avatar Pipeline

#### Implementation Mechanics:
- **Password Security**: In [`backend/src/services/authService.js`](../backend/src/services/authService.js), passwords pass through `bcrypt.hash(password, 10)` before persistence.
- **Session Issuance**: Stateless JWTs signed with `jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' })`.
- **Initials Avatar Fallback**: In [`backend/src/models/User.js`](../backend/src/models/User.js), `avatar` defaults to `null`. In [`frontend/src/components/Navbar.jsx`](../frontend/src/components/Navbar.jsx) and [`frontend/src/components/AvatarPicker.jsx`](../frontend/src/components/AvatarPicker.jsx), when `avatar` is null, a deterministic CSS color hash computes a colored circle displaying `name.split(' ').map(n => n[0]).join('')`.
- **Accessible Password Toggle**: In [`frontend/src/components/PasswordInput.jsx`](../frontend/src/components/PasswordInput.jsx), the component maintains internal `showPassword` state and toggles `<input type={showPassword ? "text" : "password"} />` with `aria-pressed={showPassword}`.

---

### Module 2: Academic Explanations & AI Study Portal

#### Implementation Mechanics:
- **Markdown & Code Highlighting**: In [`frontend/src/pages/BrowsePage.jsx`](../frontend/src/pages/BrowsePage.jsx) and [`frontend/src/components/CodeBlock.jsx`](../frontend/src/components/CodeBlock.jsx), explanations render code snippets with syntax styling.
- **Version Snapshots**: In [`backend/src/models/Explanation.js`](../backend/src/models/Explanation.js), updating an explanation pushes `{ version: currentVersion, content, editedAt: new Date() }` into `versionHistory[]` and increments `version`.
- **Multi-Dimensional Rubrics**: In [`backend/src/models/Rating.js`](../backend/src/models/Rating.js), ratings store `{ overallScore, rubricScores: { clarity, depth, structure }, feedback }`.
- **Atomic Rating Recalculation**: [`backend/src/services/ratingService.js`](../backend/src/services/ratingService.js) runs an atomic aggregation:
  ```javascript
  const stats = await Rating.aggregate([
    { $match: { explanation: explanationId } },
    { $group: {
        _id: '$explanation',
        avgRating: { $avg: '$overallScore' },
        avgClarity: { $avg: '$rubricScores.clarity' },
        avgDepth: { $avg: '$rubricScores.depth' },
        avgStructure: { $avg: '$rubricScores.structure' },
        count: { $sum: 1 }
    }}
  ]);
  ```
- **AI Reading Time & Quizzes**: In `BrowsePage.jsx`, reading time is computed via `Math.ceil(wordCount / 200)`. Practice quizzes parse markdown lists and generate interactive option radios with instant validation.

---

### Module 3: 1-on-1 Tutoring, Token Escrow & WebRTC

#### Implementation Mechanics:
- **Matching Algorithm**: In [`backend/src/services/tutoringService.js`](../backend/src/services/tutoringService.js), matching scores combine Elo reputation, common skills, and overlapping availability:
  $$\text{Score} = w_1 \cdot \text{Rep}_{\text{teach}} + w_2 \cdot \text{Rep}_{\text{learn}} + w_3 \cdot \text{AvailabilityOverlap}$$
- **Token Escrow Lock**: When booking a session in `tutoringService.js`:
  ```javascript
  // Atomically lock student's tokens in escrow
  const user = await User.findOneAndUpdate(
    { _id: learnerId, tokenBalance: { $gte: requiredTokens } },
    { $inc: { tokenBalance: -requiredTokens } },
    { new: true }
  );
  if (!user) throw new Error('insufficient_tokens');
  
  const session = await TutoringSession.create({
    tutor: tutorId,
    learner: learnerId,
    escrowTokens: requiredTokens,
    status: 'scheduled'
  });
  ```
- **WebRTC Signaling**: [`backend/src/sockets/socket.js`](../backend/src/sockets/socket.js) relays `webrtc:offer`, `webrtc:answer`, and `webrtc:ice-candidate` events between peers inside a room keyed by `session._id`.
- **Escrow Release**: Upon session conclusion and mutual feedback submission, `tutoringService.js` atomically increments the tutor's balance and writes an HMAC-SHA256 signed ledger transaction.

---

### Module 4: Virtual Exam Engine & Anti-Cheat Proctoring

#### Implementation Mechanics:
- **Exam Countdown Synchronization**: In [`backend/src/models/Exam.js`](../backend/src/models/Exam.js), exams store `startTime` and `durationMinutes`. In [`frontend/src/pages/ExamPage.jsx`](../frontend/src/pages/ExamPage.jsx), the timer calculates remaining seconds against server epoch time.
- **Page Visibility & Blur Detection**:
  ```javascript
  // frontend/src/pages/ExamPage.jsx
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        socket.emit('exam:infraction', {
          examId,
          examineeId: user._id,
          type: 'tab_blur',
          timestamp: new Date().toISOString()
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleVisibilityChange);
    };
  }, [examId, user._id]);
  ```
- **Proctor Intervention**: In [`backend/src/controllers/examController.js`](../backend/src/controllers/examController.js), the invigilator dashboard sends `PUT /api/exams/:id/penalize` to adjust scores or emit `exam:suspend` socket events.

---

### Module 5: Cryptographic Token Ledger & Privilege Shop

#### Implementation Mechanics:
- **HMAC-SHA256 Signature Generation**: In [`backend/src/services/tokenService.js`](../backend/src/services/tokenService.js):
  ```javascript
  import crypto from 'crypto';

  export const generateTransactionSignature = (payload, secret) => {
    const dataString = `${payload.fromUser}:${payload.toUser}:${payload.amount}:${payload.type}:${payload.referenceId}`;
    return crypto.createHmac('sha256', secret).update(dataString).digest('hex');
  };
  ```
- **Double-Entry Balance Verification**: Every transfer updates both sender (`$inc: -amount`) and recipient (`$inc: +amount`) within an immutable transaction log.
- **Privilege Badge Redemption**: In [`frontend/src/pages/PrivilegeShopPage.jsx`](../frontend/src/pages/PrivilegeShopPage.jsx), users exchange tokens for `verified_tutor` badges or profile cosmetic flair.

---

### Module 6: Academic Social Feed & Media Ingestion

#### Implementation Mechanics:
- **Multipart Upload Pipeline**: In [`backend/src/middleware/upload.js`](../backend/src/middleware/upload.js), Multer processes uploads up to 100MB, storing files under `backend/uploads/` with UUID file keys.
- **Connection-Filtered Feed Query**: In [`backend/src/services/postService.js`](../backend/src/services/postService.js):
  ```javascript
  // Retrieve all accepted peer IDs for the viewing user
  const connections = await Connection.find({
    $or: [{ requester: userId }, { recipient: userId }],
    status: 'accepted'
  });
  const connectedUserIds = connections.map(c => 
    c.requester.toString() === userId.toString() ? c.recipient : c.requester
  );
  
  // Feed only includes posts authored by connected peers or self
  const feedPosts = await Post.find({
    author: { $in: [userId, ...connectedUserIds] }
  }).sort({ createdAt: -1 }).populate('author', 'name avatar role');
  ```
- **Post Resharing**: In [`backend/src/models/Post.js`](../backend/src/models/Post.js), posts contain optional `sharedPost` (ObjectId reference) and `shareCommentary` (String).

---

### Module 7: Educational Reels & HTTP 206 Range Streaming

#### Implementation Mechanics:
- **HTTP 206 Range Streaming Engine**: Implemented in [`backend/src/services/reelsService.js`](../backend/src/services/reelsService.js). Reads the HTTP `Range` request header and pipes exact byte slices via `fs.createReadStream({ start, end })`.
- **Zero-Drift Viewport Observer**: In [`frontend/src/pages/ReelsPage.jsx`](../frontend/src/pages/ReelsPage.jsx):
  ```javascript
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const index = Number(entry.target.dataset.index);
            setActiveReelIndex(index);
          }
        });
      },
      { threshold: 0.65 } // Reel must occupy at least 65% of viewport
    );
    reelCardRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [reels]);
  ```

---

### Module 8: Learning Network & DM Privacy Gating

#### Implementation Mechanics:
- **Multi-State Handshake**: In [`backend/src/models/Connection.js`](../backend/src/models/Connection.js), indexed uniquely by `{ requester: 1, recipient: 1 }`.
- **Mutual Ping-Pong Auto-Accept**: In [`backend/src/services/connectionService.js`](../backend/src/services/connectionService.js):
  ```javascript
  // If Bob already sent a pending request to Alice, Alice requesting Bob auto-accepts
  const reversePending = await Connection.findOne({
    requester: recipientId,
    recipient: requesterId,
    status: 'pending'
  });
  if (reversePending) {
    reversePending.status = 'accepted';
    reversePending.respondedAt = new Date();
    await reversePending.save();
    return reversePending;
  }
  ```
- **HTTP 403 DM Gating**: In [`backend/src/services/messageService.js`](../backend/src/services/messageService.js):
  ```javascript
  const isConnected = await Connection.exists({
    $or: [
      { requester: senderId, recipient: recipientId, status: 'accepted' },
      { requester: recipientId, recipient: senderId, status: 'accepted' }
    ]
  });
  const hasActiveSession = await TutoringSession.exists({
    $or: [
      { tutor: senderId, learner: recipientId, status: { $in: ['scheduled', 'in_progress'] } },
      { tutor: recipientId, learner: senderId, status: { $in: ['scheduled', 'in_progress'] } }
    ]
  });
  if (!isConnected && !hasActiveSession) {
    const err = new Error('not_connected');
    err.statusCode = 403;
    throw err;
  }
  ```

---

### Module 9: Analytics, GDPR Portability & Moderation

#### Implementation Mechanics:
- **GDPR Export Pipeline**: In [`backend/src/services/analyticsService.js`](../backend/src/services/analyticsService.js), `/api/analytics/gdpr-export` queries all collections (`User`, `Post`, `Comment`, `Message`, `Rating`, `Exam`) where `userId` matches, assembling an immutable JSON archive stream.
- **Admin Moderation Queue**: In [`backend/src/models/Report.js`](../backend/src/models/Report.js), reported content items are reviewed by users with `role: 'admin'`.

---

### Module 10: Pure CSS Design Tokens, Theming & SRE

#### Implementation Mechanics:
- **CSS Custom Properties**: In [`frontend/src/index.css`](../frontend/src/index.css):
  ```css
  :root, [data-theme="dark"] {
    --bg-main: #020617;
    --bg-card: #0b1120;
    --bg-input: #0b1120;
    --bg-subtle: #0f172a;
    --text-main: #f8fafc;
    --text-muted: #94a3b8;
    --border: #1e293b;
    --primary: #4f46e5;
  }
  [data-theme="light"] {
    --bg-main: #f8fafc;
    --bg-card: #ffffff;
    --bg-input: #ffffff;
    --bg-subtle: #f1f5f9;
    --text-main: #0f172a;
    --text-muted: #64748b;
    --border: #cbd5e1;
    --primary: #4f46e5;
  }
  ```
- **Pre-Hydration FOUC Elimination**: In [`frontend/index.html`](../frontend/index.html):
  ```html
  <head>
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
