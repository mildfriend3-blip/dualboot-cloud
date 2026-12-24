(() => {
  "use strict";

  const STORAGE_KEY = "dualboot_cloud_preview_v1";
  const REPO_URL = "https://github.com/mildfriend3-blip/dualboot-cloud";

  const OS_META = {
    kali: {
      id: "kali",
      name: "Kali Linux",
      fullName: "Kali Linux Rolling (2026.x)",
      desktopEnv: "XFCE 4.20",
      kernel: "6.11.2-kali-amd64",
      vmid: "vm-101-kali",
      host: "kali-cloud",
      pillClass: "pill-kali",
      btnClass: "btn-kali",
      osRelease:
        'PRETTY_NAME="Kali GNU/Linux Rolling"\nNAME="Kali GNU/Linux"\nID=kali\nID_LIKE=debian\nHOME_URL="https://www.kali.org/"',
      tools: [
        ["Recon", ["nmap", "amass", "subfinder", "whois", "theHarvester"]],
        ["Web", ["burpsuite", "ffuf", "gobuster", "sqlmap", "nikto"]],
        ["Exploit", ["msfconsole", "searchsploit", "impacket", "evil-winrm"]],
        ["Passwords", ["hashcat", "john", "hydra", "medusa"]],
        ["Network", ["wireshark", "tcpdump", "netcat", "responder"]],
      ],
    },
    parrot: {
      id: "parrot",
      name: "Parrot OS",
      fullName: "Parrot Security Edition 6.x",
      desktopEnv: "MATE / XFCE",
      kernel: "6.11.5-parrot1-amd64",
      vmid: "vm-102-parrot",
      host: "parrot-cloud",
      pillClass: "pill-parrot",
      btnClass: "btn-parrot",
      osRelease:
        'PRETTY_NAME="Parrot OS 6.x (Security)"\nNAME="Parrot OS"\nID=parrot\nID_LIKE=debian\nHOME_URL="https://www.parrotsec.org/"',
      tools: [
        ["Recon", ["nmap", "maltego", "dnsenum", "recon-ng", "dmitry"]],
        ["Web", ["burpsuite", "owasp-zap", "sqlmap", "wfuzz", "whatweb"]],
        ["Exploit", ["msfconsole", "beef-xss", "routersploit", "commix"]],
        ["Privacy", ["anonsurf", "tor", "onionshare", "proxychains"]],
        ["Forensics", ["autopsy", "binwalk", "volatility3", "exiftool"]],
      ],
    },
  };

  const TOOL_HINTS = new Set([
    "nmap",
    "msfconsole",
    "sqlmap",
    "burpsuite",
    "airmon-ng",
    "hydra",
    "hashcat",
    "john",
    "wireshark",
    "tcpdump",
    "gobuster",
    "ffuf",
    "nikto",
    "anonsurf",
    "searchsploit",
    "nc",
    "netcat",
    "curl",
    "wget",
    "apt",
    "ping",
  ]);

  function defaultState() {
    return {
      user: null, // { email, role: 'free'|'paid'|'admin' }
      apiUrl: "",
      selectedRole: "free",
      selectedOs: "kali",
      activeOs: null, // 'kali' | 'parrot' | null
      mode: "terminal", // 'terminal' | 'desktop'
      networkProfile: "lab", // 'lab' | 'egress'
      quality: "low",
      cwd: "/home/labuser/shared",
      cmdHistory: [],
      termLogs: [],
      waitlistEnabled: false,
      sharedFs: {
        "/home/labuser/shared": { type: "dir", children: ["Documents", "Downloads", "Notes", "Projects", "Tools", "Wordlists"] },
        "/home/labuser/shared/Documents": { type: "dir", children: ["welcome.txt"] },
        "/home/labuser/shared/Documents/welcome.txt": {
          type: "file",
          content:
            "Welcome to DualBoot Cloud (Shared Persistent Disk Preview)!\n\nFiles inside ~/shared persist when you switch between Kali Linux and Parrot OS.\nTry creating a file in Kali, clicking Switch OS -> Parrot OS, and reading it back!\n",
          updatedAt: "2026-12-24",
        },
        "/home/labuser/shared/Downloads": { type: "dir", children: [] },
        "/home/labuser/shared/Notes": { type: "dir", children: ["lab-checklist.md"] },
        "/home/labuser/shared/Notes/lab-checklist.md": {
          type: "file",
          content: "# Lab Notes\n- Shared disk mounted at /mnt/shared\n- OS dotfiles remain separate per OS root\n- Use Terminal Mode on weak laptops & phones\n",
          updatedAt: "2026-12-24",
        },
        "/home/labuser/shared/Projects": { type: "dir", children: [] },
        "/home/labuser/shared/Tools": { type: "dir", children: [] },
        "/home/labuser/shared/Wordlists": { type: "dir", children: ["mini-sample.txt"] },
        "/home/labuser/shared/Wordlists/mini-sample.txt": {
          type: "file",
          content: "admin\noperator\nbackup\nstaging\napi\n",
          updatedAt: "2026-12-24",
        },
      },
      adminUsers: [
        { id: "u-101", email: "alex.student@example.edu", tier: "free", kyc: "none", os: "kali", net: "lab", ramMb: 768, status: "running", killed: false },
        { id: "u-102", email: "priya.pentest@example.com", tier: "paid", kyc: "verified", os: "parrot", net: "egress", ramMb: 2048, status: "running", killed: false },
        { id: "u-103", email: "sam.bounty@example.com", tier: "paid", kyc: "pending", os: "none", net: "lab", ramMb: 0, status: "stopped", killed: false },
        { id: "u-104", email: "botcheck99@example.net", tier: "free", kyc: "none", os: "kali", net: "lab", ramMb: 1536, status: "running", killed: true },
      ],
      egressLogs: [
        { ts: "16:12:04", user: "priya.pentest", vlan: "VLAN 20", dst: "203.0.113.45", port: 443, proto: "TCP", bytes: "18.4 KB" },
        { ts: "16:13:19", user: "priya.pentest", vlan: "VLAN 20", dst: "198.51.100.12", port: 80, proto: "TCP", bytes: "4.1 KB" },
        { ts: "16:14:52", user: "admin", vlan: "VLAN 20", dst: "192.0.2.88", port: 22, proto: "TCP", bytes: "9.6 KB" },
        { ts: "16:15:08", user: "alex.student", vlan: "VLAN 10", dst: "10.10.20.11 (lab)", port: 80, proto: "TCP", bytes: "22.0 KB" },
      ],
      auditLogs: [
        { ts: "16:05:11", admin: "owner@admin", action: "SYSTEM_INIT", target: "all", detail: "Phase 0 preview initialized (VLAN 10 & VLAN 20 simulated)" },
        { ts: "16:10:40", admin: "owner@admin", action: "KILL_SWITCH", target: "botcheck99@example.net", detail: "Simulated rate-limit trigger on free lab sandbox" },
      ],
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();
  let view = "login"; // 'login' | 'boot' | 'session' | 'admin'
  let histCursor = -1;
  let ctrlArmed = false;
  let altArmed = false;
  let toastTimer = null;
  let currentModalPath = "/home/labuser/shared";
  let adminSearch = "";

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted browsing modes.
    }
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
  }

  function nowTime() {
    const d = new Date();
    return d.toTimeString().slice(0, 8);
  }

  function roleInfo(role) {
    if (role === "admin") return { label: "ADMIN (OWNER)", pill: "pill-admin", canEgress: true, canLab: true, isAdmin: true };
    if (role === "paid") return { label: "PAID • KYC VERIFIED", pill: "pill-parrot", canEgress: true, canLab: true, isAdmin: false };
    return { label: "FREE LAB", pill: "pill-lab", canEgress: false, canLab: true, isAdmin: false };
  }

  function allowedNetwork(requested) {
    const r = roleInfo(state.user?.role || "free");
    if (requested === "egress" && r.canEgress) return "egress";
    return "lab";
  }

  function pushTerm(text, cls = "") {
    state.termLogs.push({ text, cls });
    if (state.termLogs.length > 260) {
      state.termLogs = state.termLogs.slice(-260);
    }
    saveState();
  }

  function normalizePath(input) {
    const home = "/home/labuser/shared";
    if (!input || input === "~") return home;
    let p = input;
    if (p.startsWith("~/shared")) p = home + p.slice(8);
    else if (p.startsWith("~/")) p = home + "/" + p.slice(2);
    else if (!p.startsWith("/")) p = state.cwd + "/" + p;

    const parts = [];
    for (const seg of p.split("/")) {
      if (!seg || seg === ".") continue;
      if (seg === "..") parts.pop();
      else parts.push(seg);
    }
    const norm = "/" + parts.join("/");
    if (!norm.startsWith(home)) return home;
    return norm;
  }

  function displayPath(p) {
    const home = "/home/labuser/shared";
    if (p === home) return "~/shared";
    if (p.startsWith(home + "/")) return "~/shared" + p.slice(home.length);
    return p;
  }

  function addAudit(action, target, detail) {
    state.auditLogs.unshift({
      ts: nowTime(),
      admin: state.user?.email || "owner@admin",
      action,
      target,
      detail,
    });
    if (state.auditLogs.length > 60) state.auditLogs.length = 60;
    saveState();
  }

  function ensureDir(path) {
    if (state.sharedFs[path]?.type === "dir") return true;
    const parent = path.slice(0, path.lastIndexOf("/")) || "/";
    if (!state.sharedFs[parent] || state.sharedFs[parent].type !== "dir") return false;
    const name = path.slice(path.lastIndexOf("/") + 1);
    state.sharedFs[path] = { type: "dir", children: [] };
    if (!state.sharedFs[parent].children.includes(name)) {
      state.sharedFs[parent].children.push(name);
      state.sharedFs[parent].children.sort();
    }
    saveState();
    return true;
  }

  function writeFsFile(path, content, append = false) {
    const parent = path.slice(0, path.lastIndexOf("/"));
    if (!state.sharedFs[parent] || state.sharedFs[parent].type !== "dir") {
      return { ok: false, err: `No such directory: ${displayPath(parent)}` };
    }
    const name = path.slice(path.lastIndexOf("/") + 1);
    if (!name) return { ok: false, err: "Invalid filename" };
    if (state.sharedFs[path]?.type === "dir") {
      return { ok: false, err: `Is a directory: ${displayPath(path)}` };
    }
    const prev = append && state.sharedFs[path] ? state.sharedFs[path].content : "";
    state.sharedFs[path] = {
      type: "file",
      content: prev + content,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    if (!state.sharedFs[parent].children.includes(name)) {
      state.sharedFs[parent].children.push(name);
      state.sharedFs[parent].children.sort();
    }
    saveState();
    return { ok: true };
  }

  function deleteFsNode(path) {
    if (path === "/home/labuser/shared") return { ok: false, err: "Cannot remove root ~/shared directory." };
    const node = state.sharedFs[path];
    if (!node) return { ok: false, err: `No such file or directory: ${displayPath(path)}` };
    if (node.type === "dir" && node.children.length > 0) {
      return { ok: false, err: "Directory not empty." };
    }
    const parent = path.slice(0, path.lastIndexOf("/"));
    const name = path.slice(path.lastIndexOf("/") + 1);
    delete state.sharedFs[path];
    if (state.sharedFs[parent]) {
      state.sharedFs[parent].children = state.sharedFs[parent].children.filter((c) => c !== name);
    }
    saveState();
    return { ok: true };
  }

  function getSharedStats() {
    let files = 0;
    let bytes = 0;
    for (const [k, v] of Object.entries(state.sharedFs)) {
      if (v.type === "file") {
        files += 1;
        bytes += (v.content || "").length + k.length;
      }
    }
    return { files, kb: Math.max(1, Math.round((bytes / 1024) * 10) / 10) };
  }

  /* ---------------- Topbar ---------------- */
  function renderTopbar() {
    const actions = document.getElementById("topbarActions");
    if (!state.user) {
      actions.innerHTML = `
        <button class="btn btn-sm btn-ghost" type="button" data-action="open-arch">Architecture</button>
        <button class="btn btn-sm" type="button" data-action="open-settings">Backend URL</button>
      `;
      return;
    }
    const r = roleInfo(state.user.role);
    actions.innerHTML = `
      <span class="pill ${r.pill}">${esc(r.label)}</span>
      ${view !== "boot" ? `<button class="btn btn-sm btn-ghost" type="button" data-action="go-boot">Boot Menu</button>` : ""}
      ${r.isAdmin && view !== "admin" ? `<button class="btn btn-sm btn-admin" type="button" data-action="go-admin">Admin</button>` : ""}
      <button class="btn btn-sm btn-ghost" type="button" data-action="open-settings">Settings</button>
      <button class="btn btn-sm btn-ghost" type="button" data-action="logout">Sign Out</button>
    `;
  }

  /* ---------------- True Dual-Boot Sequence Overlay ---------------- */
  async function runBootSequence(targetOs, fromOs = null, requestedNet = state.networkProfile) {
    const overlay = document.getElementById("bootOverlay");
    const titleEl = document.getElementById("bootOverlayTitle");
    const badgeEl = document.getElementById("bootOverlayBadge");
    const preEl = document.getElementById("bootLogPre");
    const barEl = document.getElementById("bootProgressBar");

    const nextNet = allowedNetwork(requestedNet);
    const tMeta = OS_META[targetOs];
    const fMeta = fromOs ? OS_META[fromOs] : null;

    titleEl.textContent = fMeta
      ? `Switching: ${fMeta.name} → ${tMeta.name}`
      : `Booting ${tMeta.name}...`;
    badgeEl.className = `pill ${tMeta.pillClass}`;
    badgeEl.textContent = nextNet === "egress" ? "VLAN 20 • EGRESS" : "VLAN 10 • LAB";
    preEl.textContent = "";
    barEl.style.width = "4%";
    overlay.hidden = false;

    const steps = [];
    if (fMeta) {
      steps.push(
        `[orchestrator] Acquiring per-user mutex lock for ${state.user.email}...`,
        `[acpi] Sending graceful shutdown to ${fMeta.vmid}...`,
        `[guest] Syncing buffers & unmounting /mnt/shared (DUALBOOT_SHARED)...`,
        `[proxmox] Confirmed ${fMeta.vmid} status = stopped.`,
        `[storage] Detaching scsi1 (user-shared.qcow2) from ${fMeta.vmid}...`
      );
    } else {
      steps.push(`[orchestrator] Acquiring per-user mutex lock for ${state.user.email}...`);
    }

    steps.push(
      `[storage] Verifying ext4 clean flag on user-shared.qcow2... OK`,
      `[storage] Attaching user-shared.qcow2 → ${tMeta.vmid} (scsi1)...`,
      `[network] Assigning bridge ${nextNet === "egress" ? "vmbr20 (rate-limited + flow-logged)" : "vmbr10 (isolated lab subnet)"}...`,
      `[proxmox] Starting ${tMeta.vmid} (${tMeta.kernel})...`,
      `[guest] Mounted LABEL=DUALBOOT_SHARED at /mnt/shared & linked ~/shared.`,
      `[gateway] Issued short-lived WSS token (${state.mode.toUpperCase()} mode). Ready!`
    );

    for (let i = 0; i < steps.length; i++) {
      preEl.textContent += steps[i] + "\n";
      preEl.scrollTop = preEl.scrollHeight;
      barEl.style.width = `${Math.round(((i + 1) / steps.length) * 100)}%`;
      await new Promise((r) => setTimeout(r, 170));
    }

    await new Promise((r) => setTimeout(r, 220));
    overlay.hidden = true;

    state.activeOs = targetOs;
    state.selectedOs = targetOs;
    state.networkProfile = nextNet;
    state.cwd = "/home/labuser/shared";
    state.termLogs = [
      { text: `${tMeta.fullName} — ${nextNet === "egress" ? "Authorized Egress (VLAN 20)" : "Isolated Lab (VLAN 10)"}`, cls: targetOs },
      { text: "PREVIEW TERMINAL: Client-side simulation running on GitHub Pages. No real network scans run here.", cls: "warn" },
      { text: "Shared disk mounted at ~/shared — files persist across Kali ↔ Parrot switches! Type 'help' to begin.", cls: "dim" },
      { text: "", cls: "" },
    ];
    saveState();
    navigate("session");
    showToast(`${tMeta.name} booted (${nextNet === "egress" ? "VLAN 20" : "VLAN 10"})`);
  }

  /* ---------------- View Navigation ---------------- */
  function navigate(nextView) {
    view = nextView;
    const main = document.getElementById("mainView");
    main.classList.toggle("session-wide", view === "session");
    renderTopbar();

    if (view === "login") renderLogin(main);
    else if (view === "boot") renderBoot(main);
    else if (view === "session") renderSession(main);
    else if (view === "admin") renderAdmin(main);
  }

  /* ---------------- View 1: Login ---------------- */
  function renderLogin(main) {
    const apiBadge = state.apiUrl
      ? `<span class="pill pill-lab">Backend URL Configured</span>`
      : `<span class="pill pill-preview">Standalone Static Preview</span>`;

    main.innerHTML = `
      <section class="login-wrap">
        <div class="hero-card">
          <div class="row">
            <span class="pill pill-kali">KALI LINUX</span>
            <span class="pill pill-parrot">PARROT OS</span>
            ${apiBadge}
          </div>
          <h1 class="hero-title">True Dual-Boot Security Lab in Any Browser.</h1>
          <p class="hero-sub">
            Switch between <strong>Kali Linux</strong> and <strong>Parrot OS</strong> on a shared persistent disk—built to stay snappy on the weakest laptops and mobile browsers via remote KVM streaming.
          </p>
          <div class="notice">
            <span aria-hidden="true">&#9888;</span>
            <div>
              <strong>Static GitHub Pages Preview:</strong> GitHub Pages serves HTML/CSS/JS only and cannot host real VMs, databases, or outbound network access. This live preview demonstrates the dual-boot workflow, persistent shared files across OS switches, mobile touch keys, and Admin console. Connect a Proxmox/KVM backend using <a href="#arch" data-action="open-arch">the blueprint</a> when ready.
            </div>
          </div>
          <div class="feature-grid">
            <div class="feature-box">
              <strong>Stop-One-Boot-Other</strong>
              <span>True dual-boot switching with shared <code>~/shared</code> disk and separate OS dotfiles.</span>
            </div>
            <div class="feature-box">
              <strong>Weak PC &amp; Mobile First</strong>
              <span>Ultra-light Terminal Mode + touch keybar, plus adaptive Desktop Mode preview.</span>
            </div>
            <div class="feature-box">
              <strong>Hybrid Network Isolation</strong>
              <span>Free Lab (VLAN 10) isolated targets; Paid KYC (VLAN 20) logged egress; Admin accesses both.</span>
            </div>
            <div class="feature-box">
              <strong>Unified KVM Engine</strong>
              <span>Proxmox VE / libvirt thin clones, mutex locks, flow logs, and instant kill switches.</span>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="section-head">
            <h2>Explore Preview</h2>
            <button class="btn btn-sm btn-ghost" type="button" data-action="open-arch">View Docs</button>
          </div>
          <p class="muted" style="margin:0 0 8px;font-size:0.84rem;">Pick a demo role (no real account or password required):</p>
          <div class="tier-list" id="tierList">
            <button type="button" class="tier-card ${state.selectedRole === "free" ? "selected" : ""}" data-role="free">
              <div class="tier-top"><span>Free Lab User</span><span class="pill pill-lab">VLAN 10</span></div>
              <span class="tier-desc">Isolated private lab subnet with per-user practice targets. Terminal-first default.</span>
            </button>
            <button type="button" class="tier-card ${state.selectedRole === "paid" ? "selected" : ""}" data-role="paid">
              <div class="tier-top"><span>Paid • KYC Verified</span><span class="pill pill-parrot">VLAN 20</span></div>
              <span class="tier-desc">Authorized open-internet egress simulation (rate-limited, flow-logged, kill-switch protected).</span>
            </button>
            <button type="button" class="tier-card ${state.selectedRole === "admin" ? "selected" : ""}" data-role="admin">
              <div class="tier-top"><span>Admin (Owner)</span><span class="pill pill-admin">BOTH VLANS</span></div>
              <span class="tier-desc">Access both VLAN 10 Lab &amp; VLAN 20 Egress, plus user/KYC/kill-switch Admin Console.</span>
            </button>
          </div>
          <div class="field">
            <label for="loginEmail">Display Email (demo only, stored locally in browser)</label>
            <input id="loginEmail" class="input" type="email" placeholder="you@example.com" value="${esc(defaultEmailForRole(state.selectedRole))}" />
          </div>
          <button id="enterBtn" class="btn btn-primary" type="button" style="width:100%;">Enter Dual-Boot Menu →</button>
          <p class="muted" style="margin:10px 0 0;font-size:0.74rem;text-align:center;">
            Source &amp; Proxmox blueprint: <a href="${REPO_URL}" target="_blank" rel="noopener">github.com/mildfriend3-blip/dualboot-cloud</a>
          </p>
        </div>
      </section>
    `;

    main.querySelectorAll(".tier-card").forEach((card) => {
      card.addEventListener("click", () => {
        state.selectedRole = card.dataset.role;
        saveState();
        main.querySelectorAll(".tier-card").forEach((c) => c.classList.toggle("selected", c === card));
        document.getElementById("loginEmail").value = defaultEmailForRole(state.selectedRole);
      });
    });

    document.getElementById("enterBtn").addEventListener("click", () => {
      const email = (document.getElementById("loginEmail").value || "").trim() || defaultEmailForRole(state.selectedRole);
      state.user = { email, role: state.selectedRole };
      state.networkProfile = state.selectedRole === "paid" ? "egress" : "lab";
      saveState();
      navigate("boot");
    });
  }

  function defaultEmailForRole(role) {
    if (role === "admin") return "owner@dualboot.local";
    if (role === "paid") return "verified.pro@example.com";
    return "learner@example.com";
  }

  /* ---------------- View 2: GRUB Boot Menu ---------------- */
  function renderBoot(main) {
    const r = roleInfo(state.user.role);
    const fsStats = getSharedStats();

    main.innerHTML = `
      <section class="grub-shell" aria-label="Dual-Boot GRUB Menu">
        <div class="grub-head">
          <h1>GNU GRUB — DUALBOOT CLOUD v1.0</h1>
          <p>Signed in as <strong>${esc(state.user.email)}</strong> · Shared disk: ${fsStats.files} file(s), ${fsStats.kb} KB</p>
        </div>

        <div class="grub-menu" role="listbox" aria-label="Operating Systems">
          <button type="button" class="grub-entry ${state.selectedOs === "kali" ? "active" : ""}" data-os="kali" role="option" aria-selected="${state.selectedOs === "kali"}">
            <div class="grub-entry-main">
              <span class="grub-entry-title">${state.selectedOs === "kali" ? "* " : "  "}Kali Linux Rolling (6.11-kali-amd64)</span>
              <span class="grub-entry-sub">XFCE 4.20 / Terminal • Shared /mnt/shared → ~/shared • Full security toolkit</span>
            </div>
            <span class="pill pill-kali">${state.activeOs === "kali" ? "LAST ACTIVE" : "KVM"}</span>
          </button>

          <button type="button" class="grub-entry ${state.selectedOs === "parrot" ? "active" : ""}" data-os="parrot" role="option" aria-selected="${state.selectedOs === "parrot"}">
            <div class="grub-entry-main">
              <span class="grub-entry-title">${state.selectedOs === "parrot" ? "* " : "  "}Parrot OS Security 6.x (6.11-parrot1-amd64)</span>
              <span class="grub-entry-sub">MATE / Terminal • Shared /mnt/shared → ~/shared • Pentest, privacy &amp; forensics</span>
            </div>
            <span class="pill pill-parrot">${state.activeOs === "parrot" ? "LAST ACTIVE" : "KVM"}</span>
          </button>
        </div>

        <div class="grub-controls">
          <div>
            <div class="muted" style="font-family:var(--sans);font-size:0.75rem;margin-bottom:5px;font-weight:600;">Display Mode</div>
            <div class="segmented" role="group" aria-label="Display Mode">
              <button type="button" data-mode="terminal" class="${state.mode === "terminal" ? "active" : ""}">Terminal (Fastest)</button>
              <button type="button" data-mode="desktop" class="${state.mode === "desktop" ? "active" : ""}">Desktop (GUI)</button>
            </div>
          </div>

          <div>
            <div class="muted" style="font-family:var(--sans);font-size:0.75rem;margin-bottom:5px;font-weight:600;">Network Bridge</div>
            <div class="segmented" role="group" aria-label="Network Bridge">
              <button type="button" data-net="lab" class="${state.networkProfile === "lab" ? "active" : ""}">VLAN 10 • Lab</button>
              <button type="button" data-net="egress" class="${state.networkProfile === "egress" ? "active" : ""}" ${r.canEgress ? "" : "disabled title='Requires Paid KYC or Admin role'"}>VLAN 20 • Egress${r.canEgress ? "" : " 🔒"}</button>
            </div>
          </div>
        </div>

        <div class="row" style="justify-content:space-between;margin-bottom:12px;">
          <div class="row">
            <button type="button" class="btn btn-primary" id="bootSelectedBtn">Boot ${OS_META[state.selectedOs].name} →</button>
            <button type="button" class="btn btn-ghost" data-action="open-files">Manage Shared Files</button>
          </div>
          ${r.isAdmin ? `<button type="button" class="btn btn-admin" data-action="go-admin">Open Admin Console</button>` : ""}
        </div>

        <div class="grub-footer">
          <span>Use ↑ / ↓ keys or tap to select · Press Enter to boot</span>
          <span>True dual-boot: stops previous OS before moving shared disk</span>
        </div>
      </section>
    `;

    main.querySelectorAll(".grub-entry").forEach((entry) => {
      entry.addEventListener("click", () => {
        state.selectedOs = entry.dataset.os;
        saveState();
        renderBoot(main);
      });
      entry.addEventListener("dblclick", () => {
        runBootSequence(entry.dataset.os, state.activeOs, state.networkProfile);
      });
    });

    main.querySelectorAll("[data-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.mode;
        saveState();
        renderBoot(main);
      });
    });

    main.querySelectorAll("[data-net]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        state.networkProfile = allowedNetwork(btn.dataset.net);
        saveState();
        renderBoot(main);
      });
    });

    document.getElementById("bootSelectedBtn").addEventListener("click", () => {
      runBootSequence(state.selectedOs, state.activeOs, state.networkProfile);
    });
  }

  /* ---------------- View 3: Active Session (Terminal / Desktop) ---------------- */
  function renderSession(main) {
    const osId = state.activeOs || state.selectedOs || "kali";
    const meta = OS_META[osId];
    const otherId = osId === "kali" ? "parrot" : "kali";
    const otherMeta = OS_META[otherId];
    const netLabel = state.networkProfile === "egress" ? "VLAN 20 • EGRESS" : "VLAN 10 • LAB";
    const netPill = state.networkProfile === "egress" ? "pill-egress" : "pill-lab";

    main.innerHTML = `
      <div class="session-shell">
        <div class="session-bar">
          <div class="session-bar-group">
            <span class="pill ${meta.pillClass}">${esc(meta.name.toUpperCase())}</span>
            <span class="pill ${netPill}">${netLabel}</span>
          </div>
          <div class="session-bar-group">
            <button type="button" class="btn btn-sm ${state.mode === "terminal" ? meta.btnClass : "btn-ghost"}" data-session-mode="terminal">Terminal</button>
            <button type="button" class="btn btn-sm ${state.mode === "desktop" ? meta.btnClass : "btn-ghost"}" data-session-mode="desktop">Desktop</button>
            <button type="button" class="btn btn-sm" data-action="open-files">Files</button>
            <button type="button" class="btn btn-sm ${otherMeta.btnClass}" id="switchOsBtn">Switch → ${otherMeta.name}</button>
            <button type="button" class="btn btn-sm btn-ghost" id="rebootBtn">Reboot</button>
            <button type="button" class="btn btn-sm btn-danger" id="powerOffBtn">Off</button>
          </div>
        </div>
        <div id="sessionStage" style="flex:1;display:flex;flex-direction:column;min-height:0;"></div>
      </div>
    `;

    main.querySelectorAll("[data-session-mode]").forEach((b) => {
      b.addEventListener("click", () => {
        state.mode = b.dataset.sessionMode;
        saveState();
        renderSession(main);
      });
    });

    document.getElementById("switchOsBtn").addEventListener("click", () => {
      runBootSequence(otherId, osId, state.networkProfile);
    });

    document.getElementById("rebootBtn").addEventListener("click", () => {
      runBootSequence(osId, osId, state.networkProfile);
    });

    document.getElementById("powerOffBtn").addEventListener("click", () => {
      state.activeOs = null;
      saveState();
      showToast(`${meta.name} powered off cleanly. Shared disk detached.`);
      navigate("boot");
    });

    const stage = document.getElementById("sessionStage");
    if (state.mode === "terminal") renderTerminalStage(stage, meta);
    else renderDesktopStage(stage, meta);
  }

  function renderTerminalStage(stage, meta) {
    const promptText = `labuser@${meta.host}:${displayPath(state.cwd)}$`;
    stage.innerHTML = `
      <div class="terminal-stage">
        <div class="terminal-output" id="termOut"></div>
        <form class="terminal-input-row" id="termForm" autocomplete="off">
          <span class="prompt-label ${meta.id === "kali" ? "prompt-kali" : "prompt-parrot"}" id="termPrompt">${esc(promptText)}</span>
          <input id="termInput" class="terminal-input" type="text" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Type 'help' or 'ls'" />
        </form>
        <div class="touch-keybar" aria-label="Mobile Touch Keybar">
          <button type="button" class="touch-key" data-key="ESC">ESC</button>
          <button type="button" class="touch-key" data-key="TAB">TAB</button>
          <button type="button" class="touch-key ${ctrlArmed ? "armed" : ""}" data-key="CTRL">CTRL</button>
          <button type="button" class="touch-key ${altArmed ? "armed" : ""}" data-key="ALT">ALT</button>
          <button type="button" class="touch-key" data-key="UP">↑</button>
          <button type="button" class="touch-key" data-key="DOWN">↓</button>
          <button type="button" class="touch-key" data-key="|">|</button>
          <button type="button" class="touch-key" data-key="/">/</button>
          <button type="button" class="touch-key" data-key="~">~</button>
          <button type="button" class="touch-key" data-key=">">&gt;</button>
          <button type="button" class="touch-key" data-key="PASTE">PASTE</button>
        </div>
      </div>
    `;

    flushTerm();
    const input = document.getElementById("termInput");
    input.focus();

    document.getElementById("termOut").addEventListener("click", () => input.focus());

    document.getElementById("termForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const raw = input.value;
      input.value = "";
      executeCommand(raw, meta);
      flushTerm();
      const promptEl = document.getElementById("termPrompt");
      if (promptEl) {
        promptEl.textContent = `labuser@${meta.host}:${displayPath(state.cwd)}$`;
      }
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        historyStep(-1, input);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        historyStep(1, input);
      } else if (e.key === "Tab") {
        e.preventDefault();
        tabComplete(input);
      } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        state.termLogs = [];
        flushTerm();
      }
    });

    stage.querySelectorAll(".touch-key").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const k = btn.dataset.key;
        if (k === "ESC") {
          input.value = "";
          ctrlArmed = false;
          altArmed = false;
          updateModButtons(stage);
        } else if (k === "TAB") {
          tabComplete(input);
        } else if (k === "CTRL") {
          ctrlArmed = !ctrlArmed;
          updateModButtons(stage);
        } else if (k === "ALT") {
          altArmed = !altArmed;
          updateModButtons(stage);
        } else if (k === "UP") {
          historyStep(-1, input);
        } else if (k === "DOWN") {
          historyStep(1, input);
        } else if (k === "PASTE") {
          try {
            const txt = await navigator.clipboard.readText();
            input.value += txt;
          } catch {
            showToast("Clipboard unavailable — long-press input to paste.");
          }
        } else {
          input.value += k;
        }
        input.focus();
      });
    });
  }

  function updateModButtons(stage) {
    const c = stage.querySelector('[data-key="CTRL"]');
    const a = stage.querySelector('[data-key="ALT"]');
    if (c) c.classList.toggle("armed", ctrlArmed);
    if (a) a.classList.toggle("armed", altArmed);
  }

  function historyStep(dir, input) {
    if (!state.cmdHistory.length) return;
    if (dir < 0) {
      histCursor = histCursor === -1 ? state.cmdHistory.length - 1 : Math.max(0, histCursor - 1);
      input.value = state.cmdHistory[histCursor];
    } else {
      if (histCursor === -1) return;
      histCursor += 1;
      if (histCursor >= state.cmdHistory.length) {
        histCursor = -1;
        input.value = "";
      } else {
        input.value = state.cmdHistory[histCursor];
      }
    }
  }

  function tabComplete(input) {
    const val = input.value;
    const parts = val.split(/\s+/);
    const last = parts[parts.length - 1] || "";
    const cmds = ["help", "ls", "cd", "pwd", "cat", "echo", "mkdir", "touch", "rm", "uname", "whoami", "id", "ip", "df", "free", "history", "clear", "switch", "reboot", "exit"];
    if (parts.length === 1) {
      const match = cmds.find((c) => c.startsWith(last));
      if (match) input.value = match + " ";
      return;
    }
    const dir = state.sharedFs[state.cwd];
    if (!dir) return;
    const match = dir.children.find((c) => c.toLowerCase().startsWith(last.toLowerCase()));
    if (match) {
      parts[parts.length - 1] = match;
      input.value = parts.join(" ");
    }
  }

  function flushTerm() {
    const out = document.getElementById("termOut");
    if (!out) return;
    out.innerHTML = state.termLogs
      .map((l) => `<div class="term-line ${esc(l.cls)}">${esc(l.text)}</div>`)
      .join("");
    out.scrollTop = out.scrollHeight;
  }

  function executeCommand(raw, meta) {
    const line = raw.trim();
    pushTerm(`labuser@${meta.host}:${displayPath(state.cwd)}$ ${raw}`, meta.id);
    if (!line) return;

    state.cmdHistory.push(line);
    if (state.cmdHistory.length > 50) state.cmdHistory.shift();
    histCursor = -1;

    // Handle echo redirection: echo text > file / >> file
    const echoMatch = line.match(/^echo\s+(.*?)\s*(>>?)\s*(\S+)$/);
    if (echoMatch) {
      const txt = echoMatch[1].replace(/^["']|["']$/g, "");
      const append = echoMatch[2] === ">>";
      const target = normalizePath(echoMatch[3]);
      const res = writeFsFile(target, txt + "\n", append);
      if (!res.ok) pushTerm(res.err, "err");
      else pushTerm(`saved → ${displayPath(target)} (persists across Kali ↔ Parrot)`, "ok");
      return;
    }

    const tokens = line.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
    const cmd = (tokens[0] || "").toLowerCase();
    const args = tokens.slice(1).map((t) => t.replace(/^["']|["']$/g, ""));

    if (cmd === "help") {
      pushTerm("Preview Shell Commands:", "ok");
      pushTerm("  ls [dir]               list shared files");
      pushTerm("  cd <dir>               change directory inside ~/shared");
      pushTerm("  pwd                    print working directory");
      pushTerm("  cat <file>             read file (try: cat /etc/os-release)");
      pushTerm('  echo "hi" > file.txt   write/append to persistent shared disk');
      pushTerm("  mkdir <dir>            create folder in ~/shared");
      pushTerm("  touch <file>           create empty file");
      pushTerm("  rm <name>              remove file or empty dir");
      pushTerm("  whoami | id | uname -a | ip a | df -h | free -h | history | clear");
      pushTerm("  switch                 stop this OS and boot the other (keeps ~/shared!)");
      pushTerm("  reboot | exit          reboot OS or power off to GRUB menu");
      return;
    }

    if (cmd === "clear") {
      state.termLogs = [];
      saveState();
      return;
    }

    if (cmd === "pwd") {
      pushTerm(state.cwd);
      return;
    }

    if (cmd === "whoami") {
      pushTerm("labuser");
      return;
    }

    if (cmd === "id") {
      pushTerm("uid=1000(labuser) gid=1000(labuser) groups=1000(labuser),27(sudo)  # matching UID/GID across Kali & Parrot");
      return;
    }

    if (cmd === "uname") {
      pushTerm(`Linux ${meta.host} ${meta.kernel} #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`);
      return;
    }

    if (cmd === "ip") {
      const ip = state.networkProfile === "egress" ? "172.20.4.18/24 (vmbr20 • Authorized Egress)" : "10.10.20.14/24 (vmbr10 • Isolated Lab)";
      pushTerm(`1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8\n2: eth0: <BROADCAST,MULTICAST,UP>\n    inet ${ip}\n3: eth1: <MGMT,PRIVATE>\n    inet 192.168.99.41/24 (streaming gateway only)`);
      return;
    }

    if (cmd === "df") {
      const st = getSharedStats();
      pushTerm(`Filesystem        Size  Used Avail Use% Mounted on\n/dev/sda1          40G   14G   26G  35% /\nLABEL=DUALBOOT     10G  ${st.kb}K   10G   1% /mnt/shared`);
      return;
    }

    if (cmd === "free") {
      const ram = state.user?.role === "free" ? "768Mi" : "2048Mi";
      pushTerm(`              total        used        free\nMem:          ${ram}       212Mi       556Mi\nSwap:          512Mi          0B       512Mi`);
      return;
    }

    if (cmd === "history") {
      state.cmdHistory.forEach((h, idx) => pushTerm(`${String(idx + 1).padStart(3, " ")}  ${h}`));
      return;
    }

    if (cmd === "ls") {
      const target = normalizePath(args[0] || state.cwd);
      const node = state.sharedFs[target];
      if (!node) {
        pushTerm(`ls: cannot access '${args[0] || target}': No such file or directory`, "err");
      } else if (node.type === "file") {
        pushTerm(args[0] || target);
      } else {
        const items = node.children.map((name) => {
          const child = state.sharedFs[target + "/" + name];
          return child?.type === "dir" ? name + "/" : name;
        });
        pushTerm(items.length ? items.join("  ") : "(empty)");
      }
      return;
    }

    if (cmd === "cd") {
      const target = normalizePath(args[0] || "/home/labuser/shared");
      if (state.sharedFs[target]?.type === "dir") {
        state.cwd = target;
        saveState();
      } else {
        pushTerm(`cd: ${args[0] || ""}: No such directory`, "err");
      }
      return;
    }

    if (cmd === "mkdir") {
      if (!args[0]) return pushTerm("mkdir: missing operand", "err");
      const target = normalizePath(args[0]);
      if (!ensureDir(target)) pushTerm(`mkdir: cannot create '${args[0]}'`, "err");
      else pushTerm(`created dir ${displayPath(target)}`, "ok");
      return;
    }

    if (cmd === "touch") {
      if (!args[0]) return pushTerm("touch: missing file operand", "err");
      const target = normalizePath(args[0]);
      const existing = state.sharedFs[target];
      const res = existing?.type === "file" ? { ok: true } : writeFsFile(target, "");
      if (!res.ok) pushTerm(res.err, "err");
      else pushTerm(`touched ${displayPath(target)}`, "ok");
      return;
    }

    if (cmd === "rm") {
      if (!args[0]) return pushTerm("rm: missing operand", "err");
      const res = deleteFsNode(normalizePath(args[0]));
      if (!res.ok) pushTerm(res.err, "err");
      else pushTerm(`removed ${args[0]}`, "ok");
      return;
    }

    if (cmd === "cat") {
      if (!args[0]) return pushTerm("cat: missing file operand", "err");
      if (args[0] === "/etc/os-release") {
        pushTerm(meta.osRelease);
        return;
      }
      const target = normalizePath(args[0]);
      const node = state.sharedFs[target];
      if (!node || node.type !== "file") pushTerm(`cat: ${args[0]}: No such file`, "err");
      else pushTerm(node.content || "(empty file)");
      return;
    }

    if (cmd === "echo") {
      pushTerm(args.join(" "));
      return;
    }

    if (cmd === "switch") {
      const other = meta.id === "kali" ? "parrot" : "kali";
      runBootSequence(other, meta.id, state.networkProfile);
      return;
    }

    if (cmd === "reboot") {
      runBootSequence(meta.id, meta.id, state.networkProfile);
      return;
    }

    if (cmd === "exit" || cmd === "poweroff") {
      state.activeOs = null;
      saveState();
      navigate("boot");
      return;
    }

    if (TOOL_HINTS.has(cmd)) {
      pushTerm(
        `[preview] '${cmd}' is pre-installed in the real Proxmox/KVM ${meta.name} VM template. GitHub Pages is static HTML/JS and cannot execute real binaries or network packets.`,
        "warn"
      );
      return;
    }

    pushTerm(`bash: ${cmd}: command not found (preview shell — type 'help')`, "err");
  }

  function renderDesktopStage(stage, meta) {
    const fsStats = getSharedStats();
    const sharedDir = state.sharedFs["/home/labuser/shared"];
    const dirRows = (sharedDir?.children || [])
      .map((name) => {
        const node = state.sharedFs["/home/labuser/shared/" + name];
        return `
          <div class="file-row">
            <span>${node?.type === "dir" ? "📁" : "📄"} ~/shared/${esc(name)}</span>
            <span class="muted">${node?.type === "dir" ? `${node.children.length} item(s)` : "file"}</span>
          </div>`;
      })
      .join("");

    const toolBlocks = meta.tools
      .map(
        ([cat, list]) => `
          <div style="margin-bottom:8px;">
            <strong style="font-size:0.78rem;color:var(--muted);">${esc(cat)}</strong>
            <div class="row mt-1">${list.map((t) => `<span class="pill ${meta.pillClass}">${esc(t)}</span>`).join("")}</div>
          </div>`
      )
      .join("");

    const bwMap = { low: "~35 KB/s (Mobile / 3G)", balanced: "~140 KB/s (Laptop)", sharp: "~420 KB/s (Desktop)" };

    stage.innerHTML = `
      <div class="desktop-stage ${meta.id}">
        <div class="desktop-panel-top">
          <span>Applications ▾ · ${esc(meta.name)} (${esc(meta.desktopEnv)})</span>
          <span>${state.networkProfile === "egress" ? "VLAN 20 • Egress" : "VLAN 10 • Lab"} · ${nowTime().slice(0, 5)}</span>
        </div>

        <div class="desktop-workspace">
          <div class="win">
            <div class="win-bar">
              <span>File Manager — ~/shared</span>
              <div class="win-dots"><span></span><span></span><span></span></div>
            </div>
            <div class="win-body">
              <div class="desktop-grid-list">${dirRows}</div>
              <div class="row mt-2">
                <button class="btn btn-sm ${meta.btnClass}" type="button" data-action="open-files">Open Full File Manager</button>
              </div>
            </div>
          </div>

          <div class="win">
            <div class="win-bar">
              <span>Pre-Installed Toolset Preview</span>
              <div class="win-dots"><span></span><span></span><span></span></div>
            </div>
            <div class="win-body">${toolBlocks}</div>
          </div>

          <div class="win">
            <div class="win-bar">
              <span>System Monitor (Simulated VM)</span>
              <div class="win-dots"><span></span><span></span><span></span></div>
            </div>
            <div class="win-body mono" style="font-size:0.78rem;line-height:1.7;">
              <div>VM ID: <strong>${esc(meta.vmid)}</strong></div>
              <div>Kernel: <strong>${esc(meta.kernel)}</strong></div>
              <div>Network: <strong>${state.networkProfile === "egress" ? "vmbr20 (Logged Egress)" : "vmbr10 (Isolated Lab)"}</strong></div>
              <div>RAM Alloc: <strong>${state.user?.role === "free" ? "1.5 GB (Desktop)" : "2.0 GB (Desktop)"}</strong></div>
              <div>Shared Disk: <strong>${fsStats.files} files (${fsStats.kb} KB)</strong></div>
              <div class="mt-2">
                <button class="btn btn-sm btn-primary" type="button" id="openTermFromDesktop">Open Terminal Mode →</button>
              </div>
            </div>
          </div>
        </div>

        <div class="desktop-quality-bar">
          <span>Stream preview quality (KasmVNC / noVNC target): <strong>${esc(bwMap[state.quality])}</strong></span>
          <div class="row">
            ${["low", "balanced", "sharp"]
              .map(
                (q) =>
                  `<button type="button" class="btn btn-sm ${state.quality === q ? meta.btnClass : "btn-ghost"}" data-quality="${q}">${q[0].toUpperCase() + q.slice(1)}</button>`
              )
              .join("")}
          </div>
        </div>
      </div>
    `;

    document.getElementById("openTermFromDesktop").addEventListener("click", () => {
      state.mode = "terminal";
      saveState();
      renderSession(document.getElementById("mainView"));
    });

    stage.querySelectorAll("[data-quality]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.quality = btn.dataset.quality;
        saveState();
        renderDesktopStage(stage, meta);
      });
    });
  }

  /* ---------------- View 4: Admin Console ---------------- */
  function renderAdmin(main) {
    if (state.user?.role !== "admin") {
      showToast("Admin role required.");
      navigate("boot");
      return;
    }

    const runningCount = state.adminUsers.filter((u) => u.status === "running").length;
    const totalRam = state.adminUsers.reduce((acc, u) => acc + u.ramMb, 0);
    const killedCount = state.adminUsers.filter((u) => u.killed).length;

    const filtered = state.adminUsers.filter(
      (u) =>
        !adminSearch ||
        u.email.toLowerCase().includes(adminSearch.toLowerCase()) ||
        u.tier.includes(adminSearch.toLowerCase())
    );

    main.innerHTML = `
      <section style="display:grid;gap:16px;">
        <div class="section-head">
          <div>
            <h2 style="margin:0;">Admin Control Plane</h2>
            <p class="muted" style="margin:3px 0 0;font-size:0.84rem;">Preview management console — simulated hypervisor &amp; firewall state.</p>
          </div>
          <div class="row">
            <button type="button" class="btn btn-sm btn-kali" id="adminBootLab">Launch My Lab (VLAN 10)</button>
            <button type="button" class="btn btn-sm btn-parrot" id="adminBootEgress">Launch My Egress (VLAN 20)</button>
            <button type="button" class="btn btn-sm ${state.waitlistEnabled ? "btn-admin" : ""}" id="toggleWaitlist">
              Waitlist: ${state.waitlistEnabled ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card"><div class="stat-label">Active VMs</div><div class="stat-val">${runningCount}</div></div>
          <div class="stat-card"><div class="stat-label">RAM Allocated</div><div class="stat-val">${(totalRam / 1024).toFixed(1)} GB</div></div>
          <div class="stat-card"><div class="stat-label">Kill Switches Active</div><div class="stat-val" style="color:${killedCount ? "var(--danger)" : "var(--success)"};">${killedCount}</div></div>
          <div class="stat-card"><div class="stat-label">Free Signup Gate</div><div class="stat-val" style="font-size:1rem;">${state.waitlistEnabled ? "WAITLIST" : "OPEN"}</div></div>
        </div>

        <div class="panel">
          <div class="section-head">
            <h3>Users, KYC &amp; Active Machines</h3>
            <input id="adminSearchInput" class="input" style="max-width:240px;" type="search" placeholder="Search email or tier..." value="${esc(adminSearch)}" />
          </div>
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Tier / KYC</th>
                  <th>Active OS</th>
                  <th>Network</th>
                  <th>RAM</th>
                  <th>Controls</th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (u) => `
                  <tr>
                    <td class="mono">${esc(u.email)}</td>
                    <td>
                      <span class="pill ${u.tier === "paid" ? "pill-parrot" : "pill-lab"}">${u.tier.toUpperCase()}</span>
                      <span class="pill ${u.kyc === "verified" ? "pill-egress" : u.kyc === "pending" ? "pill-preview" : ""}">KYC: ${esc(u.kyc)}</span>
                    </td>
                    <td>${u.status === "running" ? `<span class="pill ${u.os === "kali" ? "pill-kali" : "pill-parrot"}">${esc(u.os.toUpperCase())}</span>` : `<span class="muted">stopped</span>`}</td>
                    <td>${u.killed ? `<span class="pill pill-danger">KILLED</span>` : `<span class="pill ${u.net === "egress" ? "pill-egress" : "pill-lab"}">${u.net === "egress" ? "VLAN 20" : "VLAN 10"}</span>`}</td>
                    <td class="mono">${u.ramMb} MB</td>
                    <td>
                      <div class="row">
                        <button class="btn btn-sm" type="button" data-admin-kyc="${u.id}">${u.kyc === "verified" ? "Revoke KYC" : "Verify KYC"}</button>
                        <button class="btn btn-sm ${u.killed ? "btn-parrot" : "btn-danger"}" type="button" data-admin-kill="${u.id}">${u.killed ? "Restore Net" : "Kill Net"}</button>
                        <button class="btn btn-sm btn-ghost" type="button" data-admin-stop="${u.id}" ${u.status === "stopped" ? "disabled" : ""}>Stop VM</button>
                      </div>
                    </td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div style="display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));min-width:0;">
          <div class="panel">
            <h3 style="margin:0 0 10px;">Simulated Egress Flow Logs</h3>
            <div class="table-scroll">
              <table style="min-width:440px;">
                <thead><tr><th>Time</th><th>User</th><th>VLAN</th><th>Dst</th><th>Bytes</th></tr></thead>
                <tbody>
                  ${state.egressLogs
                    .map(
                      (l) => `<tr><td class="mono">${esc(l.ts)}</td><td>${esc(l.user)}</td><td>${esc(l.vlan)}</td><td class="mono">${esc(l.dst)}:${esc(l.port)}</td><td class="mono">${esc(l.bytes)}</td></tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>

          <div class="panel">
            <h3 style="margin:0 0 10px;">Admin Audit Log</h3>
            <div class="table-scroll">
              <table style="min-width:420px;">
                <thead><tr><th>Time</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
                <tbody>
                  ${state.auditLogs
                    .slice(0, 12)
                    .map(
                      (a) => `<tr><td class="mono">${esc(a.ts)}</td><td><span class="pill pill-admin">${esc(a.action)}</span></td><td class="mono">${esc(a.target)}</td><td>${esc(a.detail)}</td></tr>`
                    )
                    .join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    `;

    document.getElementById("adminBootLab").addEventListener("click", () => {
      state.networkProfile = "lab";
      runBootSequence(state.selectedOs || "kali", state.activeOs, "lab");
    });
    document.getElementById("adminBootEgress").addEventListener("click", () => {
      state.networkProfile = "egress";
      runBootSequence(state.selectedOs || "parrot", state.activeOs, "egress");
    });
    document.getElementById("toggleWaitlist").addEventListener("click", () => {
      state.waitlistEnabled = !state.waitlistEnabled;
      addAudit("WAITLIST_TOGGLE", "free-tier", `Set waitlist to ${state.waitlistEnabled ? "ON" : "OFF"}`);
      renderAdmin(main);
    });
    document.getElementById("adminSearchInput").addEventListener("input", (e) => {
      adminSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderAdmin(main);
      const next = document.getElementById("adminSearchInput");
      next.focus();
      next.setSelectionRange(pos, pos);
    });

    main.querySelectorAll("[data-admin-kyc]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const u = state.adminUsers.find((x) => x.id === btn.dataset.adminKyc);
        if (!u) return;
        u.kyc = u.kyc === "verified" ? "none" : "verified";
        u.tier = u.kyc === "verified" ? "paid" : "free";
        if (u.tier === "free") u.net = "lab";
        addAudit("KYC_UPDATE", u.email, `KYC=${u.kyc}, tier=${u.tier}`);
        renderAdmin(main);
      });
    });

    main.querySelectorAll("[data-admin-kill]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const u = state.adminUsers.find((x) => x.id === btn.dataset.adminKill);
        if (!u) return;
        u.killed = !u.killed;
        addAudit(u.killed ? "KILL_SWITCH" : "RESTORE_NET", u.email, u.killed ? "nftables egress drop enabled" : "Network restored");
        renderAdmin(main);
      });
    });

    main.querySelectorAll("[data-admin-stop]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const u = state.adminUsers.find((x) => x.id === btn.dataset.adminStop);
        if (!u) return;
        u.status = "stopped";
        u.os = "none";
        u.ramMb = 0;
        addAudit("FORCE_STOP", u.email, "VM stopped from Admin Console");
        renderAdmin(main);
      });
    });
  }

  /* ---------------- Modals ---------------- */
  function openModal(title, html) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = html;
    document.getElementById("modalBackdrop").hidden = false;
  }

  function closeModal() {
    document.getElementById("modalBackdrop").hidden = true;
  }

  function openFilesModal(path = currentModalPath) {
    currentModalPath = state.sharedFs[path]?.type === "dir" ? path : "/home/labuser/shared";
    const node = state.sharedFs[currentModalPath];
    const parent =
      currentModalPath !== "/home/labuser/shared"
        ? currentModalPath.slice(0, currentModalPath.lastIndexOf("/"))
        : null;

    const rows = node.children
      .map((name) => {
        const full = currentModalPath + "/" + name;
        const c = state.sharedFs[full];
        const isDir = c?.type === "dir";
        return `
          <div class="file-row">
            <button type="button" class="btn btn-sm btn-ghost" style="border:0;padding:2px 4px;color:var(--text);" data-open-node="${esc(full)}">
              ${isDir ? "📁" : "📄"} ${esc(name)}
            </button>
            <div class="row">
              <span class="muted">${isDir ? `${c.children.length} item(s)` : `${(c.content || "").length} B`}</span>
              <button type="button" class="btn btn-sm btn-danger" data-del-node="${esc(full)}">Del</button>
            </div>
          </div>`;
      })
      .join("");

    openModal(
      `Shared Disk — ${displayPath(currentModalPath)}`,
      `
        <p class="muted" style="margin:0 0 10px;font-size:0.82rem;">
          Stored locally in your browser to simulate <code>LABEL=DUALBOOT_SHARED</code>. Files created here appear in <strong>both Kali Linux and Parrot OS</strong> after switching!
        </p>
        <div class="row mb-1">
          ${parent ? `<button type="button" class="btn btn-sm" data-open-node="${esc(parent)}">← Up</button>` : ""}
          <button type="button" class="btn btn-sm btn-kali" id="newFolderBtn">+ Folder</button>
          <button type="button" class="btn btn-sm btn-parrot" id="newNoteBtn">+ Text File</button>
          <label class="btn btn-sm" style="cursor:pointer;">
            Upload Text <input id="uploadFileInput" type="file" accept=".txt,.md,.json,.csv,.py,.sh,.conf,.yml,.yaml" hidden />
          </label>
        </div>
        <div class="desktop-grid-list mt-1">${rows || `<div class="muted" style="padding:10px;">Empty directory</div>`}</div>
        <div id="fileEditorSlot" class="mt-2"></div>
      `
    );

    const body = document.getElementById("modalBody");
    body.querySelectorAll("[data-open-node]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.openNode;
        const item = state.sharedFs[target];
        if (item?.type === "dir") openFilesModal(target);
        else if (item?.type === "file") {
          const slot = document.getElementById("fileEditorSlot");
          slot.innerHTML = `
            <div class="field">
              <label>Editing ${esc(displayPath(target))}</label>
              <textarea id="fileEditArea" class="textarea mono" rows="6">${esc(item.content)}</textarea>
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="saveEditedFileBtn">Save File</button>
          `;
          document.getElementById("saveEditedFileBtn").addEventListener("click", () => {
            writeFsFile(target, document.getElementById("fileEditArea").value, false);
            showToast("Saved to shared disk.");
            openFilesModal(currentModalPath);
          });
        }
      });
    });

    body.querySelectorAll("[data-del-node]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = deleteFsNode(btn.dataset.delNode);
        if (!res.ok) showToast(res.err);
        openFilesModal(currentModalPath);
      });
    });

    document.getElementById("newFolderBtn").addEventListener("click", () => {
      const name = prompt("New folder name:");
      if (!name) return;
      ensureDir(normalizePath(currentModalPath + "/" + name.replace(/[\\/]/g, "")));
      openFilesModal(currentModalPath);
    });

    document.getElementById("newNoteBtn").addEventListener("click", () => {
      const name = prompt("New filename (e.g. scope.txt):");
      if (!name) return;
      const safe = name.replace(/[\\/]/g, "");
      writeFsFile(normalizePath(currentModalPath + "/" + safe), "# Created in shared disk\n");
      openFilesModal(currentModalPath);
    });

    document.getElementById("uploadFileInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        writeFsFile(normalizePath(currentModalPath + "/" + file.name), String(reader.result || ""));
        showToast(`Added ${file.name} to shared disk.`);
        openFilesModal(currentModalPath);
      };
      reader.readAsText(file);
    });
  }

  function openSettingsModal() {
    openModal(
      "Backend Connection & Demo Settings",
      `
        <p class="muted" style="margin:0 0 12px;">
          Right now this app runs in <strong>Static Preview Mode</strong> on GitHub Pages. When you deploy the real Proxmox/KVM control plane following <code>docs/api-contract.md</code>, enter its base URL below.
        </p>
        <div class="field">
          <label for="apiUrlInput">Control Plane API Base URL (optional)</label>
          <input id="apiUrlInput" class="input mono" type="url" placeholder="https://api.your-domain.example" value="${esc(state.apiUrl)}" />
        </div>
        <div class="row">
          <button type="button" class="btn btn-primary btn-sm" id="saveApiUrlBtn">Save URL</button>
          <button type="button" class="btn btn-ghost btn-sm" id="clearApiUrlBtn">Use Preview Mode</button>
          <button type="button" class="btn btn-danger btn-sm" id="resetDemoBtn">Reset Demo Data</button>
        </div>
      `
    );

    document.getElementById("saveApiUrlBtn").addEventListener("click", () => {
      state.apiUrl = (document.getElementById("apiUrlInput").value || "").trim();
      saveState();
      showToast(state.apiUrl ? "Saved API URL (backend integration ready)." : "Switched to Preview Mode.");
      closeModal();
      navigate(view);
    });
    document.getElementById("clearApiUrlBtn").addEventListener("click", () => {
      state.apiUrl = "";
      saveState();
      showToast("Preview Mode active.");
      closeModal();
      navigate(view);
    });
    document.getElementById("resetDemoBtn").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state = defaultState();
      showToast("Demo state reset.");
      closeModal();
      navigate("login");
    });
  }

  function openArchModal() {
    openModal(
      "Architecture Blueprint (GitHub Pages vs. KVM Server)",
      `
        <p style="margin:0 0 10px;">
          This project uses <strong>Approach 1 — Unified KVM / Proxmox Engine</strong>:
        </p>
        <div class="code-block">Browser (Weak Laptop / Phone)
  ├── HTTPS → Static Web Portal (GitHub Pages / Next.js)
  └── WSS   → Token-Gated Streaming Gateway
                ├── xterm.js (Terminal Mode — &lt; 5 KB/s)
                └── KasmVNC / noVNC (Desktop Mode)
                      │
                      ▼
       Proxmox VE / KVM Hypervisor Node(s)
         ├── vmbr10 (VLAN 10 • Free Lab — isolated targets)
         ├── vmbr20 (VLAN 20 • Paid KYC &amp; Admin — logged egress)
         └── ZFS Thin Clones (Kali + Parrot + Shared /mnt/shared)</div>
        <ul style="padding-left:18px;color:var(--muted);line-height:1.65;">
          <li><strong>Why GitHub Pages is preview-only:</strong> Static hosting has no Linux kernel, KVM virtualization, database, or WebSocket proxy.</li>
          <li><strong>Full spec &amp; setup guides in the repo:</strong>
            <a href="${REPO_URL}/blob/main/docs/superpowers/specs/2026-12-24-dualboot-cloud-design.md" target="_blank" rel="noopener">Design Spec</a> ·
            <a href="${REPO_URL}/blob/main/docs/proxmox-setup.md" target="_blank" rel="noopener">Proxmox Setup</a> ·
            <a href="${REPO_URL}/blob/main/docs/api-contract.md" target="_blank" rel="noopener">API Contract</a>
          </li>
        </ul>
      `
    );
  }

  /* ---------------- Global Event Delegation ---------------- */
  document.addEventListener("click", (e) => {
    const actionEl = e.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    if (action === "open-files") openFilesModal();
    else if (action === "open-settings") openSettingsModal();
    else if (action === "open-arch") openArchModal();
    else if (action === "go-boot") navigate("boot");
    else if (action === "go-admin") navigate("admin");
    else if (action === "logout") {
      state.user = null;
      state.activeOs = null;
      saveState();
      navigate("login");
    }
  });

  document.getElementById("brandBtn").addEventListener("click", () => {
    navigate(state.user ? "boot" : "login");
  });

  document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
  document.getElementById("modalBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "modalBackdrop") closeModal();
  });

  // Keyboard navigation for GRUB boot screen
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.getElementById("modalBackdrop").hidden) {
      closeModal();
      return;
    }
    if (view !== "boot" || !document.getElementById("modalBackdrop").hidden || !document.getElementById("bootOverlay").hidden) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      state.selectedOs = state.selectedOs === "kali" ? "parrot" : "kali";
      saveState();
      renderBoot(document.getElementById("mainView"));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runBootSequence(state.selectedOs, state.activeOs, state.networkProfile);
    }
  });

  /* ---------------- Init ---------------- */
  if (state.user) {
    navigate(state.activeOs ? "session" : "boot");
  } else {
    navigate("login");
  }
})();
