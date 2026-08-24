# Contributing to NexusEdu

Thank you for your interest in contributing to the **NexusEdu Platform**! This guide outlines our standard development, testing, and pull request workflows.

---

## 🛠️ Development Setup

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
   Copy `.env.example` to `.env` in both `backend/` and `frontend/`:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

4. **Seed the Database (Optional)**:
   ```bash
   npm run seed
   ```

5. **Start the Development Servers**:
   ```bash
   npm run dev
   ```

---

## 🧪 Testing Guidelines

Before submitting any Pull Request, ensure that all test suites pass with 100% green status:

```bash
# Run backend Jest test suites (24 suites / 113 tests)
npm run test:backend

# Verify frontend production build
npm run test:frontend

# Run full E2E automated suite
node qa/e2e-suite.cjs
```

---

## 📐 Code Style & Conventions

- **Frontend**: Clean functional React components with Hooks and standard CSS modules. Avoid hardcoded hex colors; use predefined CSS custom properties (`var(--primary)`, `var(--bg-card)`, `var(--text-main)`).
- **Backend**: Express modular architecture (Controllers, Services, Models, Routes). Always validate incoming request payloads and handle asynchronous errors gracefully.
- **Commit Messages**: Follow conventional commits (e.g., `feat: add webrtc room signaling`, `fix: resolve light mode input contrast`).

---

## 📄 Documentation Updates

If you introduce new features or data models:
1. Update `docs/SRS_DOCUMENT.md` and `docs/CLASS_DIAGRAM.md`.
2. Recompile the Word document using `npm run docs:build`.
