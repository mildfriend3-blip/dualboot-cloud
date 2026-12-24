# Running Real Kali Linux & Parrot OS Tools (`nslookup`, `gobuster`, `theHarvester`, `nmap`)

A static website on GitHub Pages **cannot** run Linux binaries or raw network scans—VirtualBox works because it uses your own computer's CPU, RAM, Linux kernel, and network card.

To run the **exact real Kali Linux and Parrot OS tools** with a shared `/home/labuser/shared` folder:

## Option 1 — Quick Docker Lab (PC / WSL2 / VPS)

```bash
cd deploy
docker compose up -d
```

Wait ~1–2 minutes on first boot while packages install (`dnsutils`, `gobuster`, `theharvester`, `nmap`). Then jump into either real OS:

```bash
# Enter real Kali Linux
docker exec -it dualboot-kali bash
nslookup example.com
gobuster --help
theHarvester --help

# Enter real Parrot OS (same shared ~/shared folder!)
docker exec -it dualboot-parrot bash
ls /home/labuser/shared
```

## Option 2 — Multi-User Public Website (Production)

For public multi-user browser access on weak laptops and phones, deploy **Proxmox VE / KVM** following [`docs/proxmox-setup.md`](../docs/proxmox-setup.md) so every user gets an isolated VM (VLAN 10 Free Lab or VLAN 20 Paid KYC-verified authorized egress) streamed via `xterm.js` / `KasmVNC` through [`backend/`](../backend).
