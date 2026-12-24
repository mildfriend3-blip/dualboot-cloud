# Dual-Boot Cloud Lab Platform — Design Spec

**Date:** 2026-12-24  
**Status:** Phase 0 (GitHub Pages Interactive Preview + Blueprint) deployed; Phase 1/2 backend decisions recorded  
**Size:** Full project (phased build)

---

## 1. Intent & Why

Make **Kali Linux** and **Parrot OS**—with their full security toolsets and root access inside each OS—accessible to **anyone who signs in** through a web browser, feeling like a **real dual-boot computer**, while running smoothly even on **very weak laptops and mobile browsers**.

Instead of requiring expensive PCs, dual-boot disk partitioning, or local VM software, all compute happens on remote KVM servers and streams cleanly to any browser.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- Public multi-user sign-in with three roles/tiers:
  - **Free Lab Tier:** Signed-in users get Kali & Parrot dual-boot VMs inside an **isolated private lab network** containing intentionally vulnerable practice targets (no free-for-all outbound internet attacks).
  - **Paid + KYC-Verified Tier:** Verified paying users unlock dedicated VMs with **authorized open-internet access**, governed by Terms/AUP, rate limits, outbound traffic logging, and emergency kill switches.
  - **Admin (Owner):** Full access to **both** environments (isolated lab and authorized open-internet) without paywall/KYC friction, plus an admin control plane to manage users, KYC status, active VMs, quotas, abuse alerts, and emergency shutdowns.
- **True Dual-Boot Experience per User:**
  - GRUB-style web boot menu to select **Kali Linux** or **Parrot OS** (and **Desktop** vs. **Terminal** mode).
  - **Stop-one-boot-the-other** switching: stops the running OS VM, cleanly detaches the user's persistent shared `/home` data disk, attaches it to the other OS VM, and boots it (~10–30 s).
  - Full root access and standard pre-installed Kali/Parrot toolsets inside each user's VM.
- **Weak Laptop & Mobile Browser Friendly:**
  - Responsive web UI + mobile touch keybar (`Ctrl`, `Alt`, `Tab`, `Esc`, arrow keys, paste helper).
  - **Terminal mode** (`xterm.js` over WebSocket/SSH) for ultra-low RAM, CPU, and bandwidth on old laptops/phones.
  - **Desktop mode** (`KasmVNC` or `noVNC`) with adaptive quality/scaling for GUI tools.
- **Strong Multi-Tenant Isolation:** Hardware virtualization (KVM) for every tier so one user cannot escape to the host or affect another user.

### Non-Goals
- Direct access to the **user's local physical hardware** (internal laptop Wi-Fi monitor mode, local Bluetooth, local USB adapters, local disk partitioning). A browser cannot safely expose raw local hardware.
- Running full Kali/Parrot locally in WebAssembly inside the phone/laptop browser.
- Keeping **both** OSes running or suspended in RAM simultaneously per user (explicitly rejected in favor of true stop-and-boot switching).
- Building custom vulnerable CTF curriculum content beyond a small starter set of safe practice targets in Phase 1.

### Anti-Goals (Failure even if it technically works)
- Allowing anonymous or unverified free users to launch outbound network attacks from platform servers.
- Deploying the open-internet Paid tier on a cloud provider whose Acceptable Use Policy forbids authorized security testing, or without abuse logging / kill switches / takedown handling.
- Mixing user data across accounts or leaving a shared `/home` disk mounted to two VMs simultaneously (corruption risk).
- Shipping a desktop-only web UI that is unusable on a small phone screen or slow 3G/4G link.
- Quietly accessing private user files/sessions as Admin without clear policy disclosure; Admin visibility focuses on infrastructure health, KYC/tier state, flow logs, and abuse response.

---

## 3. Hard Constraints

1. **Hosting requirement:** Pure serverless/static platforms (e.g. Vercel alone) cannot run Kali/Parrot KVM VMs. The **web portal** can be hosted anywhere, but the **VM hypervisor node(s)** must be Linux bare-metal or nested-KVM servers. For the Paid open-internet tier, the hosting provider must explicitly permit authorized security testing/pentest workstations.
2. **RAM / cost reality:** A full desktop VM needs ~1.5–2 GB RAM while active (terminal-only boot needs ~512–768 MB). Free tier requires strict session timeouts, idle auto-stop, and concurrency caps.
3. **Legal / compliance baseline (Paid tier):** Upfront payment, KYC identity verification, explicit signed Terms/AUP, egress flow logging (destination IP/port/timestamp/bytes/user ID), rate limiting, working `abuse@` contact, and automated/manual kill switch.
4. **Linux dual-boot disk physics:** A shared `ext4` disk must **never** be attached read-write to two VMs at once. OS switching must wait for clean shutdown (or timed force-stop + `fsck` recovery on boot).

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **1. Unified VM Engine (KVM / Proxmox + Custom Portal)** | Every user (Free, Paid, Admin) runs real KVM VMs with thin-provisioned Kali/Parrot overlays and one shared persistent `/home` data disk. Network bridges enforce Free (isolated lab) vs. Paid/Admin (logged open internet). | **Pros:** One backend to build/maintain; strongest kernel-level isolation for all tiers; authentic dual boot.<br>**Cons:** Needs KVM bare-metal servers; higher RAM per free user (mitigated via terminal-only default & idle auto-stop). | **Selected** |
| **2. Split Engine (Containers for Free + KVM VMs for Paid/Admin)** | Docker/Podman containers for free lab users; KVM VMs for Paid/Admin. | **Pros:** 3–5× more concurrent free users per server; faster free-tier boot.<br>**Cons:** Two orchestration stacks to build/secure; shared kernel increases container-escape risk for untrusted free users. | Deferred (possible future optimization if free traffic explodes) |
| **3. Ready-Made Streaming Core (Kasm Workspaces + Custom Wrapper)** | Wrap Kasm Workspaces with custom GRUB UI, billing, and KYC. | **Pros:** Fast polished streaming out of the box.<br>**Cons:** Hard to adapt to true dual-boot disk swapping; Community Edition limits commercial SaaS scaling. | Rejected |

---

## 5. High-Level Architecture (Approach 1)

```mermaid
flowchart LR
    Client["Laptop / Mobile Browser"]
    Portal["Web Portal + API + Admin UI\n(Next.js + Postgres)"]
    Stream["Streaming Gateway\n(WS Proxy: xterm.js + KasmVNC/noVNC)"]
    Orch["VM Orchestrator Service\n(Proxmox VE API / libvirt)"]
    FreeNet["Isolated Lab Bridge (VLAN 10)\nNo Outbound Attacks"]
    PaidNet["Authorized Egress Bridge (VLAN 20)\nRate-Limited + Flow Logs + Kill Switch"]
    Targets["Built-in Vulnerable\nPractice Targets"]
    Storage["Thin Storage (ZFS / LVM-thin / qcow2)\nBase Kali + Base Parrot + Per-User /home"]

    Client -->|"HTTPS"| Portal
    Client -->|"WSS (short-lived token)"| Stream
    Portal -->|"Auth, Boot, Switch, Admin"| Orch
    Orch --> FreeNet
    Orch --> PaidNet
    Orch --> Storage
    FreeNet --> Targets
    Stream -->|"Private Mgmt VLAN"| FreeNet
    Stream -->|"Private Mgmt VLAN"| PaidNet
```

### Major Components

1. **Web Portal & API (Control Plane)**
   - User auth (email/password + OAuth optional), session management, role/tier enforcement (`free`, `paid_verified`, `admin`).
   - GRUB-style boot screen showing user tier badge, active OS state, persistent storage usage, and mode toggle (`Terminal` / `Desktop`).
   - Responsive toolbar inside active session: `Switch OS`, `Reboot`, `Power Off`, `Switch Mode (Terminal/Desktop)`, `Upload/Download`, and mobile touch keybar.
   - Admin Console: user list, tier/role override, KYC approval status, active VMs (CPU/RAM/uptime/network profile), one-click **Stop / Suspend / Kill Network**, abuse alerts & egress log viewer, global free-tier concurrency cap.

2. **VM Orchestrator Service (Hypervisor Layer)**
   - Thin internal API wrapping **Proxmox VE API** (builder call: Proxmox recommended over raw libvirt for faster MVP setup, ZFS thin clones, built-in snapshot/firewall APIs, and web debug console).
   - Manages golden read-only templates:
     - `kali-base` (Kali Linux, matching UID/GID `1000`, pre-configured SSH + KasmVNC/XFCE)
     - `parrot-base` (Parrot OS, matching UID/GID `1000`, pre-configured SSH + KasmVNC/MATE or XFCE)
   - Per-user resources:
     - Thin-cloned Kali root disk overlay (`user-<id>-kali`)
     - Thin-cloned Parrot root disk overlay (`user-<id>-parrot`)
     - **One shared persistent data disk** (`user-<id>-shared`, `ext4`) attached **exclusively** to whichever OS VM is currently active.
     - State machine with per-user mutex lock: `STOPPED` → `BOOTING_KALI` → `RUNNING_KALI` → `SWITCHING_TO_PARROT` → `RUNNING_PARROT` (plus `ERROR` / `LOCKED` recovery).

3. **Shared `/home` Strategy (Avoiding Dual-Boot Dotfile Clashes)**
   - **Builder call:** Mount the shared disk at `/mnt/shared` (or `/home/labuser/shared`) and bind-mount/symlink shared user folders (`Documents`, `Downloads`, `Projects`, `Tools`, `Wordlists`, `Notes`, `Workspace`) plus matching `uid=1000`/`gid=1000` permissions in both Kali and Parrot. Keep OS-specific desktop configs (`.config`, `.local`, panel layouts) local to each OS root disk so switching between Kali XFCE and Parrot MATE/XFCE never corrupts desktop panels or themes.
   - Run automatic `fsck -p` check inside guest init if the previous shutdown was unclean.

4. **Browser Streaming Gateway**
   - Authenticates every WebSocket upgrade using short-lived, single-session JWT signed by the Control Plane (never exposes raw VNC/SSH ports to the public internet).
   - **Terminal Mode (default on mobile & recommended for weak laptops):** `xterm.js` ↔ WebSocket proxy ↔ SSH/PTY inside VM management interface. Minimal CPU/RAM/data usage; works on almost any browser.
   - **Desktop Mode:** `KasmVNC` (preferred for smooth compression/mobile scaling) or `noVNC` proxied over WSS. Supports dynamic resize, clipboard bridge, and optional reduced color/FPS preset for slow links.
   - Guest VM starts headless (no desktop server running) when booted in **Terminal Mode** on Free tier to save RAM, starting the GUI display server only when **Desktop Mode** is requested (or booted directly with GUI on Paid/Admin tiers).

5. **Network Isolation & Abuse Controls**
   - **Management VLAN (Private):** Reached only by the Streaming Gateway and Orchestrator (SSH/VNC/agent). Blocked from user-to-user traffic via VM firewall (`nftables`/Proxmox FW).
   - **Free Lab Bridge (VLAN 10):**
     - **Default deny** outbound to the public internet.
     - Allows access to the isolated lab subnet containing starter vulnerable practice targets (e.g., DVWA / Juice Shop / Metasploitable-style lab targets, isolated per user or read-only/resettable).
     - Optional cached read-only internal package/doc mirror if desired later; no raw outbound scanning.
   - **Paid Verified & Admin Bridge (VLAN 20):**
     - Requires `tier = paid_verified` (KYC passed + active subscription/credits) **or** `role = admin`.
     - Routed through a dedicated egress gateway enforcing:
       - Per-VM rate/bandwidth caps and connection-count limits (`conntrack` / `tc` / `nftables`) to contain accidental or malicious floods.
       - Blocked abusive local/RFC1918/metadata/management destinations (never able to reach hypervisor, DB, other users' VMs, or cloud metadata endpoints).
       - Outbound flow logging (user ID, VM ID, timestamp, src/dst IP, dst port, protocol, bytes).
       - Instant **network kill switch** (drops egress immediately from Admin Console or automated abuse threshold trigger).

---

## 6. Data Model Sketch (PostgreSQL)

- `users`: `id`, `email`, `password_hash` / oauth ref, `role` (`user` | `admin`), `tier` (`free` | `paid`), `kyc_status` (`none` | `pending` | `verified` | `rejected`), `aup_accepted_at`, `created_at`
- `dual_boot_profiles`: `user_id`, `vmid_kali`, `vmid_parrot`, `shared_volume_id`, `active_os` (`none` | `kali` | `parrot`), `state` (state machine enum), `last_mode` (`terminal` | `desktop`), `disk_quota_gb`, `lock_updated_at`
- `sessions`: `id`, `user_id`, `os`, `mode`, `network_profile` (`lab` | `egress`), `started_at`, `last_heartbeat_at`, `ended_at`, `stop_reason` (`user` | `switch` | `idle` | `admin_kill` | `quota`)
- `egress_logs` (or external log store/ClickHouse/Loki later): `ts`, `user_id`, `vmid`, `src_ip`, `dst_ip`, `dst_port`, `proto`, `bytes`
- `admin_audit_logs`: `id`, `admin_id`, `action`, `target_user_id`, `reason`, `ts`
- `subscriptions` / `credits` (Phase 2): `user_id`, `provider`, `plan`, `status`, `period_end`, `minutes_balance`

---

## 7. Phased Rollout Plan

Because this is a full platform, building it in **two clear phases** prevents getting stuck before anything works:

### Phase 0 — Static Interactive Preview on GitHub Pages (Implemented)
- Zero-dependency static frontend in `site/` hosted via GitHub Actions on `*.github.io`.
- Interactive GRUB dual-boot menu, stop-detach-attach-boot sequence simulation, shared client-side virtual filesystem (`~/shared`) persisting between Kali and Parrot, mobile touch keybar, Terminal/Desktop mode switcher, Admin Console preview, and configurable Backend API URL drawer.
- Clearly labeled **Preview Mode** because GitHub Pages hosts static files only (no real VMs, auth DB, or network scanning).

### Phase 1 — Core MVP (Working Dual-Boot Platform on Isolated Lab Network)
1. **Web Portal + Auth + RBAC:** Sign-up/sign-in, GRUB dual-boot UI, mobile-responsive layout + touch toolbar, Admin Console (manage users, tiers, force-stop/kill switch).
2. **Hypervisor Orchestrator (Proxmox/KVM):** Golden Kali & Parrot templates, thin cloning, mutex-protected true dual-boot `/home` disk swap, boot/reboot/stop, idle auto-stop.
3. **Browser Streaming Gateway:** Token-gated WSS proxy for **Terminal mode** (`xterm.js`) and **Desktop mode** (`KasmVNC`/`noVNC`).
4. **Isolated Lab Network:** VLAN 10 free lab bridge + 2–3 starter safe vulnerable practice targets.
5. **Admin Dual-Access Path:** Admin can already toggle between Lab network and Egress network profile (once connected to an approved host), proving the dual-network plumbing before opening Paid access to the public.

### Phase 2 — Commercialization & Public Authorized Egress
1. **Billing & Quotas:** Payment processor (e.g., Stripe/Razorpay) + hourly/monthly plans + usage metering.
2. **KYC & AUP Gate:** Identity verification provider (e.g., Stripe Identity / Persona) + recorded Terms/AUP acceptance before unlocking VLAN 20.
3. **Egress Monitoring & Abuse Pipeline:** Flow logging (`nflog`/NetFlow/Conntrack exporter), automated spike/flood alerts, abuse email workflow, instant kill switch automation.
4. **Hardening & Scale:** Multi-node hypervisor scheduling, user backup/reset ("Factory reset OS while keeping `/home`"), optional container offload for free tier if demand outgrows KVM RAM.

---

## 8. Key Failure Modes & Safeguards

| Failure Mode | Safeguard |
|---|---|
| Double-attach of shared `/home` disk | Per-user orchestrator DB lock + confirm VM `stopped` via hypervisor before detach/attach. |
| OS hangs during reboot/switch | Graceful ACPI shutdown timeout (e.g., 20 s), then forced stop + `fsck -p` on next boot. |
| User runs out of RAM/CPU or fork-bombs VM | Hard KVM cgroup/CPU/RAM limits per VM; never affects host or neighboring VMs. |
| Free user stays connected 24/7 wasting RAM | Idle heartbeat timeout (e.g., 15–30 min) + max session length + global concurrency queue. |
| Browser loses connection mid-work | VM stays alive through brief disconnects (e.g., 5 min grace window) and reconnects cleanly on refresh. |
| Paid user triggers outbound abuse/DoS | Per-VM rate/connection limits + automated alert + one-click/auto egress kill switch + full audit logs. |
| Dotfile breakage between Kali & Parrot | Shared disk holds workspace/files (`Documents`, `Projects`, `Tools`, etc.); desktop dotfiles stay OS-local. |

---

## 9. Decisions Made vs. Builder Calls

### Decided by You
- Public multi-user website (anyone can sign in).
- Both **Kali Linux** and **Parrot OS** with full toolsets and root access inside the OS.
- Must work smoothly on **weakest laptops and mobile browsers**.
- **Hybrid access model:** Free tier (isolated lab) + Paid KYC-verified tier (authorized open internet) + **Admin** access to both.
- **True dual-boot switching:** Stop one OS, boot the other sharing persistent `/home`.
- **Approach 1:** Unified VM Engine (KVM / Proxmox + custom web portal).

### Proposed Defaults (Builder Calls — Adjust If Needed)
- **Proxmox VE API** as the KVM management layer (fastest to stand up with thin clones, ZFS/LVM-thin, and per-VM firewalls).
- **Web stack:** Next.js (TypeScript) + PostgreSQL + lightweight Node/Go orchestrator service.
- **Streaming:** `xterm.js` (Terminal mode) + `KasmVNC` (Desktop mode) behind a WSS token-gated gateway.
- **Shared disk mounting:** Mount shared disk separately and symlink/bind shared folders (`Documents`, `Projects`, `Tools`, `Wordlists`, `Downloads`) so Kali/Parrot desktop dotfiles never clash.
- **Free tier default boot:** Terminal mode by default (GUI on demand) to cut RAM usage per free user on launch.
- **Free-tier practice targets:** Isolated **per user** inside a private subnet (lightweight containers) so one user cannot disrupt or pivot into another user's lab.
- **Free-tier internet:** Strictly blocked in Phase 1 (pre-baked Kali/Parrot images + manual portal file upload; optional cached apt mirror deferred).
- **Data & log retention:** Free `/home` auto-purges after 30 days inactive; Paid `/home` encrypted at rest with backups while subscribed (30-day grace freeze after lapse). Egress logs live in an append-only external store (not Postgres) with 90-day+ retention adjustable for local law.
- **Signup protection:** Email verification / OAuth + rate limits + Admin waitlist toggle in Phase 1.
- **Phased delivery:** Build Phase 0 (static preview + blueprint), then Phase 1 (Core MVP + isolated lab + admin controls), then Phase 2 (public KYC/billing/open-internet egress).

---

## 10. Open Items Left to the Builder (for Phase 1/2 Planning)
- Exact hosting provider selection for bare-metal KVM node(s) (must explicitly approve authorized security testing before enabling Phase 2 public egress).
- Exact KYC & payment vendor choice based on target country/region (e.g., Stripe + Stripe Identity vs. Razorpay + regional KYC).
- Exact starter RAM/vCPU/disk quota numbers and free-tier concurrency cap based on initial server hardware budget.
- Specific starter vulnerable target images bundled into VLAN 10.
- Privacy/disclosure wording in Terms of Service explaining what egress metadata is logged and under what conditions Admin may suspend or inspect infrastructure state.
