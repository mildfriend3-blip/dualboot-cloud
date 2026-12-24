(() => {
  "use strict";

  /* ------------------------------------------------------------------
   * Public Client Config (Safe for static SPA: protected by Postgres RLS)
   * ------------------------------------------------------------------ */
  const SUPABASE_URL = "https://bouylybhujtcbyspooqm.supabase.co";
  const SUPABASE_KEY = "sb_publishable_WZLgtpEAGLSf10wJrxnMvw_N2Z9bErq";
  const SESSION_KEY = "dualboot_sb_session_v2";
  const PREFS_KEY = "dualboot_prefs_v2";
  const REPO_URL = "https://github.com/mildfriend3-blip/dualboot-cloud";
  const HOME = "/home/labuser/shared";

  const KALI_ASCII = [
    "..............",
    "            ..,;:ccc,.",
    "          ......''';lxO.",
    ".....''''..........,:ld;",
    "           .';;;:::;,,.x,",
    "      ..'''.            0Xxoc:,.  ...",
    "  ....                ,ONkc;,;cokOdc',.",
    " .                   OMo           ':ddo.",
    "                    dMc               :OO;",
    "                    0M.                 .:o.",
    "                    ;Wd",
    "                     ;XO,",
    "                       ,d0Odlc;,..",
    "                           ..',;:cdOOd::,.",
    "                                    .:d;.':;.",
    "                                       'd,  .'",
    "                                         ;l   ..",
    "                                          .o",
    "                                            c",
    "                                            .'",
  ].join("\n");

  const PARROT_ASCII = [
    "  `:oho/-`",
    "`mMMMMMMMMMMMNmmdhy-",
    " dMMMMMMMMMMMMMMMMMMs`",
    " +MMsohNMMMMMMMMMMMMMm/",
    " .My   .+dMMMMMMMMMMMMMh.",
    "  +       :NMMMMMMMMMMMMNo",
    "           `yMMMMMMMMMMMMMm:",
    "             /NMMMMMMMMMMMMMy`",
    "              .hMMMMMMMMMMMMMN+",
    "                  ``-NMMMMMMMMMd-",
    "                     /MMMMMMMMMMMs`",
    "                      mMMMMMMMMy`",
    "                      sMMMMMMMy`",
    "                       dMMMMMs",
    "                       oMMMm:",
    "                        hMM-",
    "                        -M:",
  ].join("\n");

  const OS_INFO = {
    kali: {
      id: "kali",
      name: "Kali GNU/Linux",
      shortName: "Kali Linux",
      grubLabel: "Kali GNU/Linux",
      kernel: "6.11.2-kali-amd64",
      host: "kali",
      de: "Xfce 4.20",
      termName: "QTerminal",
      fmName: "Thunar",
      editorName: "Mousepad",
      monName: "Task Manager",
      promptTop: (p) => `┌──(labuser㉿kali)-[${p}]`,
      promptBot: "└─$ ",
      osRelease:
        'PRETTY_NAME="Kali GNU/Linux Rolling"\nNAME="Kali GNU/Linux"\nID=kali\nID_LIKE=debian\nVERSION_ID="2026.x"\nHOME_URL="https://www.kali.org/"',
      ascii: KALI_ASCII,
      accentClass: "t-kali",
      tagClass: "tag-kali",
      cats: {
        "01 - Info Gathering": ["nmap", "amass", "subfinder", "whois", "dnsenum", "theHarvester"],
        "02 - Vuln Analysis": ["nikto", "openvas", "lynis", "unix-privesc-check"],
        "03 - Web Apps": ["burpsuite", "ffuf", "gobuster", "sqlmap", "wpscan"],
        "04 - Exploitation": ["msfconsole", "searchsploit", "impacket", "evil-winrm"],
        "05 - Passwords": ["hashcat", "john", "hydra", "medusa", "crunch"],
        "06 - Wireless": ["aircrack-ng", "airmon-ng", "kismet", "wifite"],
        "07 - Sniffing": ["wireshark", "tcpdump", "responder", "netcat"],
        "08 - Forensics": ["autopsy", "binwalk", "volatility3", "exiftool"],
      },
    },
    parrot: {
      id: "parrot",
      name: "Parrot Security 6.x",
      shortName: "Parrot OS",
      grubLabel: "Parrot Security 6.x (Kernel 6.11-parrot1-amd64)",
      kernel: "6.11.5-parrot1-amd64",
      host: "parrot",
      de: "MATE 1.26",
      termName: "MATE Terminal",
      fmName: "Caja",
      editorName: "Pluma",
      monName: "System Monitor",
      promptTop: (p) => `┌─[labuser@parrot]─[${p}]`,
      promptBot: "└──╼ $ ",
      osRelease:
        'PRETTY_NAME="Parrot OS 6.x (Security)"\nNAME="Parrot OS"\nID=parrot\nID_LIKE=debian\nVERSION_ID="6.x"\nHOME_URL="https://www.parrotsec.org/"',
      ascii: PARROT_ASCII,
      accentClass: "t-parrot",
      tagClass: "tag-parrot",
      cats: {
        "Information Gathering": ["nmap", "maltego", "recon-ng", "dmitry", "dnsrecon"],
        "Vulnerability Analysis": ["nikto", "lynis", "sparta", "bed"],
        "Web Application": ["burpsuite", "zaproxy", "sqlmap", "wfuzz", "whatweb"],
        "Exploitation Tools": ["msfconsole", "beef-xss", "routersploit", "commix"],
        "Privacy / Anonsurf": ["anonsurf", "tor", "onionshare", "proxychains4"],
        "Forensics": ["autopsy", "binwalk", "volatility3", "sleuthkit"],
        "Passwords": ["john", "hashcat", "hydra", "ophcrack"],
      },
    },
  };

  const REMOTE_ONLY_CMDS = new Set([
    "nmap", "msfconsole", "sqlmap", "burpsuite", "zaproxy", "airmon-ng", "aircrack-ng",
    "hydra", "hashcat", "john", "wireshark", "tcpdump", "gobuster", "ffuf", "wfuzz",
    "nikto", "anonsurf", "searchsploit", "nc", "netcat", "curl", "wget", "apt", "apt-get",
    "ping", "ssh", "scp", "python3", "python", "gcc", "git", "sudo", "docker", "amass",
    "subfinder", "whois", "maltego", "recon-ng", "responder", "impacket", "exiftool",
    "binwalk", "autopsy", "volatility3", "tor", "proxychains", "proxychains4",
  ]);

  /* ------------------------------------------------------------------
   * State
   * ------------------------------------------------------------------ */
  let prefs = loadPrefs();
  let session = loadSession(); // Supabase auth session
  let profile = null;        // Row from public.profiles
  let appSettings = { waitlist_enabled: false };
  let fsMap = new Map();     // path -> { id, path, node_type, content, updated_at }

  let screen = "login";      // 'login' | 'grub' | 'desktop' | 'tty'
  let authTab = "signin";    // 'signin' | 'signup' | 'reset'
  let authMsg = null;        // { type: 'err'|'ok'|'warn', text }
  let grubIdx = 0;           // 0 = kali, 1 = parrot, 2 = system setup
  let bootMode = "desktop";  // 'desktop' | 'terminal'
  let netProfile = "lab";    // 'lab' | 'egress'
  let activeOs = "kali";     // 'kali' | 'parrot'
  let cwd = HOME;
  let envVars = { USER: "labuser", HOME: "/home/labuser", SHELL: "/bin/zsh", TERM: "xterm-256color" };
  let cmdHistory = [];
  let histIdx = -1;
  let termLogs = [];
  let ctrlArmed = false;
  let altArmed = false;

  // Desktop window manager
  let menuOpen = false;
  let menuCat = "";
  let zCounter = 10;
  let windows = [];          // { id, app, title, x, y, w, h, z, min, max, data }
  let activeWinId = null;
  let liveWs = null;         // Optional live WSS terminal socket

  // Admin cached lists
  let adminUsers = [];
  let adminAudit = [];
  let adminSessions = [];

  let notifyTimer = null;
  let clockTimer = null;

  function loadPrefs() {
    try {
      return { kvmWsUrl: "", auth0Domain: "", auth0ClientId: "", ...JSON.parse(localStorage.getItem(PREFS_KEY) || "{}") };
    } catch {
      return { kvmWsUrl: "", auth0Domain: "", auth0ClientId: "" };
    }
  }
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
  }
  function loadSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
  }
  function saveSession(s) {
    session = s;
    try {
      if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      else localStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  /* ------------------------------------------------------------------
   * Utility helpers
   * ------------------------------------------------------------------ */
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function notify(text) {
    const el = document.getElementById("notify");
    el.textContent = text;
    el.hidden = false;
    clearTimeout(notifyTimer);
    notifyTimer = setTimeout(() => { el.hidden = true; }, 3000);
  }

  function clockStr() {
    const d = new Date();
    const day = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    const tm = d.toTimeString().slice(0, 5);
    return `${day} ${tm}`;
  }

  function normPath(input, base = cwd) {
    let p = (input || "").trim();
    if (!p || p === "~" || p === "$HOME") return HOME;
    if (p.startsWith("~/shared")) p = HOME + p.slice(8);
    else if (p.startsWith("~/")) p = HOME + "/" + p.slice(2);
    else if (!p.startsWith("/")) p = `${base}/${p}`;

    const segs = [];
    for (const s of p.split("/")) {
      if (!s || s === ".") continue;
      if (s === "..") segs.pop();
      else segs.push(s);
    }
    const out = "/" + segs.join("/");
    if (out === "/home/labuser") return HOME;
    if (!out.startsWith(HOME)) return HOME;
    return out;
  }

  function showPath(p) {
    if (p === HOME) return "~/shared";
    if (p.startsWith(HOME + "/")) return "~/shared" + p.slice(HOME.length);
    return p;
  }

  function parentOf(p) {
    if (p === HOME) return null;
    const idx = p.lastIndexOf("/");
    return idx > 0 ? p.slice(0, idx) : HOME;
  }

  function baseOf(p) {
    return p.slice(p.lastIndexOf("/") + 1);
  }

  function listChildren(dirPath) {
    const prefix = dirPath + "/";
    const out = [];
    for (const [p, node] of fsMap.entries()) {
      if (!p.startsWith(prefix)) continue;
      const rest = p.slice(prefix.length);
      if (rest && !rest.includes("/")) out.push({ name: rest, ...node });
    }
    return out.sort((a, b) => {
      if (a.node_type !== b.node_type) return a.node_type === "dir" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }

  /* ------------------------------------------------------------------
   * Minimal Zero-Dependency Supabase REST Client
   * ------------------------------------------------------------------ */
  async function sbFetch(path, opts = {}, retry = true) {
    const headers = {
      apikey: SUPABASE_KEY,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    };
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
    const res = await fetch(`${SUPABASE_URL}${path}`, { ...opts, headers });
    if (res.status === 401 && retry && session?.refresh_token && !path.startsWith("/auth/v1/")) {
      const ok = await refreshToken();
      if (ok) return sbFetch(path, opts, false);
    }
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = text; }
    if (!res.ok) {
      const msg = (json && (json.msg || json.message || json.error_description || json.error)) || `HTTP ${res.status}`;
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  async function refreshToken() {
    try {
      const data = await sbFetch("/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        headers: { Authorization: "" },
        body: JSON.stringify({ refresh_token: session.refresh_token }),
      }, false);
      if (data?.access_token) {
        saveSession(data);
        return true;
      }
    } catch {
      saveSession(null);
      profile = null;
    }
    return false;
  }

  async function sbSignIn(email, password) {
    const data = await sbFetch("/auth/v1/token?grant_type=password", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }, false);
    saveSession(data);
    await hydrateUser();
  }

  async function sbSignUp(email, password) {
    const redirectTo = window.location.origin + window.location.pathname;
    const data = await sbFetch(`/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }, false);
    if (data?.access_token) {
      saveSession(data);
      await hydrateUser();
      return { confirmed: true };
    }
    return { confirmed: false };
  }

  async function sbResetPassword(email) {
    const redirectTo = window.location.origin + window.location.pathname;
    await sbFetch(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: "POST",
      body: JSON.stringify({ email }),
    }, false);
  }

  async function sbSignOut() {
    try {
      if (session?.access_token) {
        await sbFetch("/auth/v1/logout", { method: "POST" }, false);
      }
    } catch {}
    if (liveWs) { try { liveWs.close(); } catch {} liveWs = null; }
    saveSession(null);
    profile = null;
    fsMap.clear();
    windows = [];
    screen = "login";
    render();
  }

  async function hydrateUser() {
    const user = session?.user;
    if (!user?.id) return;

    // Fetch public.profiles
    const rows = await sbFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=*`);
    profile = rows?.[0] || {
      id: user.id,
      email: user.email,
      role: "user",
      tier: "free",
      kyc_status: "none",
      network_killed: false,
      active_os: null,
      last_mode: "desktop",
    };

    // Fetch app settings
    try {
      const sRows = await sbFetch(`/rest/v1/app_settings?select=*`);
      appSettings = { waitlist_enabled: false };
      for (const r of sRows || []) {
        if (r.key === "waitlist_enabled") appSettings.waitlist_enabled = r.value === true || r.value === "true";
      }
    } catch {}

    await loadSharedFs();
    if (profile.last_mode === "terminal" || profile.last_mode === "desktop") {
      bootMode = profile.last_mode;
    }
    if (profile.role === "admin" || (profile.tier === "paid" && profile.kyc_status === "verified")) {
      netProfile = "egress";
    } else {
      netProfile = "lab";
    }
  }

  async function loadSharedFs() {
    const rows = await sbFetch(
      `/rest/v1/shared_fs?user_id=eq.${encodeURIComponent(session.user.id)}&select=id,path,node_type,content,updated_at&order=path.asc`
    );
    fsMap.clear();
    for (const r of rows || []) fsMap.set(r.path, r);
    // Guarantee root ~/shared exists
    if (!fsMap.has(HOME)) {
      await upsertFsNode(HOME, "dir", "");
    }
  }

  async function upsertFsNode(path, nodeType, content = "") {
    const payload = {
      user_id: session.user.id,
      path,
      node_type: nodeType,
      content: nodeType === "file" ? String(content) : "",
      updated_at: new Date().toISOString(),
    };
    const rows = await sbFetch("/rest/v1/shared_fs?on_conflict=user_id,path", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(payload),
    });
    if (rows?.[0]) fsMap.set(path, rows[0]);
    else fsMap.set(path, payload);
  }

  async function removeFsNode(path) {
    if (path === HOME) throw new Error("Cannot remove ~/shared root");
    await sbFetch(
      `/rest/v1/shared_fs?user_id=eq.${encodeURIComponent(session.user.id)}&or=(path.eq.${encodeURIComponent(path)},path.like.${encodeURIComponent(path + "/%")})`,
      { method: "DELETE" }
    );
    for (const k of Array.from(fsMap.keys())) {
      if (k === path || k.startsWith(path + "/")) fsMap.delete(k);
    }
  }

  async function recordSessionEvent(os, mode, net, event) {
    try {
      await sbFetch("/rest/v1/profiles?id=eq." + encodeURIComponent(session.user.id), {
        method: "PATCH",
        body: JSON.stringify({ active_os: event === "poweroff" ? null : os, last_mode: mode, updated_at: new Date().toISOString() }),
      });
      if (profile) {
        profile.active_os = event === "poweroff" ? null : os;
        profile.last_mode = mode;
      }
      await sbFetch("/rest/v1/vm_sessions", {
        method: "POST",
        body: JSON.stringify({
          user_id: session.user.id,
          os,
          mode,
          network_profile: net,
          event,
        }),
      });
    } catch {}
  }

  function canUseEgress() {
    return profile?.role === "admin" || (profile?.tier === "paid" && profile?.kyc_status === "verified" && !profile?.network_killed);
  }

  /* ------------------------------------------------------------------
   * Admin Queries (Real Supabase Postgres, enforced by RLS)
   * ------------------------------------------------------------------ */
  async function loadAdminData() {
    if (profile?.role !== "admin") return;
    const [uRows, aRows, sRows, setRows] = await Promise.all([
      sbFetch("/rest/v1/profiles?select=*&order=created_at.desc"),
      sbFetch("/rest/v1/audit_logs?select=*&order=created_at.desc&limit=30"),
      sbFetch("/rest/v1/vm_sessions?select=*&order=created_at.desc&limit=25"),
      sbFetch("/rest/v1/app_settings?select=*"),
    ]);
    adminUsers = uRows || [];
    adminAudit = aRows || [];
    adminSessions = sRows || [];
    for (const r of setRows || []) {
      if (r.key === "waitlist_enabled") appSettings.waitlist_enabled = r.value === true || r.value === "true";
    }
  }

  async function adminWriteAudit(action, target, detail) {
    await sbFetch("/rest/v1/audit_logs", {
      method: "POST",
      body: JSON.stringify({
        admin_id: session.user.id,
        admin_email: profile.email,
        action,
        target,
        detail,
      }),
    });
  }

  /* ------------------------------------------------------------------
   * Authentic SVG Icons (Muted Official-Style Marks)
   * ------------------------------------------------------------------ */
  const ICONS = {
    kali: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#c8d6eb" stroke-width="1.6"><path d="M4 17c4-1 7-4 9-9 2 4 4 6 7 7-3 2-6 2-9 1-2 1-4 1-7 1z"/><path d="M13 8c1-2 3-3 5-3"/></svg>`,
    parrot: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#9adfd8" stroke-width="1.6"><path d="M5 18l5-10 5-3 4 4-3 3 2 6-5-3-8 3z"/><circle cx="14" cy="7.5" r="0.8" fill="#9adfd8"/></svg>`,
    term: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M12 15h5"/></svg>`,
    folder: `<svg viewBox="0 0 24 24" fill="none" stroke="#8fb3e8" stroke-width="1.7"><path d="M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V6z"/></svg>`,
    editor: `<svg viewBox="0 0 24 24" fill="none" stroke="#cbd2dd" stroke-width="1.7"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></svg>`,
    monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="#a0c7ad" stroke-width="1.7"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M6 12h3l2-4 2 7 2-3h3"/></svg>`,
    switchOs: `<svg viewBox="0 0 24 24" fill="none" stroke="#d8b878" stroke-width="1.7"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="#e0b05c" stroke-width="1.7"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/></svg>`,
  };

  /* ------------------------------------------------------------------
   * Dialogs
   * ------------------------------------------------------------------ */
  function openDialog(title, html) {
    document.getElementById("dialogTitle").textContent = title;
    document.getElementById("dialogBody").innerHTML = html;
    document.getElementById("dialogBackdrop").hidden = false;
  }
  function closeDialog() {
    document.getElementById("dialogBackdrop").hidden = true;
  }

  function openSettingsDialog() {
    openDialog(
      "Connection & Auth Settings",
      `
      <div class="msg-box ok">
        <strong>Supabase Auth &amp; Postgres:</strong> Connected to <code>${esc(SUPABASE_URL)}</code><br/>
        Real email/password authentication, Row Level Security, and cloud-synced <code>~/shared</code> storage are active.
      </div>
      <div class="msg-box warn">
        <strong>Real Network Scans (<code>nmap</code>, <code>msfconsole</code>, <code>apt</code>):</strong><br/>
        GitHub Pages, Supabase, Auth0, and MongoDB cannot run Linux kernel binaries or send raw scan packets. To get a 100% live Kali/Parrot shell with real network access, connect a Linux KVM/Proxmox server WebSocket gateway below.
      </div>
      <div class="field">
        <label>Live KVM / Proxmox WSS Terminal Gateway URL (optional)</label>
        <input id="cfgKvmWs" class="input" type="url" placeholder="wss://gateway.yourdomain.com/ws/terminal" value="${esc(prefs.kvmWsUrl)}" />
      </div>
      <div class="field">
        <label>Auth0 Domain (optional future SSO swap)</label>
        <input id="cfgAuth0Dom" class="input" type="text" placeholder="your-tenant.auth0.com" value="${esc(prefs.auth0Domain)}" />
      </div>
      <div class="field">
        <label>Auth0 SPA Client ID (optional)</label>
        <input id="cfgAuth0Id" class="input" type="text" placeholder="Your Auth0 SPA Client ID" value="${esc(prefs.auth0ClientId)}" />
      </div>
      <div class="row">
        <button id="saveCfgBtn" class="sys-btn sys-btn-primary" type="button">Save Settings</button>
        <a class="sys-btn" href="${REPO_URL}/blob/main/docs/proxmox-setup.md" target="_blank" rel="noopener">Proxmox Setup Guide</a>
        <a class="sys-btn" href="${REPO_URL}/blob/main/docs/api-contract.md" target="_blank" rel="noopener">API Contract</a>
      </div>
      `
    );
    document.getElementById("saveCfgBtn").addEventListener("click", () => {
      prefs.kvmWsUrl = (document.getElementById("cfgKvmWs").value || "").trim();
      prefs.auth0Domain = (document.getElementById("cfgAuth0Dom").value || "").trim();
      prefs.auth0ClientId = (document.getElementById("cfgAuth0Id").value || "").trim();
      savePrefs();
      notify("Settings saved.");
      closeDialog();
    });
  }

  /* ------------------------------------------------------------------
   * Boot Sequence (Plain Authentic Linux/Systemd Output)
   * ------------------------------------------------------------------ */
  async function bootOs(targetOs, fromOs = null, requestedNet = netProfile) {
    const tInfo = OS_INFO[targetOs];
    const fInfo = fromOs ? OS_INFO[fromOs] : null;
    const finalNet = requestedNet === "egress" && canUseEgress() ? "egress" : "lab";
    netProfile = finalNet;

    const screenEl = document.getElementById("bootScreen");
    const logEl = document.getElementById("bootLog");
    logEl.innerHTML = "";
    screenEl.hidden = false;

    const lines = [];
    if (fInfo) {
      lines.push(
        `[  OK  ] Stopped ${fInfo.de} Display Manager.`,
        `[  OK  ] Unmounted /mnt/shared (LABEL=DUALBOOT_SHARED).`,
        `[  OK  ] Reached target Shutdown (${fInfo.name}).`,
        `[kvm]    Detached shared volume from ${fInfo.host} VM.`
      );
    }
    lines.push(
      `Booting \`${tInfo.grubLabel}'`,
      `Loading Linux ${tInfo.kernel} ...`,
      `Loading initial ramdisk ...`,
      `[  OK  ] Mounted LABEL=DUALBOOT_SHARED at /mnt/shared (Supabase sync).`,
      `[  OK  ] Started Network Manager (${finalNet === "egress" ? "vmbr20 authorized egress" : "vmbr10 isolated lab"}).`,
      `[  OK  ] Linked ~/shared → Documents, Downloads, Notes, Projects, Tools, Wordlists.`,
      `[  OK  ] Reached target ${bootMode === "terminal" ? "Multi-User System (TTY)" : "Graphical Interface"}.`
    );

    for (const ln of lines) {
      const safe = esc(ln).replace("[  OK  ]", `[  <span class="boot-ok">OK</span>  ]`);
      logEl.innerHTML += safe + "\n";
      screenEl.scrollTop = screenEl.scrollHeight;
      await new Promise((r) => setTimeout(r, 110));
    }

    await loadSharedFs().catch(() => {});
    await recordSessionEvent(targetOs, bootMode, finalNet, fInfo ? "switch" : "boot");

    activeOs = targetOs;
    cwd = HOME;
    menuOpen = false;
    menuCat = Object.keys(tInfo.cats)[0];
    termLogs = [
      { text: `${tInfo.name} — Kernel ${tInfo.kernel} (${finalNet === "egress" ? "VLAN 20 Egress" : "VLAN 10 Lab"})`, cls: "t-dim" },
      {
        text: prefs.kvmWsUrl
          ? `Live KVM WebSocket configured: ${prefs.kvmWsUrl} (run 'connect' to attach real shell)`
          : `Storage: real Supabase Postgres (~/shared). Shell: local POSIX engine (no raw network scans on GitHub Pages).`,
        cls: "t-warn",
      },
      { text: "Type 'help' for commands, 'neofetch' for OS info, 'switch' to dual-boot the other OS.", cls: "t-dim" },
      { text: "", cls: "" },
    ];
    windows = [];

    await new Promise((r) => setTimeout(r, 120));
    screenEl.hidden = true;

    if (bootMode === "terminal") {
      screen = "tty";
      render();
    } else {
      screen = "desktop";
      openWindow("terminal");
      render();
    }
  }

  /* ------------------------------------------------------------------
   * Desktop Window Manager
   * ------------------------------------------------------------------ */
  function openWindow(app, data = null) {
    const info = OS_INFO[activeOs];
    const existing = windows.find((w) => w.app === app && app !== "editor");
    if (existing) {
      existing.min = false;
      existing.z = ++zCounter;
      if (data) existing.data = data;
      activeWinId = existing.id;
      render();
      return;
    }

    const titles = {
      terminal: `${info.termName} — ${showPath(cwd)}`,
      files: `${info.fmName} — ${showPath(data?.path || HOME)}`,
      editor: `${info.editorName} — ${data?.path ? baseOf(data.path) : "untitled.txt"}`,
      monitor: `${info.monName}`,
      admin: "Admin Control Plane (Supabase)",
    };
    const dims = {
      terminal: { w: 720, h: 430, x: 108, y: 26 },
      files: { w: 680, h: 420, x: 136, y: 52 },
      editor: { w: 620, h: 400, x: 168, y: 74 },
      monitor: { w: 500, h: 330, x: 196, y: 88 },
      admin: { w: 860, h: 500, x: 96, y: 22 },
    };
    const d = dims[app] || { w: 600, h: 380, x: 110, y: 40 };
    const id = `${app}-${Date.now()}`;
    windows.push({
      id,
      app,
      title: titles[app] || app,
      x: Math.min(d.x, Math.max(0, window.innerWidth - d.w - 10)),
      y: Math.min(d.y, Math.max(0, window.innerHeight - d.h - 70)),
      w: Math.min(d.w, window.innerWidth - 8),
      h: Math.min(d.h, window.innerHeight - 70),
      z: ++zCounter,
      min: false,
      max: false,
      data: data || { path: HOME },
    });
    activeWinId = id;
    menuOpen = false;
    render();
    if (app === "admin") {
      loadAdminData().then(() => render()).catch((e) => notify(e.message));
    }
  }

  /* ------------------------------------------------------------------
   * POSIX Shell Engine (Pipes, Redirects, Real Supabase ~/shared)
   * ------------------------------------------------------------------ */
  function appendTerm(text, cls = "") {
    if (text === "") termLogs.push({ text: "", cls });
    else {
      for (const ln of String(text).split("\n")) {
        termLogs.push({ text: ln, cls });
      }
    }
    if (termLogs.length > 350) termLogs = termLogs.slice(-350);
  }

  function tokenize(s) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(s)) !== null) {
      out.push(m[1] ?? m[2] ?? m[3]);
    }
    return out;
  }

  async function runShellLine(raw) {
    const info = OS_INFO[activeOs];
    appendTerm(info.promptTop(showPath(cwd)), info.accentClass);
    appendTerm(`${info.promptBot}${raw}`);
    const line = raw.trim();
    if (!line) return;

    cmdHistory.push(line);
    if (cmdHistory.length > 80) cmdHistory.shift();
    histIdx = -1;

    // Optional live WebSocket passthrough
    if (liveWs && liveWs.readyState === WebSocket.OPEN) {
      liveWs.send(raw + "\n");
      return;
    }

    // Handle output redirection (> or >>) on the whole pipeline
    let redirect = null;
    let cmdPart = line;
    const redirMatch = line.match(/^(.*?)\s*(>>?)\s*(\S+)\s*$/);
    if (redirMatch && !redirMatch[1].endsWith("\\")) {
      cmdPart = redirMatch[1].trim();
      redirect = { append: redirMatch[2] === ">>", target: normPath(redirMatch[3]) };
    }

    const stages = cmdPart.split("|").map((s) => s.trim()).filter(Boolean);
    let pipeText = "";
    let lastErr = null;
    let didNavigate = false;

    for (const st of stages) {
      const res = await execSingleCmd(st, pipeText);
      if (res.navigated) { didNavigate = true; break; }
      if (res.err) { lastErr = res.err; pipeText = ""; break; }
      pipeText = res.out ?? "";
    }

    if (didNavigate) return;
    if (lastErr) {
      appendTerm(lastErr, "t-err");
      return;
    }

    if (redirect) {
      try {
        const parent = parentOf(redirect.target);
        if (parent && fsMap.get(parent)?.node_type !== "dir") {
          appendTerm(`bash: ${showPath(redirect.target)}: No such directory`, "t-err");
          return;
        }
        const prev = redirect.append && fsMap.get(redirect.target)?.node_type === "file"
          ? fsMap.get(redirect.target).content
          : "";
        await upsertFsNode(redirect.target, "file", prev + pipeText + (pipeText.endsWith("\n") || !pipeText ? "" : "\n"));
      } catch (e) {
        appendTerm(`write error: ${e.message}`, "t-err");
      }
      return;
    }

    if (pipeText) appendTerm(pipeText.replace(/\n$/, ""));
  }

  async function execSingleCmd(stage, stdin) {
    const info = OS_INFO[activeOs];
    const tokens = tokenize(stage).map((t) =>
      t.replace(/\$(\w+)/g, (_, v) => envVars[v] ?? "")
    );
    const cmd = (tokens[0] || "").toLowerCase();
    const args = tokens.slice(1);
    const flags = args.filter((a) => a.startsWith("-"));
    const pos = args.filter((a) => !a.startsWith("-"));

    if (cmd === "help") {
      return {
        out: [
          "Supported commands (real Supabase-synced ~/shared storage):",
          "  ls [-l|-a] [dir]   cd [dir]         pwd              tree [dir]",
          "  cat <file>         echo <text>      mkdir [-p] <d>   touch <f>",
          "  cp <src> <dst>     mv <src> <dst>   rm [-r] <path>   find [dir] [pat]",
          "  grep [-i|-n] <p>   head [-n N]      tail [-n N]      wc [-l|-w|-c]",
          "  nano|edit <file>   whoami | id | hostname | uname -a | date | uptime",
          "  env | export K=V   ip a | df -h | free -h | ps | history | clear",
          "  neofetch           switch (Kali<->Parrot)   reboot   poweroff|exit",
          "  connect            (attach configured KVM/Proxmox WSS gateway)",
          "  Pipes '|' and redirects '>' / '>>' are supported.",
        ].join("\n"),
      };
    }

    if (cmd === "clear") {
      termLogs = [];
      return { out: "" };
    }
    if (cmd === "pwd") return { out: cwd };
    if (cmd === "whoami") return { out: "labuser" };
    if (cmd === "hostname") return { out: info.host };
    if (cmd === "id") return { out: "uid=1000(labuser) gid=1000(labuser) groups=1000(labuser),27(sudo)" };
    if (cmd === "date") return { out: new Date().toString() };
    if (cmd === "uptime") return { out: ` ${new Date().toTimeString().slice(0, 8)} up 0:12,  1 user,  load average: 0.08, 0.05, 0.02` };
    if (cmd === "uname") {
      return {
        out: flags.some((f) => f.includes("a"))
          ? `Linux ${info.host} ${info.kernel} #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`
          : "Linux",
      };
    }
    if (cmd === "echo") return { out: args.join(" ") };
    if (cmd === "env") return { out: Object.entries(envVars).map(([k, v]) => `${k}=${v}`).join("\n") };
    if (cmd === "export") {
      for (const a of args) {
        const idx = a.indexOf("=");
        if (idx > 0) envVars[a.slice(0, idx)] = a.slice(idx + 1);
      }
      return { out: "" };
    }
    if (cmd === "history") {
      return { out: cmdHistory.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n") };
    }
    if (cmd === "ip") {
      const ip = netProfile === "egress" ? "172.20.4.18/24 (vmbr20)" : "10.10.20.14/24 (vmbr10 lab)";
      return { out: `1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8\n2: eth0: <BROADCAST,MULTICAST,UP>\n    inet ${ip}` };
    }
    if (cmd === "df") {
      const totalBytes = Array.from(fsMap.values()).reduce((s, n) => s + (n.content?.length || 0), 0);
      return { out: `Filesystem       Size  Used Avail Use% Mounted on\n/dev/sda1         40G   14G   26G  35% /\nSUPABASE_SHARED  100M  ${Math.max(1, Math.round(totalBytes / 1024))}K   99M   1% /mnt/shared` };
    }
    if (cmd === "free") {
      return { out: `              total        used        free\nMem:          2.0Gi       318Mi       1.7Gi\nSwap:         1.0Gi          0B       1.0Gi` };
    }
    if (cmd === "ps") {
      return { out: `  PID TTY          TIME CMD\n    1 ?        00:00:01 systemd\n  412 ?        00:00:00 xfce4-session\n  618 pts/0    00:00:00 zsh\n  642 pts/0    00:00:00 ps` };
    }
    if (cmd === "neofetch") {
      return {
        out: `${info.ascii}\n\nlabuser@${info.host}\nOS: ${info.name}\nKernel: ${info.kernel}\nDE: ${info.de}\nNetwork: ${netProfile === "egress" ? "VLAN 20 (Authorized Egress)" : "VLAN 10 (Isolated Lab)"}\nStorage: Supabase Postgres (/mnt/shared)\nAuth: ${profile?.email || "signed-in"} (${profile?.role || "user"})`,
      };
    }

    if (cmd === "ls") {
      const target = normPath(pos[0] || cwd);
      const node = fsMap.get(target);
      if (!node) return { err: `ls: cannot access '${pos[0] || target}': No such file or directory` };
      if (node.node_type === "file") return { out: baseOf(target) };
      const kids = listChildren(target);
      if (flags.some((f) => f.includes("l"))) {
        const lines = kids.map((k) => {
          const perm = k.node_type === "dir" ? "drwxr-xr-x" : "-rw-r--r--";
          const sz = String(k.node_type === "dir" ? 4096 : (k.content || "").length).padStart(6);
          const dt = (k.updated_at || "2026-12-24").slice(0, 10);
          return `${perm} 1 labuser labuser ${sz} ${dt} ${k.name}${k.node_type === "dir" ? "/" : ""}`;
        });
        return { out: lines.length ? lines.join("\n") : "" };
      }
      return { out: kids.map((k) => k.node_type === "dir" ? k.name + "/" : k.name).join("  ") };
    }

    if (cmd === "tree") {
      const root = normPath(pos[0] || cwd);
      if (fsMap.get(root)?.node_type !== "dir") return { err: `tree: '${pos[0] || root}': Not a directory` };
      const out = [showPath(root)];
      const walk = (d, pref) => {
        const kids = listChildren(d);
        kids.forEach((k, i) => {
          const last = i === kids.length - 1;
          out.push(`${pref}${last ? "└── " : "├── "}${k.name}`);
          if (k.node_type === "dir") walk(k.path, pref + (last ? "    " : "│   "));
        });
      };
      walk(root, "");
      return { out: out.join("\n") };
    }

    if (cmd === "cd") {
      const target = normPath(pos[0] || HOME);
      if (fsMap.get(target)?.node_type !== "dir") return { err: `cd: ${pos[0]}: No such directory` };
      cwd = target;
      const w = windows.find((x) => x.app === "terminal");
      if (w) w.title = `${info.termName} — ${showPath(cwd)}`;
      return { out: "" };
    }

    if (cmd === "cat") {
      if (!pos.length) return { out: stdin };
      if (pos[0] === "/etc/os-release") return { out: info.osRelease };
      const chunks = [];
      for (const pArg of pos) {
        const p = normPath(pArg);
        const n = fsMap.get(p);
        if (!n) return { err: `cat: ${pArg}: No such file or directory` };
        if (n.node_type === "dir") return { err: `cat: ${pArg}: Is a directory` };
        chunks.push(n.content || "");
      }
      return { out: chunks.join("") };
    }

    if (cmd === "mkdir") {
      if (!pos[0]) return { err: "mkdir: missing operand" };
      const target = normPath(pos[0]);
      try {
        if (flags.some((f) => f.includes("p"))) {
          const rel = target.slice(HOME.length).split("/").filter(Boolean);
          let cur = HOME;
          for (const seg of rel) {
            cur = `${cur}/${seg}`;
            if (!fsMap.has(cur)) await upsertFsNode(cur, "dir", "");
          }
        } else {
          const par = parentOf(target);
          if (par && fsMap.get(par)?.node_type !== "dir") return { err: `mkdir: cannot create '${pos[0]}': No such file or directory` };
          await upsertFsNode(target, "dir", "");
        }
        return { out: "" };
      } catch (e) {
        return { err: `mkdir: ${e.message}` };
      }
    }

    if (cmd === "touch") {
      if (!pos[0]) return { err: "touch: missing file operand" };
      const target = normPath(pos[0]);
      try {
        if (!fsMap.has(target)) await upsertFsNode(target, "file", "");
        return { out: "" };
      } catch (e) {
        return { err: `touch: ${e.message}` };
      }
    }

    if (cmd === "cp" || cmd === "mv") {
      if (pos.length < 2) return { err: `${cmd}: missing destination operand` };
      const src = normPath(pos[0]);
      let dst = normPath(pos[1]);
      const srcNode = fsMap.get(src);
      if (!srcNode || srcNode.node_type !== "file") return { err: `${cmd}: '${pos[0]}': No such file` };
      if (fsMap.get(dst)?.node_type === "dir") dst = `${dst}/${baseOf(src)}`;
      try {
        await upsertFsNode(dst, "file", srcNode.content || "");
        if (cmd === "mv") await removeFsNode(src);
        return { out: "" };
      } catch (e) {
        return { err: `${cmd}: ${e.message}` };
      }
    }

    if (cmd === "rm") {
      if (!pos[0]) return { err: "rm: missing operand" };
      const target = normPath(pos[0]);
      const node = fsMap.get(target);
      if (!node) return { err: `rm: cannot remove '${pos[0]}': No such file or directory` };
      if (node.node_type === "dir" && !flags.some((f) => f.includes("r"))) {
        return { err: `rm: cannot remove '${pos[0]}': Is a directory (use -r)` };
      }
      try {
        await removeFsNode(target);
        return { out: "" };
      } catch (e) {
        return { err: `rm: ${e.message}` };
      }
    }

    if (cmd === "grep") {
      const pat = pos[0];
      if (!pat) return { err: "grep: missing pattern" };
      const src = pos[1] ? fsMap.get(normPath(pos[1]))?.content ?? "" : stdin;
      const re = new RegExp(pat, flags.some((f) => f.includes("i")) ? "i" : "");
      const showN = flags.some((f) => f.includes("n"));
      const lines = src.split("\n");
      const matched = [];
      lines.forEach((l, i) => {
        if (re.test(l)) matched.push(showN ? `${i + 1}:${l}` : l);
      });
      return { out: matched.join("\n") };
    }

    if (cmd === "head" || cmd === "tail") {
      const nFlagIdx = args.indexOf("-n");
      const count = nFlagIdx >= 0 ? parseInt(args[nFlagIdx + 1], 10) || 10 : 10;
      const fileArg = pos.find((a) => !/^\d+$/.test(a));
      const src = fileArg ? fsMap.get(normPath(fileArg))?.content ?? "" : stdin;
      const lines = src.replace(/\n$/, "").split("\n");
      return { out: (cmd === "head" ? lines.slice(0, count) : lines.slice(-count)).join("\n") };
    }

    if (cmd === "wc") {
      const src = pos[0] ? fsMap.get(normPath(pos[0]))?.content ?? "" : stdin;
      const lines = src ? src.replace(/\n$/, "").split("\n").length : 0;
      const words = src.trim() ? src.trim().split(/\s+/).length : 0;
      const bytes = src.length;
      if (flags.includes("-l")) return { out: String(lines) };
      if (flags.includes("-w")) return { out: String(words) };
      if (flags.includes("-c")) return { out: String(bytes) };
      return { out: `${lines} ${words} ${bytes}` };
    }

    if (cmd === "find") {
      const root = normPath(pos[0] || cwd);
      const q = (pos[1] || "").toLowerCase();
      const hits = Array.from(fsMap.keys()).filter((p) => p.startsWith(root) && (!q || p.toLowerCase().includes(q)));
      return { out: hits.map(showPath).join("\n") };
    }

    if (cmd === "nano" || cmd === "edit" || cmd === "vi" || cmd === "vim") {
      const p = normPath(pos[0] || "untitled.txt");
      openWindow("editor", { path: p });
      return { out: `Opened ${showPath(p)} in ${info.editorName}` };
    }

    if (cmd === "switch") {
      const other = activeOs === "kali" ? "parrot" : "kali";
      bootOs(other, activeOs, netProfile);
      return { navigated: true };
    }
    if (cmd === "reboot") {
      bootOs(activeOs, activeOs, netProfile);
      return { navigated: true };
    }
    if (cmd === "poweroff" || cmd === "exit" || cmd === "shutdown") {
      await recordSessionEvent(activeOs, bootMode, netProfile, "poweroff");
      screen = "grub";
      grubIdx = activeOs === "kali" ? 0 : 1;
      render();
      return { navigated: true };
    }

    if (cmd === "connect") {
      if (!prefs.kvmWsUrl) {
        return { err: "No KVM/Proxmox WSS gateway URL configured. Open Settings to attach a real Linux server." };
      }
      try {
        liveWs = new WebSocket(`${prefs.kvmWsUrl}?token=${encodeURIComponent(session?.access_token || "")}&os=${activeOs}`);
        liveWs.onopen = () => { appendTerm("[ws] Connected to live KVM shell.", "t-ok"); renderTermOnly(); };
        liveWs.onmessage = (ev) => { appendTerm(String(ev.data)); renderTermOnly(); };
        liveWs.onerror = () => { appendTerm("[ws] Connection failed (check gateway URL/TLS).", "t-err"); renderTermOnly(); };
        liveWs.onclose = () => { appendTerm("[ws] Remote shell disconnected.", "t-warn"); liveWs = null; renderTermOnly(); };
        return { out: `Connecting to ${prefs.kvmWsUrl}...` };
      } catch (e) {
        return { err: `ws error: ${e.message}` };
      }
    }

    if (REMOTE_ONLY_CMDS.has(cmd)) {
      return {
        err: `'${cmd}' requires a real Linux kernel & network stack. GitHub Pages / Supabase cannot execute binaries or real network scans. Connect a Proxmox/KVM gateway in Settings and run 'connect'.`,
      };
    }

    return { err: `bash: ${cmd}: command not found (type 'help')` };
  }

  /* ------------------------------------------------------------------
   * Rendering Dispatch
   * ------------------------------------------------------------------ */
  function render() {
    const root = document.getElementById("root");
    if (screen === "login") renderLogin(root);
    else if (screen === "grub") renderGrub(root);
    else if (screen === "tty") renderTtyFull(root);
    else renderDesktop(root);
  }

  /* ---- 1. LightDM Real Auth Screen ---- */
  function renderLogin(root) {
    root.innerHTML = `
      <div class="lightdm">
        <div class="lightdm-bar">
          <span>dualboot-cloud</span>
          <div class="lightdm-bar-right">
            <button class="bar-text-btn" type="button" id="loginSettingsBtn">Settings</button>
            <span id="liveClock">${esc(clockStr())}</span>
          </div>
        </div>

        <div class="lightdm-center">
          <div class="greeter-card">
            <div class="greeter-head">
              <div class="greeter-avatar">${ICONS.kali}</div>
              <h1>DualBoot Cloud</h1>
              <p>Kali Linux &amp; Parrot OS • Supabase Auth</p>
            </div>

            <div class="greeter-tabs">
              <button type="button" class="greeter-tab ${authTab === "signin" ? "active" : ""}" data-tab="signin">Sign In</button>
              <button type="button" class="greeter-tab ${authTab === "signup" ? "active" : ""}" data-tab="signup">Create Account</button>
              <button type="button" class="greeter-tab ${authTab === "reset" ? "active" : ""}" data-tab="reset">Reset</button>
            </div>

            <form class="greeter-body" id="authForm">
              ${authMsg ? `<div class="msg-box ${authMsg.type}">${esc(authMsg.text)}</div>` : ""}
              <div class="field">
                <label for="authEmail">Email Address</label>
                <input id="authEmail" class="input" type="email" required autocomplete="email" placeholder="user@example.com" />
              </div>
              ${authTab !== "reset" ? `
              <div class="field">
                <label for="authPass">Password</label>
                <input id="authPass" class="input" type="password" required minlength="6" autocomplete="${authTab === "signup" ? "new-password" : "current-password"}" placeholder="Minimum 6 characters" />
              </div>` : ""}
              <button id="authSubmitBtn" class="sys-btn sys-btn-primary" type="submit" style="width:100%;padding:8px;">
                ${authTab === "signin" ? "Log In" : authTab === "signup" ? "Create Real Account" : "Send Reset Link"}
              </button>
              <p style="margin:11px 0 0;font-size:11px;color:var(--text-muted);line-height:1.45;">
                Accounts, roles, and <code>~/shared</code> files are stored in real <strong>Supabase Postgres</strong> with Row Level Security.
                New signups start as <code>user / free</code>.
              </p>
            </form>

            <div class="greeter-foot">
              <span>Live DB: bouylybhujtcbyspooqm</span>
              <a href="${REPO_URL}" target="_blank" rel="noopener">GitHub Repo</a>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById("loginSettingsBtn").addEventListener("click", openSettingsDialog);
    root.querySelectorAll(".greeter-tab").forEach((t) => {
      t.addEventListener("click", () => {
        authTab = t.dataset.tab;
        authMsg = null;
        renderLogin(root);
      });
    });

    document.getElementById("authForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("authEmail").value.trim();
      const passEl = document.getElementById("authPass");
      const pass = passEl ? passEl.value : "";
      const btn = document.getElementById("authSubmitBtn");
      btn.disabled = true;
      btn.textContent = "Please wait...";
      authMsg = null;

      try {
        if (authTab === "signin") {
          await sbSignIn(email, pass);
          screen = "grub";
          render();
        } else if (authTab === "signup") {
          const res = await sbSignUp(email, pass);
          if (res.confirmed) {
            screen = "grub";
            render();
          } else {
            authTab = "signin";
            authMsg = { type: "ok", text: "Account created! Check your email to confirm, then sign in." };
            renderLogin(root);
          }
        } else {
          await sbResetPassword(email);
          authMsg = { type: "ok", text: "Password reset link sent (if the email is registered)." };
          renderLogin(root);
        }
      } catch (err) {
        authMsg = { type: "err", text: err.message || "Authentication failed." };
        renderLogin(root);
      }
    });
  }

  /* ---- 2. Authentic Classic GNU GRUB 2 ---- */
  function renderGrub(root) {
    const entries = [
      { id: "kali", label: "Kali GNU/Linux" },
      { id: "parrot", label: "Parrot Security 6.x (Kernel 6.11-parrot1-amd64)" },
      { id: "settings", label: "UEFI Firmware Settings (Backend / KVM Gateway)" },
    ];
    const egressOk = canUseEgress();

    root.innerHTML = `
      <div class="grub-screen">
        <div class="grub-center">
          <p class="grub-title">GNU GRUB  version 2.12</p>
          <div class="grub-box" role="listbox">
            ${entries
              .map(
                (en, i) => `
              <button type="button" class="grub-item ${grubIdx === i ? "selected" : ""}" data-grub="${i}">
                ${grubIdx === i ? "*" : " "}${esc(en.label)}
              </button>`
              )
              .join("")}
          </div>
          <p class="grub-help">
            Use the ↑ and ↓ keys to select which entry is highlighted.<br/>
            Press enter to boot the selected OS, or double-tap an entry on mobile.
          </p>
        </div>

        <div class="grub-meta-bar">
          <div class="grub-inline-group">
            <span>User: <strong>${esc(profile?.email || session?.user?.email)}</strong></span>
            <span class="tag ${profile?.role === "admin" ? "tag-warn" : "tag-ok"}">${esc((profile?.role || "user").toUpperCase())} / ${esc((profile?.tier || "free").toUpperCase())}</span>
          </div>

          <div class="grub-inline-group">
            <button type="button" class="sys-btn sys-btn-sm ${bootMode === "desktop" ? "sys-btn-primary" : ""}" id="gModeDesk">Desktop GUI</button>
            <button type="button" class="sys-btn sys-btn-sm ${bootMode === "terminal" ? "sys-btn-primary" : ""}" id="gModeTerm">TTY Terminal</button>
            <button type="button" class="sys-btn sys-btn-sm ${netProfile === "lab" ? "sys-btn-parrot" : ""}" id="gNetLab">VLAN 10 Lab</button>
            <button type="button" class="sys-btn sys-btn-sm ${netProfile === "egress" ? "sys-btn-primary" : ""}" id="gNetEg" ${egressOk ? "" : "disabled title='Requires Paid + KYC Verified or Admin'"}>VLAN 20 Egress${egressOk ? "" : " (locked)"}</button>
            <button type="button" class="sys-btn sys-btn-sm sys-btn-primary" id="gBootBtn">Boot Selected</button>
            <button type="button" class="sys-btn sys-btn-sm" id="gLogoutBtn">Sign Out</button>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-grub]").forEach((btn) => {
      btn.addEventListener("click", () => {
        grubIdx = Number(btn.dataset.grub);
        renderGrub(root);
      });
      btn.addEventListener("dblclick", () => triggerGrubSelection(Number(btn.dataset.grub)));
    });
    document.getElementById("gModeDesk").addEventListener("click", () => { bootMode = "desktop"; renderGrub(root); });
    document.getElementById("gModeTerm").addEventListener("click", () => { bootMode = "terminal"; renderGrub(root); });
    document.getElementById("gNetLab").addEventListener("click", () => { netProfile = "lab"; renderGrub(root); });
    document.getElementById("gNetEg").addEventListener("click", () => { if (egressOk) { netProfile = "egress"; renderGrub(root); } });
    document.getElementById("gBootBtn").addEventListener("click", () => triggerGrubSelection(grubIdx));
    document.getElementById("gLogoutBtn").addEventListener("click", sbSignOut);
  }

  function triggerGrubSelection(idx) {
    if (idx === 2) return openSettingsDialog();
    const target = idx === 1 ? "parrot" : "kali";
    bootOs(target, null, netProfile);
  }

  /* ---- 3. Fullscreen TTY Mode (Weakest Laptops & Phones) ---- */
  function renderTtyFull(root) {
    const info = OS_INFO[activeOs];
    const other = activeOs === "kali" ? "parrot" : "kali";
    root.innerHTML = `
      <div class="tty-full">
        <div class="tty-topbar">
          <div class="row">
            <strong>${esc(info.name)} (TTY1)</strong>
            <span class="tag ${netProfile === "egress" ? "tag-kali" : "tag-ok"}">${netProfile === "egress" ? "VLAN 20" : "VLAN 10"}</span>
          </div>
          <div class="row">
            <button type="button" class="sys-btn sys-btn-sm" id="ttyToGui">Start GUI</button>
            <button type="button" class="sys-btn sys-btn-sm" id="ttySwitch">Switch → ${OS_INFO[other].shortName}</button>
            <button type="button" class="sys-btn sys-btn-sm" id="ttyGrub">GRUB</button>
          </div>
        </div>
        <div id="ttyMount" class="term-wrap" style="flex:1;min-height:0;"></div>
      </div>
    `;
    document.getElementById("ttyToGui").addEventListener("click", () => {
      bootMode = "desktop";
      screen = "desktop";
      openWindow("terminal");
      render();
    });
    document.getElementById("ttySwitch").addEventListener("click", () => bootOs(other, activeOs, netProfile));
    document.getElementById("ttyGrub").addEventListener("click", () => { screen = "grub"; render(); });
    mountTerminal(document.getElementById("ttyMount"), info);
  }

  /* ---- 4. Authentic Kali XFCE / Parrot MATE Desktop ---- */
  function renderDesktop(root) {
    const info = OS_INFO[activeOs];
    const other = activeOs === "kali" ? "parrot" : "kali";
    const isParrot = activeOs === "parrot";
    const topTasks = windows.map((w) => `
      <button type="button" class="panel-btn ${w.id === activeWinId && !w.min ? "task-active" : ""}" data-focus-win="${w.id}">
        ${esc(w.title.split(" — ")[0])}
      </button>
    `).join("");

    const menuHtml = menuOpen ? renderAppMenu(info, other) : "";

    const deskIcons = `
      <div class="desktop-icons">
        <button class="desk-icon" type="button" data-open-app="files">${ICONS.folder}<span>shared</span></button>
        <button class="desk-icon" type="button" data-open-app="terminal">${ICONS.term}<span>${esc(info.termName)}</span></button>
        <button class="desk-icon" type="button" data-open-app="editor">${ICONS.editor}<span>${esc(info.editorName)}</span></button>
        <button class="desk-icon" type="button" data-open-app="monitor">${ICONS.monitor}<span>${esc(info.monName)}</span></button>
        <button class="desk-icon" type="button" id="deskSwitchBtn">${ICONS.switchOs}<span>${esc(OS_INFO[other].shortName)}</span></button>
        ${profile?.role === "admin" ? `<button class="desk-icon" type="button" data-open-app="admin">${ICONS.shield}<span>Admin</span></button>` : ""}
      </div>
    `;

    const winHtml = windows
      .filter((w) => !w.min)
      .sort((a, b) => a.z - b.z)
      .map(
        (w) => `
        <div class="os-win ${w.max ? "maximized" : ""}" data-win-id="${w.id}" style="left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px;z-index:${w.z};">
          <div class="os-win-bar" data-drag-win="${w.id}">
            <span>${esc(w.title)}</span>
            <div class="win-ctls">
              <button class="win-ctl" type="button" data-min-win="${w.id}" title="Minimize">_</button>
              <button class="win-ctl" type="button" data-max-win="${w.id}" title="Maximize">□</button>
              <button class="win-ctl close" type="button" data-close-win="${w.id}" title="Close">×</button>
            </div>
          </div>
          <div class="os-win-body" id="win-body-${w.id}"></div>
        </div>`
      )
      .join("");

    root.innerHTML = `
      <div class="os-shell ${activeOs}">
        <div class="os-panel os-panel-top">
          <div class="panel-left">
            <button type="button" class="panel-btn ${menuOpen ? "active" : ""}" id="appMenuToggle">
              ${isParrot ? "Applications" : `${ICONS.kali}<span>Menu</span>`}
            </button>
            ${isParrot ? `<button type="button" class="panel-btn hide-sm" data-open-app="files">Places</button>` : ""}
            <button type="button" class="panel-btn" data-open-app="terminal" title="${esc(info.termName)}">${ICONS.term}</button>
            <button type="button" class="panel-btn hide-sm" data-open-app="files" title="${esc(info.fmName)}">${ICONS.folder}</button>
            ${!isParrot ? `<div class="ws-strip hide-sm"><span class="ws-box current">1</span><span class="ws-box">2</span><span class="ws-box">3</span><span class="ws-box">4</span></div>` : ""}
          </div>

          ${!isParrot ? `<div class="panel-tasks">${topTasks}</div>` : `<div></div>`}

          <div class="panel-right">
            ${isParrot ? `<span class="tray-pill hide-sm">AnonSurf: OFF</span>` : ""}
            <span class="tray-pill">${netProfile === "egress" ? "VLAN 20" : "VLAN 10"}</span>
            <button type="button" class="panel-btn hide-sm" id="topSettingsBtn" title="Settings">Settings</button>
            <span id="liveClock" class="tray-pill">${esc(clockStr())}</span>
            <button type="button" class="panel-btn" id="topPowerBtn" title="Switch OS / Sign Out">⏻</button>
          </div>
        </div>

        ${menuHtml}

        <div class="desktop-canvas" id="desktopCanvas">
          <div class="wallpaper-mark">
            <pre style="font-family:var(--font-mono);font-size:13px;line-height:1.15;color:${isParrot ? "#5bc7bb" : "#5a8fe8"};margin:0;">${esc(info.ascii)}</pre>
          </div>
          ${deskIcons}
          ${winHtml}
        </div>

        ${isParrot ? `
        <div class="os-panel os-panel-bottom">
          <div class="panel-left">
            <button type="button" class="panel-btn" id="showDesktopBtn" title="Show Desktop">▭</button>
          </div>
          <div class="panel-tasks">${topTasks}</div>
          <div class="panel-right">
            <div class="ws-strip"><span class="ws-box current">1</span><span class="ws-box">2</span><span class="ws-box">3</span><span class="ws-box">4</span></div>
          </div>
        </div>` : ""}
      </div>
    `;

    // Wire panel controls
    document.getElementById("appMenuToggle").addEventListener("click", (e) => {
      e.stopPropagation();
      menuOpen = !menuOpen;
      render();
    });
    document.getElementById("deskSwitchBtn").addEventListener("click", () => bootOs(other, activeOs, netProfile));
    document.getElementById("topPowerBtn").addEventListener("click", openPowerMenu);
    const tsBtn = document.getElementById("topSettingsBtn");
    if (tsBtn) tsBtn.addEventListener("click", openSettingsDialog);
    const sdBtn = document.getElementById("showDesktopBtn");
    if (sdBtn) sdBtn.addEventListener("click", () => { windows.forEach((w) => (w.min = true)); render(); });

    root.querySelectorAll("[data-open-app]").forEach((el) => {
      el.addEventListener("click", () => openWindow(el.dataset.openApp));
    });
    root.querySelectorAll("[data-focus-win]").forEach((el) => {
      el.addEventListener("click", () => {
        const w = windows.find((x) => x.id === el.dataset.focusWin);
        if (!w) return;
        if (w.id === activeWinId && !w.min) w.min = true;
        else { w.min = false; w.z = ++zCounter; activeWinId = w.id; }
        render();
      });
    });

    // Window buttons + bring-to-front + dragging
    root.querySelectorAll("[data-win-id]").forEach((el) => {
      el.addEventListener("mousedown", () => {
        const w = windows.find((x) => x.id === el.dataset.winId);
        if (w && w.id !== activeWinId) {
          w.z = ++zCounter;
          activeWinId = w.id;
          el.style.zIndex = String(w.z);
        }
      });
    });
    root.querySelectorAll("[data-min-win]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const w = windows.find((x) => x.id === b.dataset.minWin);
        if (w) w.min = true;
        render();
      });
    });
    root.querySelectorAll("[data-max-win]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        const w = windows.find((x) => x.id === b.dataset.maxWin);
        if (w) w.max = !w.max;
        render();
      });
    });
    root.querySelectorAll("[data-close-win]").forEach((b) => {
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        windows = windows.filter((x) => x.id !== b.dataset.closeWin);
        render();
      });
    });
    root.querySelectorAll("[data-drag-win]").forEach((bar) => {
      bar.addEventListener("mousedown", (e) => {
        if (e.target.closest("button") || window.innerWidth <= 720) return;
        const w = windows.find((x) => x.id === bar.dataset.dragWin);
        if (!w || w.max) return;
        const startX = e.clientX, startY = e.clientY, origX = w.x, origY = w.y;
        const onMove = (ev) => {
          w.x = Math.max(0, origX + (ev.clientX - startX));
          w.y = Math.max(0, origY + (ev.clientY - startY));
          const el = root.querySelector(`[data-win-id="${w.id}"]`);
          if (el) { el.style.left = w.x + "px"; el.style.top = w.y + "px"; }
        };
        const onUp = () => {
          window.removeEventListener("mousemove", onMove);
          window.removeEventListener("mouseup", onUp);
        };
        window.addEventListener("mousemove", onMove);
        window.addEventListener("mouseup", onUp);
      });
    });

    // Menu category & item events
    if (menuOpen) {
      root.querySelectorAll("[data-menu-cat]").forEach((c) => {
        c.addEventListener("click", (e) => {
          e.stopPropagation();
          menuCat = c.dataset.menuCat;
          render();
        });
      });
      root.querySelectorAll("[data-menu-tool]").forEach((t) => {
        t.addEventListener("click", () => {
          const tool = t.dataset.menuTool;
          menuOpen = false;
          openWindow("terminal");
          appendTerm(`# Launching ${tool} (requires live Proxmox/KVM server for real binary execution)`, "t-warn");
          render();
        });
      });
      const mSw = document.getElementById("menuSwitchBtn");
      if (mSw) mSw.addEventListener("click", () => bootOs(other, activeOs, netProfile));
      const mGrub = document.getElementById("menuGrubBtn");
      if (mGrub) mGrub.addEventListener("click", () => { menuOpen = false; screen = "grub"; render(); });
      const mOut = document.getElementById("menuLogoutBtn");
      if (mOut) mOut.addEventListener("click", sbSignOut);
      document.getElementById("desktopCanvas").addEventListener("click", () => {
        if (menuOpen) { menuOpen = false; render(); }
      }, { once: true });
    }

    // Mount active window contents
    for (const w of windows) {
      if (w.min) continue;
      const body = document.getElementById(`win-body-${w.id}`);
      if (!body) continue;
      if (w.app === "terminal") mountTerminal(body, info);
      else if (w.app === "files") mountFileManager(body, w, info);
      else if (w.app === "editor") mountEditor(body, w, info);
      else if (w.app === "monitor") mountMonitor(body, info);
      else if (w.app === "admin") mountAdminWindow(body);
    }
  }

  function renderAppMenu(info, other) {
    const cats = Object.keys(info.cats);
    if (!menuCat || !info.cats[menuCat]) menuCat = cats[0];
    const items = info.cats[menuCat] || [];
    return `
      <div class="app-menu" id="appMenuDrop">
        <div class="app-menu-head">
          <strong>${esc(profile?.email || "labuser")}</strong>
          <span class="tag ${info.tagClass}">${esc(info.shortName)}</span>
        </div>
        <div class="app-menu-body">
          <div class="app-cats">
            <button type="button" class="app-cat" data-open-app="terminal">▸ ${esc(info.termName)}</button>
            <button type="button" class="app-cat" data-open-app="files">▸ ${esc(info.fmName)}</button>
            <button type="button" class="app-cat" data-open-app="editor">▸ ${esc(info.editorName)}</button>
            <button type="button" class="app-cat" data-open-app="monitor">▸ ${esc(info.monName)}</button>
            ${profile?.role === "admin" ? `<button type="button" class="app-cat" data-open-app="admin">▸ Admin Console</button>` : ""}
            <hr style="border:0;border-top:1px solid #2b323f;margin:5px 0;"/>
            ${cats.map((c) => `<button type="button" class="app-cat ${menuCat === c ? "active" : ""}" data-menu-cat="${esc(c)}">${esc(c)}</button>`).join("")}
          </div>
          <div class="app-items">
            ${items.map((t) => `<button type="button" class="app-item" data-menu-tool="${esc(t)}"><span>${esc(t)}</span><small>CLI</small></button>`).join("")}
          </div>
        </div>
        <div class="app-menu-foot">
          <button type="button" class="sys-btn sys-btn-sm" id="menuSwitchBtn">Switch → ${esc(OS_INFO[other].shortName)}</button>
          <div class="row">
            <button type="button" class="sys-btn sys-btn-sm" id="menuGrubBtn">GRUB</button>
            <button type="button" class="sys-btn sys-btn-sm sys-btn-danger" id="menuLogoutBtn">Log Out</button>
          </div>
        </div>
      </div>
    `;
  }

  function openPowerMenu() {
    const other = activeOs === "kali" ? "parrot" : "kali";
    openDialog(
      "Session Power Options",
      `
      <p style="margin:0 0 12px;color:var(--text-dim);">Signed in as <strong>${esc(profile?.email)}</strong> (${esc(profile?.role)} / ${esc(profile?.tier)})</p>
      <div class="row">
        <button id="pwSwitch" class="sys-btn sys-btn-primary" type="button">Dual-Boot Switch → ${esc(OS_INFO[other].shortName)}</button>
        <button id="pwReboot" class="sys-btn" type="button">Reboot ${esc(OS_INFO[activeOs].shortName)}</button>
        <button id="pwGrub" class="sys-btn" type="button">Power Off to GRUB</button>
        <button id="pwSettings" class="sys-btn" type="button">Connection Settings</button>
        <button id="pwLogout" class="sys-btn sys-btn-danger" type="button">Sign Out</button>
      </div>`
    );
    document.getElementById("pwSwitch").addEventListener("click", () => { closeDialog(); bootOs(other, activeOs, netProfile); });
    document.getElementById("pwReboot").addEventListener("click", () => { closeDialog(); bootOs(activeOs, activeOs, netProfile); });
    document.getElementById("pwGrub").addEventListener("click", async () => { closeDialog(); await recordSessionEvent(activeOs, bootMode, netProfile, "poweroff"); screen = "grub"; render(); });
    document.getElementById("pwSettings").addEventListener("click", openSettingsDialog);
    document.getElementById("pwLogout").addEventListener("click", () => { closeDialog(); sbSignOut(); });
  }

  /* ---- App: Terminal ---- */
  function mountTerminal(container, info) {
    container.innerHTML = `
      <div class="term-wrap">
        <div class="term-out" id="termOut"></div>
        <form class="term-prompt-block" id="termForm" autocomplete="off">
          <div class="term-prompt-top ${info.accentClass}" id="termTop">${esc(info.promptTop(showPath(cwd)))}</div>
          <div class="term-prompt-line">
            <span class="${info.accentClass}" style="white-space:pre;">${esc(info.promptBot)}</span>
            <input id="termIn" class="term-input" type="text" autocapitalize="none" autocorrect="off" spellcheck="false" />
          </div>
        </form>
        <div class="touch-bar">
          <button type="button" class="tkey" data-tk="ESC">ESC</button>
          <button type="button" class="tkey" data-tk="TAB">TAB</button>
          <button type="button" class="tkey ${ctrlArmed ? "armed" : ""}" data-tk="CTRL">CTRL</button>
          <button type="button" class="tkey ${altArmed ? "armed" : ""}" data-tk="ALT">ALT</button>
          <button type="button" class="tkey" data-tk="UP">↑</button>
          <button type="button" class="tkey" data-tk="DOWN">↓</button>
          <button type="button" class="tkey" data-tk="|">|</button>
          <button type="button" class="tkey" data-tk="/">/</button>
          <button type="button" class="tkey" data-tk="~">~</button>
          <button type="button" class="tkey" data-tk=">">&gt;</button>
          <button type="button" class="tkey" data-tk="PASTE">PASTE</button>
        </div>
      </div>
    `;
    renderTermOnly();
    const input = container.querySelector("#termIn");
    input.focus();
    container.querySelector("#termOut").addEventListener("click", () => input.focus());

    container.querySelector("#termForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = "";
      await runShellLine(val);
      renderTermOnly();
      const top = container.querySelector("#termTop");
      if (top) top.textContent = info.promptTop(showPath(cwd));
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        if (!cmdHistory.length) return;
        histIdx = histIdx === -1 ? cmdHistory.length - 1 : Math.max(0, histIdx - 1);
        input.value = cmdHistory[histIdx];
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        if (histIdx === -1) return;
        histIdx += 1;
        if (histIdx >= cmdHistory.length) { histIdx = -1; input.value = ""; }
        else input.value = cmdHistory[histIdx];
      } else if (e.key === "Tab") {
        e.preventDefault();
        const parts = input.value.split(/\s+/);
        const last = parts[parts.length - 1] || "";
        const match = listChildren(cwd).find((c) => c.name.toLowerCase().startsWith(last.toLowerCase()));
        if (match) { parts[parts.length - 1] = match.name; input.value = parts.join(" "); }
      }
    });

    container.querySelectorAll("[data-tk]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const k = btn.dataset.tk;
        if (k === "ESC") { input.value = ""; ctrlArmed = false; altArmed = false; }
        else if (k === "CTRL") { ctrlArmed = !ctrlArmed; btn.classList.toggle("armed", ctrlArmed); }
        else if (k === "ALT") { altArmed = !altArmed; btn.classList.toggle("armed", altArmed); }
        else if (k === "UP" && cmdHistory.length) {
          histIdx = histIdx === -1 ? cmdHistory.length - 1 : Math.max(0, histIdx - 1);
          input.value = cmdHistory[histIdx];
        } else if (k === "DOWN" && histIdx !== -1) {
          histIdx += 1;
          if (histIdx >= cmdHistory.length) { histIdx = -1; input.value = ""; }
          else input.value = cmdHistory[histIdx];
        } else if (k === "TAB") {
          const parts = input.value.split(/\s+/);
          const last = parts[parts.length - 1] || "";
          const match = listChildren(cwd).find((c) => c.name.toLowerCase().startsWith(last.toLowerCase()));
          if (match) { parts[parts.length - 1] = match.name; input.value = parts.join(" "); }
        } else if (k === "PASTE") {
          try { input.value += await navigator.clipboard.readText(); } catch { notify("Long-press input to paste."); }
        } else input.value += k;
        input.focus();
      });
    });
  }

  function renderTermOnly() {
    const out = document.getElementById("termOut");
    if (!out) return;
    out.innerHTML = termLogs.map((l) => `<div class="t-line ${esc(l.cls)}">${esc(l.text)}</div>`).join("");
    out.scrollTop = out.scrollHeight;
  }

  /* ---- App: Thunar / Caja File Manager (Real Supabase Postgres) ---- */
  function mountFileManager(container, win, info) {
    const curPath = fsMap.get(win.data?.path)?.node_type === "dir" ? win.data.path : HOME;
    const kids = listChildren(curPath);
    const up = parentOf(curPath);
    const places = [HOME, `${HOME}/Documents`, `${HOME}/Downloads`, `${HOME}/Notes`, `${HOME}/Projects`, `${HOME}/Tools`, `${HOME}/Wordlists`];

    container.innerHTML = `
      <div class="fm-wrap">
        <div class="fm-toolbar">
          <button type="button" class="sys-btn sys-btn-sm" id="fmUp-${win.id}" ${up ? "" : "disabled"}>↑ Up</button>
          <div class="fm-path">${esc(showPath(curPath))}</div>
          <button type="button" class="sys-btn sys-btn-sm" id="fmMkdir-${win.id}">+ Folder</button>
          <button type="button" class="sys-btn sys-btn-sm" id="fmNew-${win.id}">+ File</button>
          <button type="button" class="sys-btn sys-btn-sm" id="fmRef-${win.id}">Refresh</button>
        </div>
        <div class="fm-body">
          <div class="fm-places">
            ${places.map((p) => `<button type="button" class="fm-place ${p === curPath ? "active" : ""}" data-place="${esc(p)}">${esc(p === HOME ? "shared" : baseOf(p))}</button>`).join("")}
          </div>
          <div class="fm-list">
            ${kids
              .map(
                (k) => `
              <div class="fm-row">
                <button type="button" class="fm-name-btn" data-open-path="${esc(k.path)}" data-open-type="${esc(k.node_type)}">
                  ${k.node_type === "dir" ? "[DIR] " : "[TXT] "}${esc(k.name)}
                </button>
                <div class="row">
                  <span style="color:var(--text-muted);">${k.node_type === "file" ? `${(k.content || "").length} B` : ""}</span>
                  <button type="button" class="sys-btn sys-btn-sm sys-btn-danger" data-del-path="${esc(k.path)}">Del</button>
                </div>
              </div>`
              )
              .join("") || `<div style="color:var(--text-muted);padding:10px;">Empty directory</div>`}
          </div>
        </div>
      </div>
    `;

    const refresh = () => { win.title = `${info.fmName} — ${showPath(win.data.path)}`; render(); };
    const upBtn = container.querySelector(`#fmUp-${win.id}`);
    if (upBtn) upBtn.addEventListener("click", () => { win.data.path = up; refresh(); });
    container.querySelector(`#fmRef-${win.id}`).addEventListener("click", async () => { await loadSharedFs(); refresh(); });
    container.querySelector(`#fmMkdir-${win.id}`).addEventListener("click", async () => {
      const name = (prompt("Folder name:") || "").replace(/[\\/]/g, "").trim();
      if (!name) return;
      try { await upsertFsNode(`${curPath}/${name}`, "dir", ""); refresh(); } catch (e) { notify(e.message); }
    });
    container.querySelector(`#fmNew-${win.id}`).addEventListener("click", async () => {
      const name = (prompt("Filename (e.g. notes.txt):") || "").replace(/[\\/]/g, "").trim();
      if (!name) return;
      try {
        await upsertFsNode(`${curPath}/${name}`, "file", "");
        openWindow("editor", { path: `${curPath}/${name}` });
      } catch (e) { notify(e.message); }
    });
    container.querySelectorAll("[data-place]").forEach((b) => {
      b.addEventListener("click", () => { win.data.path = b.dataset.place; refresh(); });
    });
    container.querySelectorAll("[data-open-path]").forEach((b) => {
      b.addEventListener("click", () => {
        if (b.dataset.openType === "dir") { win.data.path = b.dataset.openPath; refresh(); }
        else openWindow("editor", { path: b.dataset.openPath });
      });
    });
    container.querySelectorAll("[data-del-path]").forEach((b) => {
      b.addEventListener("click", async () => {
        try { await removeFsNode(b.dataset.delPath); refresh(); } catch (e) { notify(e.message); }
      });
    });
  }

  /* ---- App: Mousepad / Pluma Editor ---- */
  function mountEditor(container, win) {
    const p = normPath(win.data?.path || `${HOME}/untitled.txt`);
    const existing = fsMap.get(p);
    container.innerHTML = `
      <div class="editor-wrap">
        <div class="editor-bar">
          <span style="font-family:var(--font-mono);">${esc(showPath(p))}</span>
          <div class="row">
            <button type="button" class="sys-btn sys-btn-sm sys-btn-primary" id="edSave-${win.id}">Save to Supabase</button>
          </div>
        </div>
        <textarea id="edArea-${win.id}" class="editor-area" spellcheck="false">${esc(existing?.content || "")}</textarea>
      </div>
    `;
    container.querySelector(`#edSave-${win.id}`).addEventListener("click", async () => {
      const text = container.querySelector(`#edArea-${win.id}`).value;
      try {
        await upsertFsNode(p, "file", text);
        notify(`Saved ${showPath(p)} to Supabase Postgres.`);
      } catch (e) {
        notify(`Save failed: ${e.message}`);
      }
    });
  }

  /* ---- App: Task Manager / System Monitor ---- */
  function mountMonitor(container, info) {
    const fileCount = Array.from(fsMap.values()).filter((n) => n.node_type === "file").length;
    const totalKb = Math.max(1, Math.round(Array.from(fsMap.values()).reduce((s, n) => s + (n.content?.length || 0), 0) / 1024));
    container.innerHTML = `
      <div class="panel-pad">
        <div class="kpi-row">
          <div class="kpi"><span>Operating System</span><strong>${esc(info.shortName)}</strong></div>
          <div class="kpi"><span>Network Bridge</span><strong>${netProfile === "egress" ? "VLAN 20" : "VLAN 10"}</strong></div>
          <div class="kpi"><span>Shared Files</span><strong>${fileCount} (${totalKb}K)</strong></div>
          <div class="kpi"><span>Account Role</span><strong>${esc((profile?.role || "user").toUpperCase())}</strong></div>
        </div>
        <div class="msg-box ${prefs.kvmWsUrl ? "ok" : "warn"}">
          <strong>Live Backend Status:</strong> Supabase Auth + Postgres are live.
          ${prefs.kvmWsUrl ? `KVM WSS Gateway: <code>${esc(prefs.kvmWsUrl)}</code>` : "No KVM/Proxmox server attached yet (raw network scans disabled on GitHub Pages)."}
        </div>
        <div class="row">
          <button type="button" class="sys-btn" id="monCfgBtn">Configure KVM / Auth0</button>
          <button type="button" class="sys-btn sys-btn-primary" id="monSwitchBtn">Switch OS</button>
        </div>
      </div>
    `;
    container.querySelector("#monCfgBtn").addEventListener("click", openSettingsDialog);
    container.querySelector("#monSwitchBtn").addEventListener("click", () => {
      bootOs(activeOs === "kali" ? "parrot" : "kali", activeOs, netProfile);
    });
  }

  /* ---- App: Real Admin Control Plane (RLS Protected) ---- */
  function mountAdminWindow(container) {
    if (profile?.role !== "admin") {
      container.innerHTML = `<div class="panel-pad"><div class="msg-box err">Access denied: role must be <code>admin</code> in Supabase <code>public.profiles</code>.</div></div>`;
      return;
    }

    container.innerHTML = `
      <div class="panel-pad">
        <div class="row" style="justify-content:space-between;">
          <div>
            <strong>Real Supabase Admin Control Plane</strong>
            <div style="font-size:11px;color:var(--text-dim);">Reads &amp; writes live Postgres tables protected by Row Level Security.</div>
          </div>
          <div class="row">
            <button type="button" class="sys-btn sys-btn-sm" id="admRefresh">Refresh</button>
            <button type="button" class="sys-btn sys-btn-sm ${appSettings.waitlist_enabled ? "sys-btn-danger" : ""}" id="admWaitlist">
              Waitlist: ${appSettings.waitlist_enabled ? "ON" : "OFF"}
            </button>
          </div>
        </div>

        <div class="kpi-row">
          <div class="kpi"><span>Registered Users</span><strong>${adminUsers.length}</strong></div>
          <div class="kpi"><span>Verified Paid</span><strong>${adminUsers.filter((u) => u.tier === "paid" && u.kyc_status === "verified").length}</strong></div>
          <div class="kpi"><span>Kill Switches</span><strong>${adminUsers.filter((u) => u.network_killed).length}</strong></div>
          <div class="kpi"><span>Recent Sessions</span><strong>${adminSessions.length}</strong></div>
        </div>

        <div class="table-wrap">
          <table>
            <thead><tr><th>Email</th><th>Role / Tier</th><th>KYC</th><th>Network</th><th>Controls</th></tr></thead>
            <tbody>
              ${adminUsers
                .map(
                  (u) => `
                <tr>
                  <td style="font-family:var(--font-mono);">${esc(u.email)}</td>
                  <td><span class="tag ${u.role === "admin" ? "tag-warn" : ""}">${esc(u.role)}</span> <span class="tag ${u.tier === "paid" ? "tag-parrot" : "tag-ok"}">${esc(u.tier)}</span></td>
                  <td><span class="tag">${esc(u.kyc_status)}</span></td>
                  <td>${u.network_killed ? `<span class="tag tag-danger">KILLED</span>` : `<span class="tag tag-ok">ACTIVE</span>`}</td>
                  <td>
                    <div class="row">
                      <button type="button" class="sys-btn sys-btn-sm" data-adm-kyc="${u.id}">${u.kyc_status === "verified" ? "Revoke KYC" : "Verify Paid"}</button>
                      <button type="button" class="sys-btn sys-btn-sm ${u.network_killed ? "sys-btn-parrot" : "sys-btn-danger"}" data-adm-kill="${u.id}">${u.network_killed ? "Restore" : "Kill Net"}</button>
                    </div>
                  </td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div class="table-wrap">
          <table>
            <thead><tr><th>Audit Time</th><th>Admin</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
            <tbody>
              ${adminAudit
                .map(
                  (a) => `<tr><td style="font-family:var(--font-mono);">${esc((a.created_at || "").slice(11, 19))}</td><td>${esc(a.admin_email)}</td><td><span class="tag tag-warn">${esc(a.action)}</span></td><td style="font-family:var(--font-mono);">${esc(a.target)}</td><td>${esc(a.detail)}</td></tr>`
                )
                .join("") || `<tr><td colspan="5" style="color:var(--text-muted);">No audit entries yet.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector("#admRefresh").addEventListener("click", async () => {
      await loadAdminData();
      render();
    });
    container.querySelector("#admWaitlist").addEventListener("click", async () => {
      const next = !appSettings.waitlist_enabled;
      await sbFetch("/rest/v1/app_settings?on_conflict=key", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ key: "waitlist_enabled", value: next }),
      });
      await adminWriteAudit("WAITLIST_TOGGLE", "free-tier", `waitlist_enabled=${next}`);
      await loadAdminData();
      render();
    });
    container.querySelectorAll("[data-adm-kyc]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const u = adminUsers.find((x) => x.id === btn.dataset.admKyc);
        if (!u) return;
        const verified = u.kyc_status !== "verified";
        await sbFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(u.id)}`, {
          method: "PATCH",
          body: JSON.stringify({ kyc_status: verified ? "verified" : "none", tier: verified ? "paid" : "free" }),
        });
        await adminWriteAudit("KYC_UPDATE", u.email, `kyc=${verified ? "verified" : "none"}`);
        await loadAdminData();
        render();
      });
    });
    container.querySelectorAll("[data-adm-kill]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const u = adminUsers.find((x) => x.id === btn.dataset.admKill);
        if (!u) return;
        const next = !u.network_killed;
        await sbFetch(`/rest/v1/profiles?id=eq.${encodeURIComponent(u.id)}`, {
          method: "PATCH",
          body: JSON.stringify({ network_killed: next }),
        });
        await adminWriteAudit(next ? "KILL_SWITCH" : "RESTORE_NET", u.email, `network_killed=${next}`);
        await loadAdminData();
        render();
      });
    });
  }

  /* ------------------------------------------------------------------
   * Global Listeners & Startup
   * ------------------------------------------------------------------ */
  document.getElementById("dialogClose").addEventListener("click", closeDialog);
  document.getElementById("dialogBackdrop").addEventListener("click", (e) => {
    if (e.target.id === "dialogBackdrop") closeDialog();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!document.getElementById("dialogBackdrop").hidden) { closeDialog(); return; }
      if (menuOpen) { menuOpen = false; render(); return; }
    }
    if (screen === "grub" && document.getElementById("dialogBackdrop").hidden && document.getElementById("bootScreen").hidden) {
      if (e.key === "ArrowUp") { e.preventDefault(); grubIdx = (grubIdx + 2) % 3; render(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); grubIdx = (grubIdx + 1) % 3; render(); }
      else if (e.key === "Enter") { e.preventDefault(); triggerGrubSelection(grubIdx); }
    }
  });

  clearInterval(clockTimer);
  clockTimer = setInterval(() => {
    const el = document.getElementById("liveClock");
    if (el) el.textContent = clockStr();
  }, 15000);

  (async function init() {
    if (session?.access_token) {
      try {
        await hydrateUser();
        screen = "grub";
      } catch {
        saveSession(null);
        screen = "login";
      }
    }
    render();
  })();
})();
