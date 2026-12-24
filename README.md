# DualBoot Cloud

A multi-user cloud platform blueprint and **interactive browser preview** for running **Kali Linux** and **Parrot OS** with a **true dual-boot workflow** (stop one OS, detach shared persistent storage, attach and boot the other) from **weak laptops and mobile browsers**.

> **Important:** GitHub Pages hosts **static files only** (HTML, CSS, JS). The live site on `*.github.io` is an **interactive frontend preview** with a simulated shared filesystem across Kali & Parrot, true reboot-style OS switching simulation, mobile touch controls, tier switching, and an Admin console preview. Real Kali/Parrot VMs, authentication, KYC, billing, and WebSocket streaming require a separate **Linux KVM / Proxmox VE server** following the architecture in [`docs/`](docs/).

---

## Live Preview Features (Static GitHub Pages)

- **GRUB-Style Dual-Boot Menu:** Switch between **Kali Linux (Rolling)** and **Parrot OS (Security)** with keyboard arrows or touch cards.
- **True Dual-Boot Persistence Simulation:** Create or edit files in `~/shared` inside Kali, click **Switch OS → Parrot OS** (runs the stop → unmount → detach → verify → attach → boot sequence), and see the exact same files inside Parrot.
- **Mobile & Weak-Laptop Ready:** Pure HTML/CSS/JS (< 60 KB, zero heavy framework runtime), responsive down to 360px phones, plus a **Terminal Mode** with a touch keybar (`ESC`, `TAB`, `CTRL`, `ALT`, arrows, symbols) and a lightweight **Desktop Mode** preview.
- **Role / Tier Explorer:** Try **Free Lab (VLAN 10)**, **Verified Paid (VLAN 20)**, and **Admin (Owner — access to both networks)** flows.
- **Admin Console Preview:** Manage mock users, tiers, KYC approvals, global waitlist toggle, one-click network kill switch, force-stop controls, and audit log viewer.
- **Backend Ready:** Includes a configurable **Backend API URL** drawer (`Settings`) and a documented REST + WebSocket contract in [`docs/api-contract.md`](docs/api-contract.md).

---

## Project Structure

```text
dualboot-cloud/
├── .github/workflows/deploy-pages.yml   # Auto-deploys site/ to GitHub Pages
├── site/                                # Zero-dependency static web app
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── docs/
    ├── superpowers/specs/
    │   └── 2026-12-24-dualboot-cloud-design.md   # Full approved architecture spec
    ├── proxmox-setup.md                 # Hypervisor, ZFS thin clones, VLANs, firewalls
    └── api-contract.md                  # Control Plane REST & WSS streaming contract
```

---

## Local Preview

Open `site/index.html` directly in any browser, or run a tiny local server:

```bash
cd site
python -m http.server 8080
# Visit http://localhost:8080
```

---

## Next Step: Connecting a Real KVM/Proxmox Backend

1. Follow [`docs/proxmox-setup.md`](docs/proxmox-setup.md) on a KVM-capable Linux bare-metal server whose hosting provider explicitly approves authorized security testing (if enabling the Paid open-internet tier).
2. Implement or deploy the control plane API & WSS streaming gateway matching [`docs/api-contract.md`](docs/api-contract.md).
3. Open **Backend Settings** inside the web app and point it at your API URL.
