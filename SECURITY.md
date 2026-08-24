# Security Policy

## 🔒 Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 2.0.x   | :white_check_mark: |
| 1.0.x   | :x:                |

---

## 🛡️ Reporting a Vulnerability

We take the security of NexusEdu very seriously. If you discover a security vulnerability, please follow these steps:

1. **Do not create a public issue.**
2. Send an email detailing the vulnerability, reproduction steps, and potential impact to `security@nexusedu.io` (or the course instructor/project supervisor).
3. We will acknowledge receipt of your vulnerability report within 48 hours and provide a remediation timeline.

---

## 🔐 Core Security Practices Implemented

- **Password Hashing**: Bcrypt with 10 salt rounds.
- **Access Control**: Stateless Bearer JWT tokens with signed expiry.
- **Input Sanitation & MIME Validation**: Strict MIME inspection and path traversal prevention for all media uploads.
- **Cryptographic Ledger**: HMAC-SHA256 signatures on all skill token transactions.
- **Rate Limiting**: Protection against brute-force attacks on public auth routes.
