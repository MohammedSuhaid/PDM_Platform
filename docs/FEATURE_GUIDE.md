# Explain-&-Teach Platform (E-T Platform) — Comprehensive Feature Mapping & Testing Documentation

This document provides a complete, itemized mapping of all **48 Features (F1 → F48)** across all **12 Modules** to their exact backend and frontend implementation files, followed by detailed step-by-step instructions on how to test each feature, each module, and the system as a whole.

---

## 🏛️ System Architecture Overview

The **Explain-&-Teach Platform (E-T Platform)** is built on a clean **Model-View-Controller (MVC)** architecture:

- **Backend**: Node.js, Express.js, MongoDB (Mongoose), Socket.io (Real-time messaging, WebRTC signaling & proctoring alerts), Winston logger, Jest & Supertest.
- **Frontend**: React (Vite), React Router v6, Context API, Vanilla CSS design system, WebRTC (`MediaRecorder`), i18next runtime translation, Workbox PWA Service Worker.
- **DevOps**: Docker, `docker-compose.yml`, GitHub Actions CI (`.github/workflows/ci.yml`).

---

## 🗺️ Part 1: Feature-to-File Implementation Mapping (F1 → F48)

### Module 1: Auth & User (F1, F2, F13)

#### F1: User Profile (Bio, Avatar, Skill-Tags, Weekly Availability, Multi-Role Badges)
- **Backend Model**: [User.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/User.js) (fields: `bio`, `avatar`, `skillsTeach`, `skillsLearn`, `weeklyAvailability`, `userRoles`)
- **Backend Service**: [userService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/userService.js)
- **Backend Controller & Routes**: [userController.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/controllers/userController.js), [userRoutes.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/routes/userRoutes.js)
- **Frontend Page & Components**: [ProfilePage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/ProfilePage.jsx), [PublicProfilePage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/PublicProfilePage.jsx)

#### F2: Authentication (Signup, Login, JWT + Refresh Tokens, Password Reset)
- **Backend Model**: [User.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/User.js) (fields: `password`, `refreshToken`, `passwordResetToken`)
- **Backend Service**: [authService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/authService.js), [emailService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/emailService.js)
- **Backend Middleware**: [auth.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/middleware/auth.js)
- **Backend Controller & Routes**: [authController.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/controllers/authController.js), [authRoutes.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/routes/authRoutes.js)
- **Frontend Context & Pages**: [AuthContext.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/context/AuthContext.jsx), [AuthPages.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/AuthPages.jsx)

#### F13: Skill-Swap Listing
- **Backend Service**: [userService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/userService.js)
- **Frontend Page**: [SkillSwapPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/SkillSwapPage.jsx)

---

### Module 2: Content Core (F3 → F12)

#### F3: Explanation Creation (Video ≤ 2 min, Text ≤ 500 words, Interactive Tutorial)
- **Backend Model**: [Explanation.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Explanation.js)
- **Backend Service & Upload Middleware**: [explanationService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/explanationService.js), [upload.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/middleware/upload.js)
- **Frontend Page**: [CreateEditPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/CreateEditPage.jsx)

#### F4: Explanation Editing & Deletion (Version Check)
- **Backend Service & Controller**: [explanationService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/explanationService.js), [explanationController.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/controllers/explanationController.js)
- **Frontend Page**: [CreateEditPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/CreateEditPage.jsx)

#### F5: Explanation Versioning
- **Backend Schema**: `versionSchema` in [Explanation.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Explanation.js)
- **Frontend View**: [DetailPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/DetailPage.jsx) (Version Selector Dropdown & History modal)

#### F6: Skill Tagging (Auto-suggest from Taxonomy + Manual Entry)
- **Backend Model & Service**: [SkillTaxonomy.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/SkillTaxonomy.js), [skillService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/skillService.js)
- **Frontend Component**: [SkillTagInput.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/SkillTagInput.jsx)

#### F7: Peer-Rating UI (5-Star + Rubric Sliders: Clarity, Depth, Engagement)
- **Backend Model**: [Rating.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Rating.js)
- **Frontend Component**: [RatingForm.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/RatingForm.jsx)

#### F8: Rating Aggregation
- **Backend Service**: [ratingService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/ratingService.js) (recalculates `averageRating` & `rubricAverages`)

#### F9: Reputation Engine (Skill-specific Elo + Nightly Decay + Badge Display)
- **Backend Service & Cron Job**: [reputationService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/reputationService.js), [server.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/server.js#L26)
- **Frontend Component**: [ReputationBadge.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/ReputationBadge.jsx)

#### F10: Explanation Browse / Search (Filter by skill, rating, recency; Paginated)
- **Backend Service**: [explanationService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/explanationService.js)
- **Frontend Page**: [BrowsePage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/BrowsePage.jsx)

#### F11: Explanation Detail View
- **Frontend Page**: [DetailPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/DetailPage.jsx)

#### F12: Save / Bookmark Explanation
- **Backend Service**: [bookmarkService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/bookmarkService.js)
- **Frontend Page**: [BookmarksPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/BookmarksPage.jsx)

---

### Module 3: Tutoring Marketplace & Real-Time (F14 → F22)

#### F14: Discovery Feed Cards
- **Frontend Page**: [TutoringDiscoveryPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/TutoringDiscoveryPage.jsx)

#### F15: Matching Algorithm
- **Backend Formula**: `score = w1*rep(teach) + w2*rep(learn) + w3*availabilityOverlap + w4*proximity` in [tutoringService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/tutoringService.js#L7-L68)

#### F16 & F17: Session Request Flow & Session Calendar View
- **Backend Model & Service**: [Session.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Session.js), [tutoringService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/tutoringService.js#L86-L130)
- **Frontend Page**: [SessionCalendarPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/SessionCalendarPage.jsx)

#### F18: Real-Time Video-Chat (Socket.io signalling + WebRTC audio/video/screen-share)
- **Backend Socket Service**: [socketService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/socketService.js#L18-L34)
- **Frontend Component**: [WebRTCComponent.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/WebRTCComponent.jsx)

#### F19: Opt-in Session Recording (MediaRecorder API)
- **Frontend Component**: [WebRTCComponent.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/WebRTCComponent.jsx#L69-L96)

#### F20 & F21: Post-Session Feedback Modal & Skill-Points Ledger
- **Backend Ledger Logic**: [tutoringService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/tutoringService.js#L141-L167)
- **Frontend Modal Component**: [PostSessionModal.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/PostSessionModal.jsx)

#### F22: Joint Explanation Creation (`coAuthors[]`)
- **Backend Service**: [tutoringService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/tutoringService.js#L172-L191)
- **Frontend Modal Component**: [JointAuthorModal.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/JointAuthorModal.jsx)

---

### Module 4: Online Exam System & Proctoring (F33, F34)

#### F33: Supervisor Virtual Exam Creation & Invigilation
- **Backend Model & Service**: [Exam.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Exam.js), [examService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/examService.js)
- **Frontend Page**: [InvigilatorDashboardPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/InvigilatorDashboardPage.jsx)

#### F34: Tab-Focus / Proctoring Detection & Penalties
- **Backend Service & Socket Alerts**: [examService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/examService.js#L46-L65), [socketService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/socketService.js#L40-L48)
- **Frontend Page**: [ExamPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/ExamPage.jsx#L27-L50) (Page Visibility API event listeners)

---

### Module 5: Token Economy & Privilege Shop (F35, F36)

#### F35: Token Ledger & HMAC Transaction Signatures
- **Backend Model & Service**: [TokenTransaction.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/TokenTransaction.js), [tokenService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/tokenService.js)
- **Frontend Page**: [PrivilegeShopPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/PrivilegeShopPage.jsx)

#### F36: Privilege Shop
- **Backend Service**: [tokenService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/tokenService.js#L61-L72)
- **Frontend Page**: [PrivilegeShopPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/PrivilegeShopPage.jsx)

---

### Module 6: Notifications & Email (F23, F24)

#### F23: In-App Bell Notifications & Real-time Socket.io Alerts
- **Backend Model, Controller & Routes**: [Notification.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Notification.js), [notificationController.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/controllers/notificationController.js), [notificationRoutes.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/routes/notificationRoutes.js)
- **Frontend Component**: [NotificationBell.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/NotificationBell.jsx)

#### F24: Preference-based Email Digest Settings
- **Backend Model & Service**: `emailDigestOptIn` in [User.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/User.js), [emailService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/emailService.js)

---

### Module 7: Analytics & GDPR Export (F25, F26, F27)

#### F25 & F26: Learner & Class/Group-Level Analytics
- **Backend Controller**: [analyticsController.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/controllers/analyticsController.js)
- **Frontend Page**: [AnalyticsDashboardPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/AnalyticsDashboardPage.jsx)

#### F27: GDPR Data Export Package (JSON/ZIP)
- **Backend Controller & Route**: [gdprController.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/controllers/gdprController.js), `/api/analytics/gdpr-export`

---

### Module 8: Admin Moderation (F28)

#### F28: Admin Moderation Queue & Audit Log
- **Backend Model & Controller**: [ModerationLog.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/ModerationLog.js), [adminController.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/controllers/adminController.js), [adminRoutes.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/routes/adminRoutes.js)
- **Frontend Page**: [AdminModerationPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/AdminModerationPage.jsx)

---

### Module 9: Support & Cross-Cutting Utilities (F29, F30, F31, F32)

#### F29: Accessibility Mode (High-contrast, Font-size scaling, ARIA labels)
- **Frontend Component**: [AccessibilityController.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/AccessibilityController.jsx)

#### F30: Multi-Language Support (i18n: EN, ES, BN)
- **Frontend Dictionary Utility**: [i18n.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/i18n/i18n.js)

#### F31: Offline-First / PWA Capability (Service Worker & Manifest)
- **Public Files**: [sw.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/public/sw.js), [manifest.json](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/public/manifest.json)

#### F32: Utilities & CI/CD Infrastructure
- **Server Utility Files**: [app.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/app.js), [logger.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/utils/logger.js), [errorHandler.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/middleware/errorHandler.js)
- **Docker & CI/CD**: [docker-compose.yml](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/docker-compose.yml), [ci.yml](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/.github/workflows/ci.yml)

---

### Module 10: Live Social Feed & Network Connections (F37 → F41)

#### F37: Social Feed Post Creation & Media Attachments (Video, Files, Images)
- **Backend Model & Service**: [Post.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Post.js), [postService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/postService.js)
- **Frontend Page**: [SocialFeedPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/SocialFeedPage.jsx)

#### F38: Topic Preferences Onboarding & Filter Chips
- **Frontend Component**: [OnboardingTopicModal.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/components/OnboardingTopicModal.jsx)

#### F39 & F40: Feed Interactions (Like, Comment Drawer, Share to Feed)
- **Backend Controller**: [postController.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/controllers/postController.js)

#### F41: Network Relationships & Multi-Role User Connections (Student-Tutor, Tutor-Learner, Peer)
- **Backend Model & Service**: [Connection.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Connection.js), [connectionService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/connectionService.js)

---

### Module 11: Real-Time Inbox, Messaging & Embedded Live Calls (F42 → F45)

#### F42: Direct & Group Chat Inbox
- **Backend Models & Service**: [Conversation.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Conversation.js), [Message.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/models/Message.js), [messageService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/messageService.js)
- **Frontend Page**: [MessagingPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/MessagingPage.jsx)

#### F43: Message Emote Reactions & Replies
- **Backend Service**: [messageService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/messageService.js#L54)

#### F44: In-Chat Event Planning & Scheduler
- **Backend & Socket Event**: [messageService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/messageService.js#L73)

#### F45: Embedded WebRTC 1-on-1 & Group Audio/Video Calls
- **Socket Signaling & WebRTC**: [socketService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/socketService.js#L49), [MessagingPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/MessagingPage.jsx)

---

### Module 12: Multi-Invigilator Live Exam Room & Screen-Share Proctoring (F46 → F48)

#### F46: Multi-Invigilator Assignment & Exam Room Roles
- **Backend Service**: [examService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/examService.js#L97)
- **Frontend Page**: [LiveExamRoomPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/LiveExamRoomPage.jsx)

#### F47: Live Mandatory Screen-Share & Video Monitoring Grid
- **Frontend Stream & WebRTC**: [LiveExamRoomPage.jsx](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/frontend/src/pages/LiveExamRoomPage.jsx#L95)

#### F48: Real-Time Tab Blur Infraction Alert Pings & Instant Penalty Administration (Suspend / Deduct Marks)
- **Socket Pings & Service**: [socketService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/socketService.js#L75), [examService.js](file:///c:/Users/user/OneDrive/Documents/sum'26/470/470%20project/backend/src/services/examService.js#L116)

---

## 🧪 Part 2: Step-by-Step Testing Guide

### 1. Automated Backend Unit & Integration Tests (Jest)

To run all 13 backend test suites (57 passing unit/integration tests):

```bash
# Windows PowerShell / CMD
cmd /c "npm test --prefix backend"
```

#### What is tested automatically:
- `postService.test.js`: Social feed post creation with media/topics, likes toggle, and comment drawer threads.
- `messageService.test.js`: Direct and group chat conversation creation, message send/reply, emote reactions, and event planning.
- `authService.test.js`: Registration, login, password hashing, JWT generation, password reset.
- `userService.test.js`: Profile bio/avatar updates, skill tags, weekly availability, multi-role assignment.
- `explanationService.test.js`: Explanation CRUD, version history, taxonomy tagging.
- `ratingService.test.js`: 5-star & rubric averages computation, Elo reputation updates, nightly decay.
- `tutoringService.test.js`: Matching algorithm score formula, session requests, post-session feedback, skill-points ledger transfer, joint explanation authoring.
- `examService.test.js`: Multi-invigilator exam creation, examinee screen sharing, tab-focus infraction count logging, auto-penalization threshold, penalty administration.
- `tokenService.test.js`: Token balance, HMAC transaction signature generation, peer transfers, double-spend prevention.
- `adminService.test.js`: Flagged moderation queue retrieval, approve/reject operations, audit logs.
- `analyticsService.test.js`: Learner metrics, group filtering, GDPR JSON package export.
- `bookmarkService.test.js`: Bookmarking and personal bookmark lists.
- `api.test.js`: Express endpoint routing and error handling middleware.

---

### 2. Manual End-to-End Testing Procedure (Feature-by-Feature)

Follow these steps to manually test every module and feature in the UI:

#### 🟢 Module 1: Auth & User (F1, F2, F13)
1. **Signup & Login**: Open `http://localhost:5173/register`, create a new user account, then log in at `http://localhost:5173/login`.
2. **Profile & Availability**: Go to `/profile`. Upload an avatar, write a bio, assign multiple roles (`student`, `tutor`, `learner`), add skills you can teach (`JavaScript`) and want to learn (`Python`), and add weekly availability slots.
3. **Skill-Swap Page**: Navigate to `/skill-swap` to edit your teach/learn skills dynamically.

#### 🔵 Module 2: Content Core (F3 → F12)
1. **Create Explanation (F3, F6)**: Go to `/explanations/new`. Enter title "Intro to React Hooks", type 500-word text content, add interactive steps, and pick skill tags. Click **Publish Explanation**.
2. **Browse & Search (F10)**: Go to `/explanations`. Search for "React", filter by rating or skill tag, and test pagination controls.
3. **Detail View & Versioning (F5, F11)**: Click on an explanation to open `/explanations/:id`. Click **Edit**, modify content, and save. Verify that a new version (v2) is recorded in the version history dropdown.
4. **Peer Rating UI (F7, F8, F9)**: Submit a 5-star rating with clarity, depth, and engagement rubric sliders. Verify that average star rating and Elo reputation badge update automatically.
5. **Bookmark (F12)**: Click the **Bookmark** button. Go to `/bookmarks` to confirm the item appears in your saved bookmarks.

#### 🟣 Module 3: Tutoring Marketplace & Real-Time (F14 → F22)
1. **Discovery Feed (F14, F15)**: Open `/tutoring`. Verify matched candidate cards with calculated **Match Percentage %** based on skill overlap, reputation, and availability.
2. **Request Session (F16, F17)**: Click **Request Tutoring Session** on a matched tutor's card. Pick a skill and preferred time. Go to `/tutoring/calendar` to view the pending request.
3. **Accept & Video Chat (F18, F19)**: Log in as the tutor user, accept the request on `/tutoring/calendar`, and click **Join Video Room**. Toggle mute, camera, screen share, and click **Start Recording**.
4. **Post-Session Feedback & Points (F20, F21)**: Click **Complete & Rate** on `/tutoring/calendar`. Submit 5-star rating. Verify skill points transfer (+20 to tutor, -20 from learner).
5. **Joint Explanation (F22)**: Click **Joint Explanation** on `/tutoring/calendar`. Co-author summary notes and publish. Verify `coAuthors[]` contains both users.

#### 🟡 Module 4 & 12: Online Exam System & Multi-Invigilator Live Room (F33, F34, F46 → F48)
1. **Create Multi-Invigilator Exam (F33, F46)**: Go to `/exams`. Click **Create New Exam**, set title "CS 101 Midterm", choose mode (`coding`, `viva`, `written`), and assign co-invigilators.
2. **Live Room & Screen-Share Proctoring (F47)**: Open `/exams/:id/live`. Examinees share webcam and mandatory screen-sharing stream.
3. **Tab Blur Infraction & Penalty Administration (F34, F48)**: Examinee tab switches trigger live Socket.io alert pings to invigilators. Invigilators can administer penalties (**Suspend Exam**, **Deduct Marks -5/-10**, or **Issue Warning**). Suspending immediately locks the examinee's screen.

#### 🌐 Module 10: Live Social Feed & Network Connections (F37 → F41)
1. **Create Post & Attach Media (F37)**: Go to `/feed`. Write a post, pick topic tags (`React`, `Python`), attach a media URL, and click **Post 🚀**.
2. **Interactions (F39)**: Click the **Heart Icon** to like a post, open the **Comment Drawer** to reply to comments, and click **Share to Feed**.
3. **Topic Preferences & Connections (F38, F41)**: Open **Topic Preferences** modal to pick preferred topics. Click **+ Connect** on user cards to send `Student-Tutor` or `Peer` connection requests.

#### 💬 Module 11: Real-Time Messaging & Embedded Calls (F42 → F45)
1. **Inbox & Chat (F42)**: Open `/messages`. Select a 1-on-1 or Group study conversation from the sidebar.
2. **Reactions & Events (F43, F44)**: React to messages with emotes (`❤️`, `👍`, `🔥`), send file attachments, and click **📅 Plan Event** to schedule a study session inside the chat thread.
3. **Embedded WebRTC Call (F45)**: Click the **Video Call** icon in the chat header to launch an embedded 1-on-1 or group video call overlay directly inside the messenger.

#### 🟠 Module 5: Token Economy & Privilege Shop (F35, F36)
1. **Token Ledger & HMAC Signatures (F35)**: Go to `/tokens`. View your **Token Balance** and HMAC-signed transaction ledger.
2. **Peer Transfer (F35)**: Enter a recipient email and transfer 10 tokens. Verify balance debits and transaction logs append.
3. **Privilege Shop (F36)**: Click **Unlock Privilege** for "Priority Tutoring Matching" (30 Tokens). Verify balance updates instantly.

#### 🔴 Module 6, 7 & 8: Notifications, Analytics, GDPR & Admin (F23, F25 → F28)
1. **In-App Bell Notifications (F23)**: Click the **Bell Icon** in the navbar to view unread notification counts and real-time session alert popups.
2. **Learner & Group Analytics (F25, F26)**: Open `/analytics`. View stat cards for posted explanations, average rating, tutoring hours, and ratings breakdown charts. Filter by `groupId`.
3. **GDPR Data Package Export (F27)**: Click **Download GDPR Data Package (ZIP/JSON)** at the top right of `/analytics`. Verify JSON file download containing user profile, sessions, explanations, and token logs.
4. **Admin Moderation Queue (F28)**: Log in as an admin user (`role === 'admin'`). Open `/admin` to view flagged explanations queue. Test **Approve (Unflag)** and **Reject (Remove)** actions, and review the Moderation Audit Log table.

#### ⚪ Module 9: Support & Accessibility (F29 → F32)
1. **Accessibility Controls (F29)**: Click **Contrast** in the header to toggle High-Contrast Mode. Change font size dropdown to **A+ (Large)** or **A++ (X-Large)** to verify responsive text scaling.
2. **Multi-Language (F30)**: Change language dropdown from **EN** to **ES** (Spanish) or **BN** (Bengali) to test runtime UI text translations.
3. **PWA Service Worker (F31)**: Open DevTools → Application → Service Workers to confirm `sw.js` precaching.

---

### 3. Full System End-to-End Orchestration & Local Running

#### Option A: Native Local Server (Recommended - No Docker Required)
Run the root launcher script which builds the Vite frontend, seeds the full placeholder dataset across all 12 modules, starts the Express API server on `http://localhost:5000`, and opens a public tunnel:

```bash
# In project root:
node start.js
```

#### Option B: Docker Compose (If Docker CLI is installed)
In modern Docker Desktop (CLI v2), use `docker compose` with a space (instead of hyphenated `docker-compose`):

```bash
# Modern Docker CLI syntax:
docker compose up --build

# Legacy Docker Compose syntax:
docker-compose up --build
```

- **Frontend Web App**: `http://localhost:5173` or `http://localhost:5000`
- **Backend API**: `http://localhost:5000`
- **MongoDB Container**: `mongodb://localhost:27017/et_platform`
