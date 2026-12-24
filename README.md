# DualBoot Cloud

Authentic **Kali Linux (XFCE 4.20 / Kali-Dark)** and **Parrot OS (MATE 1.26 / Parrot Security)** dual-boot browser workspace powered by:

- **Firebase Authentication with Mandatory Email Verification** (`Sign Up` sends a real verification email; unverified accounts are blocked in both the browser **and** the backend server).
- **Your Own Hardened Custom Backend (`backend/`):** Node.js + Express + Helmet + strict CORS + rate limiting + SQLite WAL + authenticated WebSocket gateway (`/ws/terminal`) verifying RS256 Firebase ID tokens via `firebase-admin` — **zero Supabase dependency**.
- **Authentic Non-Neon OS Replicas (`site/`):** LightDM login greeter, classic black-and-white GNU GRUB 2.12, Kali XFCE 4.20 (**QTerminal**, **Thunar**, **Mousepad**, **Task Manager**), and Parrot MATE 1.26 (**MATE Terminal**, **Caja**, **Pluma**, **System Monitor**), mobile-first with touch keybar and fullscreen TTY mode.

> **Reality Check:** GitHub Pages hosts static files only. To execute real Linux binaries and real network scans (`nmap`, `msfconsole`, `sqlmap`, `apt`, etc.), deploy `backend/` attached to a **real Linux KVM / Proxmox VE server** following [`docs/proxmox-setup.md`](docs/proxmox-setup.md).

---

## Repository Structure

```text
dualboot-cloud/
├── firebase.json                        # Firebase CLI Auth config (emailPassword=true)
├── .github/workflows/deploy-pages.yml   # Auto-deploys site/ to GitHub Pages
├── site/                                # Zero-dependency frontend
│   ├── index.html
│   ├── styles.css
│   ├── firebase-config.js               # Paste Firebase Web API Key & backend URL here
│   └── app.js                           # Firebase Auth + Verification + OS replicas
├── backend/                             # Your own hardened Node.js API & WS server
│   ├── Dockerfile
│   ├── package.json
│   ├── .env.example
│   ├── README.md
│   └── src/
│       ├── server.js                    # Helmet, CORS allowlist, rate limit, HTTP+WS
│       ├── auth.js                      # firebase-admin verifyIdToken + email_verified gate
│       ├── db.js                        # SQLite WAL (users, shared_fs, sessions, audit)
│       ├── security.js                  # Path traversal & file size guards
│       ├── routes.js                    # REST API (/api/v1/*)
│       └── ws.js                        # Authenticated /ws/terminal bridge
└── docs/
    ├── proxmox-setup.md                 # Hypervisor, ZFS thin clones, VLANs, firewalls
    ├── api-contract.md                  # REST & WSS contract
    └── superpowers/specs/
        └── 2026-12-24-dualboot-cloud-design.md
```

---

## 3-Step Setup (Real Firebase Email Auth + Verification + Custom Backend)

1. **Create a Firebase Project & Enable Email/Password:**
   - Go to [Firebase Console](https://console.firebase.google.com/) → create project → **Authentication → Sign-in method → Email/Password → Enable**.
   - In **Authentication → Settings → Authorized domains**, add `mildfriend3-blip.github.io` (and `localhost` for local testing).
   - Register a **Web App** in Project Settings and copy its `apiKey` & `projectId`.
   - Paste them into [`site/firebase-config.js`](site/firebase-config.js) **or** enter them directly via **Settings** on the live website.

2. **Run / Deploy Your Custom Backend (`backend/`):**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Set FIREBASE_PROJECT_ID, service account credentials, and ADMIN_EMAILS
   npm start
   ```
   See [`backend/README.md`](backend/README.md) for Docker & cloud deployment.

3. **Connect Frontend → Backend:**
   Set `backendApiUrl` in [`site/firebase-config.js`](site/firebase-config.js) (or in **Settings** inside the web app) to your deployed backend HTTPS URL.
