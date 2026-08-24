# 🐞 NexusEdu Platform: Comprehensive Defect Diagnosis & Remediation Log (BUGS.md)

## 📋 Defect Diagnosis Table (Round 5: E1–E3)

| ID | Symptom | Root Cause | File : Line | Evidence (Snippet / Curl / Log) |
|:---:|---|---|---|---|
| **E1a** | "+ Connect" button lacks multi-state flow & optimistic rollback | Standalone `<ConnectButton />` component not implemented; button only opened legacy modal | `frontend/src/pages/SocialFeedPage.jsx:257` | `<button onClick={() => setConnectModalUser(post.author)}>+ Connect</button>` |
| **E1b** | Standard REST connection endpoints incomplete | Missing `/api/connections/:userId/accept`, `/api/connections/:userId/reject`, `/api/connections/:userId` DELETE | `backend/src/routes/connectionRoutes.js:8-12` | Only legacy `/respond/:id` was mounted |
| **E1c** | Missing mutual ping-pong auto-accept in Connection service | `sendConnectionRequest` returned existing pending instead of auto-accepting when B requests A while A already requested B | `backend/src/services/connectionService.js:18-28` | Mutual cross-ping resulted in stalled pending request |
| **E1d** | Feed not filtered by connected friends | `postService.getFeedPosts` queried all posts by topic without filtering by `author in friendIds` | `backend/src/services/postService.js:22-38` | User feed displayed global unfiltered posts regardless of connection status |
| **E1e** | DMs allowed between un-connected users | `messageService.getOrCreateConversation` created conversation without verifying connection status or tutoring sessions | `backend/src/services/messageService.js:4-18` | Anonymous un-connected users could open DM rooms directly |
| **E2** | No password show/hide toggle on Login / Register pages | `AuthPages.jsx` used plain `<input type="password">` with no toggle button or `aria-pressed` | `frontend/src/pages/AuthPages.jsx:46, 88` | `<input className="input" type="password" value={password} />` |
| **E3** | Dark/Light theme toggle missing from header | `Navbar.jsx` lacked theme button and `ThemeContext` was missing | `frontend/src/components/Navbar.jsx:73-115` | No `et.theme` localStorage persistence or theme switcher UI |

---

## 📋 Previous Round Defect Status (D1–D5 & R1–R4)

| ID | Description | Status | Verification Notes |
|:---:|---|:---:|---|
| **D1** | Token-points chip in header clickable | 🟢 FIXED | Navigates to `/tokens` (Privilege Shop) |
| **D2** | Elo-points chip in header clickable | 🟢 FIXED | Navigates to `/analytics` |
| **D3** | Edit Profile real file upload | 🟢 FIXED | `<AvatarPicker />` with 5MB cap |
| **D4** | New user avatar null with initials fallback | 🟢 FIXED | `avatar: null` default in schema and authService |
| **D5** | Top-right profile click navigates to `/profile/edit` | 🟢 FIXED | Navigates to `/profile/edit` with initials fallback |
| **R1** | Reels video inline playback | 🟢 FIXED | Direct `<video>` playback without redirect |
| **R2** | Dead GCS bucket purged | 🟢 FIXED | Verified W3Schools BBB, Vimeo, YouTube |
| **R3** | Reels past card #2 load | 🟢 FIXED | `IntersectionObserver` active tracking |
| **R4** | User video upload modal (F37) | 🟢 FIXED | `<MediaUploader />` with 100MB cap |
