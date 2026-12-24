# DualBoot Cloud — Custom Hardened Backend

Your own Node.js/Express + SQLite WAL + WebSocket backend—**no Supabase dependency**, secured with **Firebase Authentication + mandatory email verification**.

## Security Design
- **Cryptographic Firebase ID Token Verification:** Every API route and WebSocket connection verifies the RS256 Firebase ID Token via `firebase-admin`.
- **Mandatory Email Verification:** Any token where `decoded.email_verified !== true` is rejected with `403 EMAIL_NOT_VERIFIED` on the server (cannot be bypassed in the browser).
- **Zero Self-Escalation:** Roles (`user` / `admin`), tiers (`free` / `paid`), KYC status, and `network_killed` live exclusively in your SQLite database and can only be changed by verified admins (or bootstrapped via `ADMIN_EMAILS`).
- **Hardened HTTP & FS:** `helmet`, strict CORS origin allowlist, `express-rate-limit`, `512 KB` JSON limit, parameterized prepared SQL statements, and `safeSharedPath()` blocking traversal / null bytes / backslashes.
- **Zero Secret Leakage:** No credentials committed; copy `.env.example` → `.env`.

## Quick Start (Local)

```bash
cd backend
npm install
cp .env.example .env
# Set FIREBASE_PROJECT_ID and your service account path / base64
# Set ADMIN_EMAILS=your-real-verified-email@example.com
npm start
```

Health check:

```bash
curl http://localhost:3001/api/v1/health
```

## Deploy Anywhere (VPS / Render / Railway / Fly.io)
1. Build with the included `Dockerfile` (mount `/app/data` as a persistent volume for SQLite).
2. Set `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_BASE64`, `CORS_ORIGINS=https://mildfriend3-blip.github.io`, and `ADMIN_EMAILS`.
3. Point the GitHub Pages frontend (`Settings → Backend API URL` or `site/firebase-config.js`) to your deployed HTTPS URL.
