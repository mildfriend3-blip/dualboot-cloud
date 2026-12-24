# Control Plane API & Streaming Contract

The static frontend in [`site/`](../site/) can run standalone in **Preview Mode** on GitHub Pages. When connected to a live backend (`Backend Settings → API Base URL`), it is designed to map cleanly onto the REST + WebSocket contract below.

---

## Authentication

All protected endpoints require a Bearer JWT or HTTP-only session cookie.

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/auth/login` | Sign in (`email`, `password` or OAuth callback) |
| `POST` | `/api/v1/auth/logout` | End portal session |
| `GET` | `/api/v1/me` | Returns user profile, `role` (`user` \| `admin`), `tier` (`free` \| `paid`), `kyc_status`, and allowed network profiles |

---

## Dual-Boot VM Lifecycle

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/vm/state` | Returns `state`, `active_os`, `mode`, `network_profile`, `shared_quota_mb`, `shared_used_mb` |
| `POST` | `/api/v1/vm/boot` | Body: `{ os: "kali" \| "parrot", mode: "terminal" \| "desktop", network_profile: "lab" \| "egress" }` (validates tier/role!) |
| `POST` | `/api/v1/vm/switch` | Performs mutex-locked stop → detach shared disk → attach shared disk → boot target OS |
| `POST` | `/api/v1/vm/reboot` | Reboots active OS VM |
| `POST` | `/api/v1/vm/stop` | Graceful shutdown (20 s timeout, then forced stop) |
| `POST` | `/api/v1/vm/mode` | Starts/stops guest KasmVNC display server to toggle `terminal` ↔ `desktop` without rebooting |
| `POST` | `/api/v1/vm/session-token` | Issues short-lived (60 s) single-use WSS streaming JWT for the active VM |

### Streaming WebSocket Endpoints

- **Terminal Mode (`xterm.js`):** `wss://<gateway>/ws/terminal?token=<jwt>`
- **Desktop Mode (`KasmVNC`/`noVNC`):** `wss://<gateway>/ws/desktop?token=<jwt>&quality=low|balanced|sharp`

---

## Shared Files API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/files?path=/Projects` | Lists directory contents inside `/mnt/shared` |
| `POST` | `/api/v1/files/upload` | Uploads file into user's shared disk (size/rate limited) |
| `GET` | `/api/v1/files/download?path=...` | Streams file download from shared disk |
| `POST` | `/api/v1/files/mkdir` | Creates folder inside shared disk |

---

## Admin Endpoints (`role = admin` only)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/admin/overview` | Active VMs, host RAM/CPU, free concurrency cap, waitlist status |
| `GET` | `/api/v1/admin/users` | Paginated user list with tier, KYC status, active VM, kill state |
| `PATCH` | `/api/v1/admin/users/:id` | Update `tier`, `kyc_status`, or `quota` (writes `admin_audit_logs`) |
| `POST` | `/api/v1/admin/users/:id/kill-network` | Instant `nftables` egress kill switch toggle |
| `POST` | `/api/v1/admin/users/:id/force-stop` | Force-stops active VM immediately |
| `POST` | `/api/v1/admin/settings/waitlist` | Enable/disable free-tier signup waitlist |
| `GET` | `/api/v1/admin/logs/egress` | Query append-only outbound flow metadata logs |
| `GET` | `/api/v1/admin/logs/audit` | Query admin action audit logs |
