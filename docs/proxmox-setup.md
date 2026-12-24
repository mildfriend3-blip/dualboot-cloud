# Proxmox VE / KVM Backend Setup Blueprint

This guide outlines how to deploy the **Phase 1 & Phase 2** hypervisor backend described in the [design spec](superpowers/specs/2026-12-24-dualboot-cloud-design.md).

> **Safety & Compliance Note:** Only enable the **Paid / Authorized Egress (VLAN 20)** bridge on a hosting provider whose Acceptable Use Policy explicitly permits authorized security testing, after implementing KYC verification, signed Terms/AUP, egress flow logging, rate limiting, and instant kill switches.

---

## 1. Host Requirements (Phase 1 Single-Node Starter)

- **Server:** Dedicated bare-metal Linux host (or nested-KVM enabled server) running **Proxmox VE 8.x**
- **CPU:** 8+ cores / 16+ threads (hardware VT-x / AMD-V required)
- **RAM:** 32–64 GB ECC (supports ~10–25 active desktop VMs or ~30–60 terminal-only VMs with overcommit safeguards)
- **Storage:** 2× NVMe SSDs in **ZFS mirror** for thin-provisioned clones and fast VM switching
- **Networking:**
  - `vmbr0` — Public/WAN interface (host SSH restricted, Proxmox UI behind VPN/allowlist)
  - `vmbr10` — **VLAN 10 (Free Lab Bridge):** No default route to the public internet. Routes only to per-user isolated lab subnets / starter vulnerable target containers.
  - `vmbr20` — **VLAN 20 (Authorized Egress Bridge):** Routed through a dedicated egress firewall VM/namespace with `nftables`, `tc` bandwidth caps, `conntrack` limits, and flow logging.
  - `vmbr99` — **Private Management Bridge:** Accessible *only* by the Streaming Gateway and Orchestrator API (SSH + KasmVNC/noVNC ports).

---

## 2. Golden Base Templates

Create two read-only ZFS-backed VM templates once:

1. **`9001` — `kali-base`**
   - Kali Linux Rolling, cloud-init enabled, QEMU guest agent installed (`qemu-guest-agent`).
   - Dedicated non-root user `labuser` with **`uid=1000`, `gid=1000`** (passwordless sudo or user-managed root inside VM).
   - `openssh-server` bound to management IP (`vmbr99`).
   - `XFCE` + `KasmVNC` (configured **disabled on boot** for Terminal-only free tier; started on demand).
2. **`9002` — `parrot-base`**
   - Parrot OS Security Edition, cloud-init enabled, `qemu-guest-agent` installed.
   - Matching user `labuser` with **`uid=1000`, `gid=1000`**.
   - `openssh-server` bound to management IP (`vmbr99`).
   - `MATE` or `XFCE` + `KasmVNC` (started on demand).

### Shared Persistent Disk Mounting

Both templates mount the attached VirtIO data disk (`/dev/disk/by-id/virtio-shared` or label `DUALBOOT_SHARED`) via `/etc/fstab` (with `nofail` and `fsck` pass `2`):

```fstab
LABEL=DUALBOOT_SHARED /mnt/shared ext4 defaults,nofail,noatime 0 2
```

First-boot script creates symlinks inside `/home/labuser/` pointing to `/mnt/shared/`:
- `Documents`, `Downloads`, `Projects`, `Tools`, `Wordlists`, `Notes`

Desktop dotfiles (`.config`, `.local`) remain on each OS's own root overlay so XFCE and MATE never corrupt each other's panels or themes.

---

## 3. True Dual-Boot Switching Sequence (Orchestrator)

Per user mutex lock in PostgreSQL (`dual_boot_profiles.lock_updated_at`):

1. Verify user lock acquired (`state` → `SWITCHING_TO_<TARGET>`).
2. Send graceful ACPI shutdown (`POST /nodes/{node}/qemu/{active_vmid}/status/shutdown`).
3. Poll VM status every 1 s up to **20 s**. If still running, force stop (`status/stop`).
4. Confirm active VM status is strictly `stopped`.
5. Detach `scsi1` (the shared `user-<id>-shared` volume) from the stopped VM (`PUT /qemu/{active_vmid}/config` with `delete: scsi1`).
6. Attach the exact same volume to the target VM (`PUT /qemu/{target_vmid}/config` with `scsi1: local-zfs:vm-<id>-shared,discard=on`).
7. Set network interface bridge according to user tier/admin override (`vmbr10` for Free Lab, `vmbr20` for Paid Verified / Admin Egress).
8. Start target VM (`POST /nodes/{node}/qemu/{target_vmid}/status/start`).
9. Wait for QEMU guest agent / SSH healthcheck on `vmbr99`.
10. Update `active_os`, `state = RUNNING_<TARGET>`, release lock, and issue short-lived WSS streaming token.

---

## 4. Network & Abuse Firewall Rules (Skeleton)

- Block **all** traffic from `vmbr10` and `vmbr20` to:
  - RFC1918 host/management networks (except explicit lab target subnet on `vmbr10`)
  - Proxmox API (`:8006`), PostgreSQL (`:5432`), cloud metadata (`169.254.169.254`)
  - Other user VMs (enable Proxmox VM-level firewall isolation + bridge isolation)
- On `vmbr20` (Paid Verified & Admin Egress):
  - Enforce per-VM rate limiting (`tc` HTB + `nftables` `ct count` & SYN rate limit)
  - Export flow logs (`nflog` / `softflowd` / `conntrack`) with `user_id`, `vmid`, `src_ip`, `src_port`, `dst_ip`, `dst_port`, `proto`, `bytes`, `timestamp` to an append-only external store
  - Instant kill switch: drop all egress matching VM MAC/IP via `nftables` set (`add element inet filter killed_vms { <vm_ip> }`)

---

## 5. Streaming Gateway (Weak Laptop & Mobile Optimization)

- Reverse proxy (`Caddy` / `Nginx` / Go WS Gateway) terminating TLS (`wss://`).
- Validates short-lived single-session JWT signed by the Control Plane API.
- **Terminal Mode:** Bridges WebSocket directly to VM SSH PTY (`xterm.js` frontend). Typical bandwidth: **< 5 KB/s**.
- **Desktop Mode:** Bridges WebSocket to VM KasmVNC/noVNC listener with dynamic resolution resize and quality presets (`Low`, `Balanced`, `Sharp`).
