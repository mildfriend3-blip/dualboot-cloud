# DualBoot Cloud

Authentic **Kali Linux (XFCE 4.20 / Kali-Dark)** and **Parrot OS (MATE 1.26 / Parrot Security)** dual-boot browser workspace backed by **real Supabase Auth & PostgreSQL (with strict Row Level Security)**—designed for low-end laptops and mobile browsers.

> **Important Reality Check:** GitHub Pages serves **static files only**, and neither **Supabase**, **MongoDB Atlas**, nor **Auth0** can execute Linux kernel binaries, VirtualBox, or real network scans (`nmap`, `msfconsole`, `sqlmap`, `apt`, `airmon-ng`). To run real network scans and 100% live Kali/Parrot kernels, connect this frontend to a **real Linux KVM / Proxmox VE server** via `Settings → Live KVM / Proxmox WSS Terminal Gateway URL` using [`docs/proxmox-setup.md`](docs/proxmox-setup.md).

---

## What Is Real Right Now

- **Real Authentication (Zero Fake Login):** Live **Supabase Auth** (`Sign In`, `Create Account`, `Reset Password`, session refresh, sign-out) connected to project `bouylybhujtcbyspooqm`.
- **Real Cloud Database (`supabase/migrations/`):**
  - `public.profiles` — real roles (`user` | `admin`), tiers (`free` | `paid`), `kyc_status`, `network_killed`, `active_os`, `last_mode`.
  - `public.shared_fs` — real per-user persistent `~/shared` filesystem synced across devices **and** across **Kali Linux ↔ Parrot OS** dual-boot switches.
  - `public.vm_sessions` — real boot, switch, and power-off history.
  - `public.app_settings` & `public.audit_logs` — real Admin waitlist toggle and audit trail.
  - Strict **Row Level Security (RLS)** prevents normal users from escalating `role`, `tier`, `kyc_status`, or `network_killed`.
- **Authentic Non-Neon OS Replicas:**
  - **LightDM** dark slate login greeter
  - Classic black-and-white **GNU GRUB 2.12** bootloader (`↑`/`↓` + `Enter`, or tap)
  - **Kali Linux (XFCE 4.20 / Kali-Dark):** top panel, Kali Menu, workspaces, **QTerminal** (`┌──(labuser㉿kali)-[~/shared]`), **Thunar**, **Mousepad**, **Task Manager**
  - **Parrot OS (MATE 1.26):** top + bottom panels, `Applications / Places / System`, **MATE Terminal** (`┌─[labuser@parrot]─[~/shared]`), **Caja**, **Pluma**, **System Monitor**
  - **Mobile / Weak-PC Ready:** Fullscreen TTY mode, mobile touch keybar (`ESC`, `TAB`, `CTRL`, `ALT`, arrows, pipes, `PASTE`), auto-maximized windows on narrow screens.
- **POSIX Shell Emulator:** Pipes (`|`), redirects (`>`/`>>`), `ls -l`, `cd`, `pwd`, `cat`, `echo`, `mkdir -p`, `touch`, `cp`, `mv`, `rm -r`, `grep -in`, `head`, `tail`, `wc`, `find`, `tree`, `nano`/`edit`, `neofetch`, `env`, `export`, `history`, `switch`, `reboot`, `poweroff`, and `connect` (for attaching a live KVM WebSocket shell).

---

## Promoting Your Own Account to Admin

Sign up with your real email on the live site first, then run this once in the Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin', tier = 'paid', kyc_status = 'verified'
where email = 'YOUR_REAL_EMAIL_HERE';
```

*(Optionally, you can also configure your **Auth0 Domain + SPA Client ID** or a **Live KVM / Proxmox WSS Gateway** inside `Settings`.)*

---

## Repository Layout

```text
dualboot-cloud/
├── .github/workflows/deploy-pages.yml
├── site/                                        # Zero-dependency frontend (GitHub Pages)
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── supabase/migrations/
│   └── 20261224000001_dualboot_cloud.sql        # Real tables, triggers & RLS policies
└── docs/
    ├── proxmox-setup.md                         # KVM/Proxmox hypervisor + VLAN firewall setup
    ├── api-contract.md                          # REST & WSS streaming gateway contract
    └── superpowers/specs/
        └── 2026-12-24-dualboot-cloud-design.md  # Full architecture spec
```
