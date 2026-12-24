(() => {
  "use strict";

  /* ------------------------------------------------------------------
   * Config & Storage Keys (Zero Supabase — Firebase Auth + Custom API)
   * ------------------------------------------------------------------ */
  const SESSION_KEY = "dualboot_fb_session_v3";
  const PREFS_KEY = "dualboot_cfg_v3";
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
    "gobuster", "theharvester", "nmap", "msfconsole", "sqlmap", "burpsuite", "zaproxy", "airmon-ng", "aircrack-ng",
    "hydra", "hashcat", "john", "wireshark", "tcpdump", "ffuf", "wfuzz",
    "nikto", "anonsurf", "searchsploit", "nc", "netcat", "curl", "wget", "apt", "apt-get",
    "ping", "ssh", "scp", "python3", "python", "gcc", "git", "sudo", "docker", "amass",
    "subfinder", "whois", "maltego", "recon-ng", "responder", "impacket", "exiftool",
    "binwalk", "autopsy", "volatility3", "tor", "proxychains", "proxychains4",
  ]);

  /* ------------------------------------------------------------------
   * State
   * ------------------------------------------------------------------ */
  const fileCfg = window.DUALBOOT_CONFIG || {};
  let cfg = loadCfg();
  let session = loadSession(); // { idToken, refreshToken, localId, email, emailVerified, expiresAt }
  let profile = null;          // From Cloud Firestore users/{uid} (or custom backend /api/v1/me)
  let appSettings = { waitlist_enabled: false };
  let fsMap = new Map();

  let screen = "login";        // 'login' | 'verify' | 'grub' | 'desktop' | 'tty'
  let authTab = "signin";      // 'signin' | 'signup' | 'reset'
  let authMsg = null;
  let grubIdx = 0;
  let bootMode = "desktop";
  let netProfile = "lab";
  let activeOs = "kali";
  let cwd = HOME;
  let envVars = { USER: "labuser", HOME: "/home/labuser", SHELL: "/bin/zsh", TERM: "xterm-256color" };
  let cmdHistory = [];
  let histIdx = -1;
  let termLogs = [];
  let ctrlArmed = false;
  let altArmed = false;

  let menuOpen = false;
  let menuCat = "";
  let zCounter = 10;
  let windows = [];
  let activeWinId = null;
  let liveWs = null;

  let adminUsers = [];
  let adminAudit = [];
  let adminSessions = [];
  let notifyTimer = null;
  let clockTimer = null;

  function loadCfg() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}"); } catch {}
    return {
      firebaseApiKey: (fileCfg.firebaseApiKey || "").trim(),
      firebaseProjectId: (fileCfg.firebaseProjectId || "").trim(),
      firebaseAuthDomain: (fileCfg.firebaseAuthDomain || "").trim(),
      firebaseAppId: (fileCfg.firebaseAppId || "").trim(),
      firestoreDatabaseId: (fileCfg.firestoreDatabaseId || "(default)").trim(),
      backendApiUrl: (saved.backendApiUrl || fileCfg.backendApiUrl || "").trim().replace(/\/+$/, ""),
    };
  }
  function saveCfg() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(cfg)); } catch {}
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
  function isFirebaseConfigured() {
    return Boolean(cfg.firebaseApiKey);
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
    notifyTimer = setTimeout(() => { el.hidden = true; }, 3200);
  }

  function clockStr() {
    const d = new Date();
    const day = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    return `${day} ${d.toTimeString().slice(0, 5)}`;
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
   * Real Firebase Auth Identity Toolkit Client (Mandatory Verification)
   * ------------------------------------------------------------------ */
  function fbErrorText(code) {
    const map = {
      EMAIL_EXISTS: "An account with this email already exists.",
      INVALID_LOGIN_CREDENTIALS: "Invalid email or password.",
      EMAIL_NOT_FOUND: "No account found for this email.",
      INVALID_PASSWORD: "Incorrect password.",
      WEAK_PASSWORD: "Password must be at least 6 characters.",
      INVALID_EMAIL: "Please enter a valid email address.",
      TOO_MANY_ATTEMPTS_TRY_LATER: "Too many attempts. Please wait and try again.",
      USER_DISABLED: "This account has been disabled.",
    };
    if (!code) return "Authentication error.";
    for (const [k, v] of Object.entries(map)) {
      if (String(code).startsWith(k)) return v;
    }
    return String(code);
  }

  async function fbCall(endpoint, body) {
    if (!isFirebaseConfigured()) {
      throw new Error("Firebase Web API Key is not configured. Open Settings to paste your Firebase Web App config.");
    }
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/${endpoint}?key=${encodeURIComponent(cfg.firebaseApiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(fbErrorText(json?.error?.message || `HTTP ${res.status}`));
    }
    return json;
  }

  async function fbRefreshIdToken() {
    if (!session?.refreshToken || !isFirebaseConfigured()) return false;
    try {
      const res = await fetch(
        `https://securetoken.googleapis.com/v1/token?key=${encodeURIComponent(cfg.firebaseApiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(session.refreshToken)}`,
        }
      );
      if (!res.ok) return false;
      const d = await res.json();
      saveSession({
        ...session,
        idToken: d.id_token,
        refreshToken: d.refresh_token,
        expiresAt: Date.now() + Number(d.expires_in || 3600) * 1000 - 30000,
      });
      return true;
    } catch {
      return false;
    }
  }

  async function fbLookupUser() {
    if (session?.expiresAt && Date.now() >= session.expiresAt) {
      await fbRefreshIdToken();
    }
    const d = await fbCall("accounts:lookup", { idToken: session.idToken });
    const u = d.users?.[0];
    if (!u) throw new Error("Firebase session expired.");
    const updated = {
      ...session,
      localId: u.localId,
      email: u.email,
      emailVerified: Boolean(u.emailVerified),
    };
    saveSession(updated);
    return u;
  }

  async function fbSendVerificationEmail() {
    await fbCall("accounts:sendOobCode", {
      requestType: "VERIFY_EMAIL",
      idToken: session.idToken,
    });
  }

  async function fbApplyVerifyCode(rawInput) {
    let code = String(rawInput || "").trim();
    if (!code) throw new Error("Paste the verification link or oobCode from your email.");
    const match = code.match(/[?&]oobCode=([^&\s]+)/);
    if (match) code = decodeURIComponent(match[1]);
    await fbCall("accounts:update", { oobCode: code });
    return code;
  }

  async function fbConfirmPasswordReset(oobCode, newPassword) {
    await fbCall("accounts:resetPassword", { oobCode, newPassword });
  }

  async function fbSignUp(email, password) {
    const d = await fbCall("accounts:signUp", { email, password, returnSecureToken: true });
    saveSession({
      idToken: d.idToken,
      refreshToken: d.refreshToken,
      localId: d.localId,
      email: d.email,
      emailVerified: false,
      expiresAt: Date.now() + Number(d.expiresIn || 3600) * 1000 - 30000,
    });
    await fbSendVerificationEmail();
  }

  async function fbSignIn(email, password) {
    const d = await fbCall("accounts:signInWithPassword", { email, password, returnSecureToken: true });
    saveSession({
      idToken: d.idToken,
      refreshToken: d.refreshToken,
      localId: d.localId,
      email: d.email,
      emailVerified: false,
      expiresAt: Date.now() + Number(d.expiresIn || 3600) * 1000 - 30000,
    });
    const u = await fbLookupUser();
    return Boolean(u.emailVerified);
  }

  async function fbSendPasswordReset(email) {
    await fbCall("accounts:sendOobCode", { requestType: "PASSWORD_RESET", email });
  }

  let fbSdkCache = null;
  async function fbSignInWithGoogle() {
    if (!fbSdkCache) {
      const [{ initializeApp, getApps }, { getAuth, GoogleAuthProvider, signInWithPopup }] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"),
      ]);
      const fbApp = getApps().length
        ? getApps()[0]
        : initializeApp({
            apiKey: cfg.firebaseApiKey,
            authDomain: cfg.firebaseAuthDomain || `${cfg.firebaseProjectId}.firebaseapp.com`,
            projectId: cfg.firebaseProjectId,
            appId: cfg.firebaseAppId,
          });
      fbSdkCache = { auth: getAuth(fbApp), GoogleAuthProvider, signInWithPopup };
    }
    const provider = new fbSdkCache.GoogleAuthProvider();
    const result = await fbSdkCache.signInWithPopup(fbSdkCache.auth, provider);
    const u = result.user;
    const idToken = await u.getIdToken(true);
    saveSession({
      idToken,
      refreshToken: u.refreshToken,
      localId: u.uid,
      email: u.email,
      emailVerified: Boolean(u.emailVerified),
      expiresAt: Date.now() + 3500 * 1000,
    });
    return Boolean(u.emailVerified);
  }

  function fbSignOut() {
    if (liveWs) { try { liveWs.close(); } catch {} liveWs = null; }
    saveSession(null);
    profile = null;
    fsMap.clear();
    windows = [];
    screen = "login";
    authMsg = null;
    render();
  }

  /* ------------------------------------------------------------------
   * Custom Hardened Backend Client (/api/v1/*)
   * ------------------------------------------------------------------ */
  async function apiFetch(path, opts = {}, retry = true) {
    if (!cfg.backendApiUrl) {
      throw new Error("Backend API URL not configured yet. Open Settings to connect your custom backend server.");
    }
    if (session?.expiresAt && Date.now() >= session.expiresAt) {
      await fbRefreshIdToken();
    }
    const headers = {
      Authorization: `Bearer ${session?.idToken || ""}`,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    };
    const res = await fetch(`${cfg.backendApiUrl}${path}`, { ...opts, headers });
    if (res.status === 401 && retry && session?.refreshToken) {
      const ok = await fbRefreshIdToken();
      if (ok) return apiFetch(path, opts, false);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.code = data.code;
      throw err;
    }
    return data;
  }

  /* ------------------------------------------------------------------
   * Direct Cloud Firestore REST Client (Protected by firestore.rules)
   * ------------------------------------------------------------------ */
  function fsBaseUrl() {
    const dbId = cfg.firestoreDatabaseId || "(default)";
    return `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(cfg.firebaseProjectId)}/databases/${encodeURIComponent(dbId)}/documents`;
  }

  function encodeDocId(p) {
    const bytes = new TextEncoder().encode(p);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function toFsValue(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === "boolean") return { booleanValue: v };
    if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (v && v.__ts) return { timestampValue: v.__ts };
    return { stringValue: String(v) };
  }

  function fromFsValue(obj) {
    if (!obj || typeof obj !== "object") return null;
    if ("stringValue" in obj) return obj.stringValue;
    if ("booleanValue" in obj) return obj.booleanValue;
    if ("integerValue" in obj) return Number(obj.integerValue);
    if ("doubleValue" in obj) return Number(obj.doubleValue);
    if ("timestampValue" in obj) return obj.timestampValue;
    if ("nullValue" in obj) return null;
    return null;
  }

  function toFsFields(data) {
    const fields = {};
    for (const [k, v] of Object.entries(data)) fields[k] = toFsValue(v);
    return { fields };
  }

  function fromFsDoc(doc) {
    if (!doc?.fields) return null;
    const out = { id: doc.name ? doc.name.split("/").pop() : "" };
    for (const [k, v] of Object.entries(doc.fields)) out[k] = fromFsValue(v);
    return out;
  }

  function tsNow() {
    return { __ts: new Date().toISOString() };
  }

  async function fsFetch(relPath, opts = {}, retry = true) {
    if (session?.expiresAt && Date.now() >= session.expiresAt) {
      await fbRefreshIdToken();
    }
    const headers = {
      Authorization: `Bearer ${session?.idToken || ""}`,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    };
    const res = await fetch(`${fsBaseUrl()}${relPath}`, { ...opts, headers });
    if (res.status === 401 && retry && session?.refreshToken) {
      const ok = await fbRefreshIdToken();
      if (ok) return fsFetch(relPath, opts, false);
    }
    if (res.status === 404) return null;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data?.error?.message || `Firestore HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function hydrateFromFirestore() {
    const uid = session.localId;
    let doc = await fsFetch(`/users/${encodeURIComponent(uid)}`);
    if (!doc) {
      const newProfile = {
        email: session.email,
        role: "user",
        tier: "free",
        kyc_status: "none",
        network_killed: false,
        active_os: null,
        last_mode: "desktop",
        created_at: tsNow(),
        updated_at: tsNow(),
      };
      doc = await fsFetch(`/users/${encodeURIComponent(uid)}`, {
        method: "PATCH",
        body: JSON.stringify(toFsFields(newProfile)),
      });
    }
    profile = { uid, ...fromFsDoc(doc) };

    // Read global settings
    try {
      const sDoc = await fsFetch("/app_settings/global");
      if (sDoc) appSettings = { waitlist_enabled: Boolean(fromFsDoc(sDoc)?.waitlist_enabled) };
    } catch {}

    await loadSharedFs();
    if (profile.last_mode === "terminal" || profile.last_mode === "desktop") bootMode = profile.last_mode;
    netProfile = canUseEgress() ? "egress" : "lab";
  }

  async function hydrateFromBackend() {
    if (!cfg.backendApiUrl) {
      if (cfg.firebaseProjectId) {
        await hydrateFromFirestore();
        return;
      }
      profile = {
        uid: session.localId,
        email: session.email,
        role: "user",
        tier: "free",
        kyc_status: "none",
        network_killed: false,
      };
      seedLocalFallbackFs();
      return;
    }
    const me = await apiFetch("/api/v1/me");
    profile = me.profile;
    appSettings = { waitlist_enabled: Boolean(me.waitlist_enabled) };
    await loadSharedFs();
    if (profile.last_mode === "terminal" || profile.last_mode === "desktop") bootMode = profile.last_mode;
    netProfile = canUseEgress() ? "egress" : "lab";
  }

  function seedLocalFallbackFs() {
    fsMap.clear();
    const put = (path, node_type, content = "") =>
      fsMap.set(path, { path, node_type, content, updated_at: new Date().toISOString() });
    put(HOME, "dir");
    put(`${HOME}/Documents`, "dir");
    put(
      `${HOME}/Documents/welcome.txt`,
      "file",
      "Verified via Firebase Auth!\n\nFiles in ~/shared persist across Kali Linux and Parrot OS switches.\n"
    );
    put(`${HOME}/Downloads`, "dir");
    put(`${HOME}/Notes`, "dir");
    put(`${HOME}/Projects`, "dir");
    put(`${HOME}/Tools`, "dir");
    put(`${HOME}/Wordlists`, "dir");
  }

  async function loadSharedFs() {
    if (cfg.backendApiUrl) {
      const data = await apiFetch("/api/v1/files");
      fsMap.clear();
      for (const r of data.files || []) fsMap.set(r.path, r);
      if (!fsMap.has(HOME)) await upsertFsNode(HOME, "dir", "");
      return;
    }
    if (!cfg.firebaseProjectId) return;
    const uid = session.localId;
    const data = await fsFetch(`/users/${encodeURIComponent(uid)}/files?pageSize=300`);
    fsMap.clear();
    for (const d of data?.documents || []) {
      const parsed = fromFsDoc(d);
      if (parsed?.path) fsMap.set(parsed.path, parsed);
    }
    if (!fsMap.has(HOME)) {
      await Promise.all([
        upsertFsNode(HOME, "dir", ""),
        upsertFsNode(`${HOME}/Documents`, "dir", ""),
        upsertFsNode(
          `${HOME}/Documents/welcome.txt`,
          "file",
          "Welcome to DualBoot Cloud!\n\nThis file is stored in real Cloud Firestore (dualboot-cloud-lab) and persists across Kali Linux and Parrot OS switches and across devices.\n"
        ),
        upsertFsNode(`${HOME}/Downloads`, "dir", ""),
        upsertFsNode(`${HOME}/Notes`, "dir", ""),
        upsertFsNode(
          `${HOME}/Notes/checklist.md`,
          "file",
          "# Dual-Boot Notes\n- Auth: Firebase Email Verification\n- Storage: Cloud Firestore (strict firestore.rules)\n- Shared mount: /mnt/shared (~/shared)\n"
        ),
        upsertFsNode(`${HOME}/Projects`, "dir", ""),
        upsertFsNode(`${HOME}/Tools`, "dir", ""),
        upsertFsNode(`${HOME}/Wordlists`, "dir", ""),
      ]);
    }
  }

  async function upsertFsNode(path, nodeType, content = "") {
    if (cfg.backendApiUrl) {
      const data = await apiFetch("/api/v1/files/node", {
        method: "PUT",
        body: JSON.stringify({ path, node_type: nodeType, content }),
      });
      if (data?.node) fsMap.set(path, data.node);
      return;
    }
    if (cfg.firebaseProjectId) {
      const uid = session.localId;
      const docId = encodeDocId(path);
      const docData = {
        path,
        node_type: nodeType,
        content: nodeType === "file" ? String(content) : "",
        updated_at: tsNow(),
      };
      const saved = await fsFetch(`/users/${encodeURIComponent(uid)}/files/${encodeURIComponent(docId)}`, {
        method: "PATCH",
        body: JSON.stringify(toFsFields(docData)),
      });
      fsMap.set(path, saved ? fromFsDoc(saved) : { path, node_type: nodeType, content, updated_at: new Date().toISOString() });
      return;
    }
    fsMap.set(path, { path, node_type: nodeType, content: nodeType === "file" ? String(content) : "", updated_at: new Date().toISOString() });
  }

  async function removeFsNode(path) {
    if (path === HOME) throw new Error("Cannot remove ~/shared root");
    if (cfg.backendApiUrl) {
      await apiFetch(`/api/v1/files/node?path=${encodeURIComponent(path)}`, { method: "DELETE" });
    } else if (cfg.firebaseProjectId) {
      const uid = session.localId;
      const targets = Array.from(fsMap.keys()).filter((k) => k === path || k.startsWith(path + "/"));
      await Promise.all(
        targets.map((p) =>
          fsFetch(`/users/${encodeURIComponent(uid)}/files/${encodeURIComponent(encodeDocId(p))}`, {
            method: "DELETE",
          })
        )
      );
    }
    for (const k of Array.from(fsMap.keys())) {
      if (k === path || k.startsWith(path + "/")) fsMap.delete(k);
    }
  }

  async function recordSessionEvent(os, mode, net, event) {
    if (cfg.backendApiUrl) {
      try {
        const data = await apiFetch("/api/v1/vm/event", {
          method: "POST",
          body: JSON.stringify({ os, mode, network_profile: net, event }),
        });
        if (data?.profile) profile = data.profile;
        if (data?.network_profile) netProfile = data.network_profile;
      } catch (e) { notify(e.message); }
      return;
    }
    if (cfg.firebaseProjectId) {
      try {
        const uid = session.localId;
        const active_os = event === "poweroff" ? null : os;
        await fsFetch(
          `/users/${encodeURIComponent(uid)}?updateMask.fieldPaths=active_os&updateMask.fieldPaths=last_mode&updateMask.fieldPaths=updated_at`,
          {
            method: "PATCH",
            body: JSON.stringify(toFsFields({ active_os, last_mode: mode, updated_at: tsNow() })),
          }
        );
        if (profile) { profile.active_os = active_os; profile.last_mode = mode; }
        await fsFetch(`/users/${encodeURIComponent(uid)}/sessions`, {
          method: "POST",
          body: JSON.stringify(toFsFields({ os, mode, network_profile: net, event, created_at: tsNow() })),
        });
      } catch {}
    }
  }

  function canUseEgress() {
    return profile?.role === "admin" || (profile?.tier === "paid" && profile?.kyc_status === "verified" && !profile?.network_killed);
  }

  async function loadAdminData() {
    if (profile?.role !== "admin") return;
    if (cfg.backendApiUrl) {
      const d = await apiFetch("/api/v1/admin/overview");
      adminUsers = d.users || [];
      adminAudit = d.audit_logs || [];
      adminSessions = d.sessions || [];
      appSettings.waitlist_enabled = Boolean(d.waitlist_enabled);
      return;
    }
    if (cfg.firebaseProjectId) {
      const [uRes, aRes, sDoc] = await Promise.all([
        fsFetch("/users?pageSize=200"),
        fsFetch("/audit_logs?pageSize=40"),
        fsFetch("/app_settings/global"),
      ]);
      adminUsers = (uRes?.documents || []).map((d) => ({ uid: d.name.split("/").pop(), ...fromFsDoc(d) }));
      adminAudit = (aRes?.documents || []).map(fromFsDoc).sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
      if (sDoc) appSettings.waitlist_enabled = Boolean(fromFsDoc(sDoc)?.waitlist_enabled);
    }
  }

  async function adminToggleWaitlist() {
    const next = !appSettings.waitlist_enabled;
    if (cfg.backendApiUrl) {
      await apiFetch("/api/v1/admin/settings/waitlist", { method: "POST", body: JSON.stringify({ enabled: next }) });
    } else if (cfg.firebaseProjectId) {
      await fsFetch("/app_settings/global", { method: "PATCH", body: JSON.stringify(toFsFields({ waitlist_enabled: next })) });
      await fsFetch("/audit_logs", {
        method: "POST",
        body: JSON.stringify(toFsFields({ admin_uid: session.localId, admin_email: profile.email, action: "WAITLIST_TOGGLE", target: "free-tier", detail: `waitlist_enabled=${next}`, created_at: tsNow() })),
      });
    }
    await loadAdminData();
    render();
  }

  async function adminUpdateUser(u, patch, action) {
    if (cfg.backendApiUrl) {
      await apiFetch(`/api/v1/admin/users/${encodeURIComponent(u.uid)}`, { method: "PATCH", body: JSON.stringify(patch) });
    } else if (cfg.firebaseProjectId) {
      const fields = { ...patch, updated_at: tsNow() };
      const mask = Object.keys(fields).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join("&");
      await fsFetch(`/users/${encodeURIComponent(u.uid)}?${mask}`, {
        method: "PATCH",
        body: JSON.stringify(toFsFields(fields)),
      });
      await fsFetch("/audit_logs", {
        method: "POST",
        body: JSON.stringify(toFsFields({ admin_uid: session.localId, admin_email: profile.email, action, target: u.email, detail: JSON.stringify(patch), created_at: tsNow() })),
      });
    }
    await loadAdminData();
    render();
  }

  /* ------------------------------------------------------------------
   * Icons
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
    // Only accessible to signed-in admins (never exposed on login or normal user screens)
    if (profile?.role !== "admin") return;
    openDialog(
      "Admin Hypervisor Connection",
      `
      <div class="field">
        <label>Custom Backend / Proxmox WSS API Base URL</label>
        <input id="cfgApiUrl" class="input" type="url" placeholder="https://api.yourdomain.com" value="${esc(cfg.backendApiUrl)}" />
      </div>
      <div class="row">
        <button id="saveCfgBtn" class="sys-btn sys-btn-primary" type="button">Save URL</button>
        <a class="sys-btn" href="${REPO_URL}/blob/main/docs/proxmox-setup.md" target="_blank" rel="noopener">Proxmox Setup Guide</a>
      </div>
      `
    );
    document.getElementById("saveCfgBtn").addEventListener("click", () => {
      cfg.backendApiUrl = (document.getElementById("cfgApiUrl").value || "").trim().replace(/\/+$/, "");
      saveCfg();
      notify("Backend URL saved.");
      closeDialog();
      render();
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
      `[  OK  ] Verified Firebase Auth ID token (email_verified=true).`,
      `[  OK  ] Mounted /mnt/shared (${cfg.backendApiUrl ? "Custom Backend SQLite" : cfg.firebaseProjectId ? `Cloud Firestore: ${cfg.firebaseProjectId}` : "Local fallback"}).`,
      `[  OK  ] Started Network Manager (${finalNet === "egress" ? "vmbr20 authorized egress" : "vmbr10 isolated lab"}).`,
      `[  OK  ] Reached target ${bootMode === "terminal" ? "Multi-User System (TTY)" : "Graphical Interface"}.`
    );

    for (const ln of lines) {
      logEl.innerHTML += esc(ln).replace("[  OK  ]", `[  <span class="boot-ok">OK</span>  ]`) + "\n";
      screenEl.scrollTop = screenEl.scrollHeight;
      await new Promise((r) => setTimeout(r, 100));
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
        text: cfg.backendApiUrl
          ? `Auth: Verified · Backend connected (run 'connect' for WSS terminal bridge)`
          : cfg.firebaseProjectId
            ? `Auth: Verified · Storage: Cloud Firestore · DNS: nslookup <domain>`
            : `Auth: Verified · Ready.`,
        cls: "t-warn",
      },
      { text: "Type 'help' for commands, 'neofetch' for OS info, 'switch' to dual-boot the other OS.", cls: "t-dim" },
      { text: "", cls: "" },
    ];
    windows = [];

    await new Promise((r) => setTimeout(r, 110));
    screenEl.hidden = true;

    if (bootMode === "terminal") { screen = "tty"; render(); }
    else { screen = "desktop"; openWindow("terminal"); render(); }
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
      monitor: info.monName,
      admin: "Admin Control Plane (Custom Backend)",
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
      id, app, title: titles[app] || app,
      x: Math.min(d.x, Math.max(0, window.innerWidth - d.w - 10)),
      y: Math.min(d.y, Math.max(0, window.innerHeight - d.h - 70)),
      w: Math.min(d.w, window.innerWidth - 8),
      h: Math.min(d.h, window.innerHeight - 70),
      z: ++zCounter, min: false, max: false, data: data || { path: HOME },
    });
    activeWinId = id;
    menuOpen = false;
    render();
    if (app === "admin") loadAdminData().then(() => render()).catch((e) => notify(e.message));
  }

  /* ------------------------------------------------------------------
   * POSIX Shell Engine
   * ------------------------------------------------------------------ */
  function appendTerm(text, cls = "") {
    if (text === "") termLogs.push({ text: "", cls });
    else for (const ln of String(text).split("\n")) termLogs.push({ text: ln, cls });
    if (termLogs.length > 350) termLogs = termLogs.slice(-350);
  }
  function tokenize(s) {
    const out = [];
    const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(s)) !== null) out.push(m[1] ?? m[2] ?? m[3]);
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

    if (liveWs && liveWs.readyState === WebSocket.OPEN) {
      liveWs.send(raw + "\n");
      return;
    }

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
    for (const st of stages) {
      const res = await execSingleCmd(st, pipeText);
      if (res.navigated) return;
      if (res.err) { lastErr = res.err; pipeText = ""; break; }
      pipeText = res.out ?? "";
    }
    if (lastErr) { appendTerm(lastErr, "t-err"); return; }

    if (redirect) {
      try {
        const parent = parentOf(redirect.target);
        if (parent && fsMap.get(parent)?.node_type !== "dir") {
          appendTerm(`bash: ${showPath(redirect.target)}: No such directory`, "t-err");
          return;
        }
        const prev = redirect.append && fsMap.get(redirect.target)?.node_type === "file"
          ? fsMap.get(redirect.target).content : "";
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
    const tokens = tokenize(stage).map((t) => t.replace(/\$(\w+)/g, (_, v) => envVars[v] ?? ""));
    const cmd = (tokens[0] || "").toLowerCase();
    const args = tokens.slice(1);
    const flags = args.filter((a) => a.startsWith("-"));
    const pos = args.filter((a) => !a.startsWith("-"));

    if (cmd === "help") {
      return {
        out: [
          "Supported commands (Firebase Auth + Custom Backend ~/shared):",
          "  nslookup <dom> [type]  REAL DNS lookup via DNS-over-HTTPS (A/AAAA/MX/TXT/NS/CNAME)",
          "  ls [-l] [dir]      cd [dir]         pwd              tree [dir]",
          "  cat <file>         echo <text>      mkdir [-p] <d>   touch <f>",
          "  cp <src> <dst>     mv <src> <dst>   rm [-r] <path>   find [dir] [pat]",
          "  grep [-i|-n] <p>   head [-n N]      tail [-n N]      wc [-l|-w|-c]",
          "  nano|edit <file>   whoami | id | hostname | uname -a | date | uptime",
          "  env | export K=V   ip a | df -h | free -h | ps | history | clear",
          "  neofetch           switch (Kali<->Parrot)   reboot   poweroff|exit",
          "  connect            (attach backend /ws/terminal authenticated socket)",
        ].join("\n"),
      };
    }
    if (cmd === "clear") { termLogs = []; return { out: "" }; }
    if (cmd === "pwd") return { out: cwd };
    if (cmd === "whoami") return { out: "labuser" };
    if (cmd === "hostname") return { out: info.host };
    if (cmd === "id") return { out: "uid=1000(labuser) gid=1000(labuser) groups=1000(labuser),27(sudo)" };
    if (cmd === "date") return { out: new Date().toString() };
    if (cmd === "uptime") return { out: ` ${new Date().toTimeString().slice(0, 8)} up 0:12,  1 user,  load average: 0.08, 0.05, 0.02` };
    if (cmd === "uname") return { out: flags.some((f) => f.includes("a")) ? `Linux ${info.host} ${info.kernel} #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux` : "Linux" };
    if (cmd === "echo") return { out: args.join(" ") };
    if (cmd === "env") return { out: Object.entries(envVars).map(([k, v]) => `${k}=${v}`).join("\n") };
    if (cmd === "export") {
      for (const a of args) { const i = a.indexOf("="); if (i > 0) envVars[a.slice(0, i)] = a.slice(i + 1); }
      return { out: "" };
    }
    if (cmd === "history") return { out: cmdHistory.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n") };
    if (cmd === "ip") {
      const ip = netProfile === "egress" ? "172.20.4.18/24 (vmbr20)" : "10.10.20.14/24 (vmbr10 lab)";
      return { out: `1: lo: <LOOPBACK,UP> mtu 65536\n    inet 127.0.0.1/8\n2: eth0: <BROADCAST,MULTICAST,UP>\n    inet ${ip}` };
    }
    if (cmd === "df") return { out: `Filesystem       Size  Used Avail Use% Mounted on\n/dev/sda1         40G   14G   26G  35% /\nDUALBOOT_SHARED  100M    1M   99M   1% /mnt/shared` };
    if (cmd === "free") return { out: `              total        used        free\nMem:          2.0Gi       318Mi       1.7Gi\nSwap:         1.0Gi          0B       1.0Gi` };
    if (cmd === "ps") return { out: `  PID TTY          TIME CMD\n    1 ?        00:00:01 systemd\n  412 ?        00:00:00 xfce4-session\n  618 pts/0    00:00:00 zsh\n  642 pts/0    00:00:00 ps` };
    if (cmd === "neofetch") {
      return { out: `${info.ascii}\n\nlabuser@${info.host}\nOS: ${info.name}\nKernel: ${info.kernel}\nDE: ${info.de}\nAuth: Firebase (email_verified=true)\nBackend: ${cfg.backendApiUrl || "not attached"}\nNetwork: ${netProfile === "egress" ? "VLAN 20 (Authorized Egress)" : "VLAN 10 (Isolated Lab)"}` };
    }
    if (cmd === "ls") {
      const target = normPath(pos[0] || cwd);
      const node = fsMap.get(target);
      if (!node) return { err: `ls: cannot access '${pos[0] || target}': No such file or directory` };
      if (node.node_type === "file") return { out: baseOf(target) };
      const kids = listChildren(target);
      if (flags.some((f) => f.includes("l"))) {
        return {
          out: kids.map((k) => `${k.node_type === "dir" ? "drwxr-xr-x" : "-rw-r--r--"} 1 labuser labuser ${String(k.node_type === "dir" ? 4096 : (k.content || "").length).padStart(6)} ${(k.updated_at || "2026-12-24").slice(0, 10)} ${k.name}${k.node_type === "dir" ? "/" : ""}`).join("\n"),
        };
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
      for (const a of pos) {
        const n = fsMap.get(normPath(a));
        if (!n) return { err: `cat: ${a}: No such file or directory` };
        if (n.node_type === "dir") return { err: `cat: ${a}: Is a directory` };
        chunks.push(n.content || "");
      }
      return { out: chunks.join("") };
    }
    if (cmd === "mkdir") {
      if (!pos[0]) return { err: "mkdir: missing operand" };
      const target = normPath(pos[0]);
      if (flags.some((f) => f.includes("p"))) {
        let cur = HOME;
        for (const seg of target.slice(HOME.length).split("/").filter(Boolean)) {
          cur = `${cur}/${seg}`;
          if (!fsMap.has(cur)) await upsertFsNode(cur, "dir", "");
        }
      } else {
        const par = parentOf(target);
        if (par && fsMap.get(par)?.node_type !== "dir") return { err: `mkdir: cannot create '${pos[0]}': No such directory` };
        await upsertFsNode(target, "dir", "");
      }
      return { out: "" };
    }
    if (cmd === "touch") {
      if (!pos[0]) return { err: "touch: missing file operand" };
      const target = normPath(pos[0]);
      if (!fsMap.has(target)) await upsertFsNode(target, "file", "");
      return { out: "" };
    }
    if (cmd === "cp" || cmd === "mv") {
      if (pos.length < 2) return { err: `${cmd}: missing destination operand` };
      const src = normPath(pos[0]);
      let dst = normPath(pos[1]);
      const srcNode = fsMap.get(src);
      if (!srcNode || srcNode.node_type !== "file") return { err: `${cmd}: '${pos[0]}': No such file` };
      if (fsMap.get(dst)?.node_type === "dir") dst = `${dst}/${baseOf(src)}`;
      await upsertFsNode(dst, "file", srcNode.content || "");
      if (cmd === "mv") await removeFsNode(src);
      return { out: "" };
    }
    if (cmd === "rm") {
      if (!pos[0]) return { err: "rm: missing operand" };
      const target = normPath(pos[0]);
      const node = fsMap.get(target);
      if (!node) return { err: `rm: cannot remove '${pos[0]}': No such file or directory` };
      if (node.node_type === "dir" && !flags.some((f) => f.includes("r"))) return { err: `rm: '${pos[0]}': Is a directory (use -r)` };
      await removeFsNode(target);
      return { out: "" };
    }
    if (cmd === "grep") {
      const pat = pos[0];
      if (!pat) return { err: "grep: missing pattern" };
      const src = pos[1] ? fsMap.get(normPath(pos[1]))?.content ?? "" : stdin;
      const re = new RegExp(pat, flags.some((f) => f.includes("i")) ? "i" : "");
      const showN = flags.some((f) => f.includes("n"));
      const matched = [];
      src.split("\n").forEach((l, i) => { if (re.test(l)) matched.push(showN ? `${i + 1}:${l}` : l); });
      return { out: matched.join("\n") };
    }
    if (cmd === "head" || cmd === "tail") {
      const nIdx = args.indexOf("-n");
      const count = nIdx >= 0 ? parseInt(args[nIdx + 1], 10) || 10 : 10;
      const fileArg = pos.find((a) => !/^\d+$/.test(a));
      const src = fileArg ? fsMap.get(normPath(fileArg))?.content ?? "" : stdin;
      const lines = src.replace(/\n$/, "").split("\n");
      return { out: (cmd === "head" ? lines.slice(0, count) : lines.slice(-count)).join("\n") };
    }
    if (cmd === "wc") {
      const src = pos[0] ? fsMap.get(normPath(pos[0]))?.content ?? "" : stdin;
      const lines = src ? src.replace(/\n$/, "").split("\n").length : 0;
      const words = src.trim() ? src.trim().split(/\s+/).length : 0;
      if (flags.includes("-l")) return { out: String(lines) };
      if (flags.includes("-w")) return { out: String(words) };
      if (flags.includes("-c")) return { out: String(src.length) };
      return { out: `${lines} ${words} ${src.length}` };
    }
    if (cmd === "find") {
      const root = normPath(pos[0] || cwd);
      const q = (pos[1] || "").toLowerCase();
      return { out: Array.from(fsMap.keys()).filter((p) => p.startsWith(root) && (!q || p.toLowerCase().includes(q))).map(showPath).join("\n") };
    }
    if (cmd === "nano" || cmd === "edit" || cmd === "vi" || cmd === "vim") {
      const p = normPath(pos[0] || "untitled.txt");
      openWindow("editor", { path: p });
      return { out: `Opened ${showPath(p)} in ${info.editorName}` };
    }
    if (cmd === "switch") { bootOs(activeOs === "kali" ? "parrot" : "kali", activeOs, netProfile); return { navigated: true }; }
    if (cmd === "reboot") { bootOs(activeOs, activeOs, netProfile); return { navigated: true }; }
    if (cmd === "poweroff" || cmd === "exit" || cmd === "shutdown") {
      await recordSessionEvent(activeOs, bootMode, netProfile, "poweroff");
      screen = "grub";
      grubIdx = activeOs === "kali" ? 0 : 1;
      render();
      return { navigated: true };
    }
    if (cmd === "connect") {
      if (!cfg.backendApiUrl) return { err: "No custom backend URL configured. Open Settings first." };
      const wsBase = cfg.backendApiUrl.replace(/^http/i, "ws");
      const url = `${wsBase}/ws/terminal?token=${encodeURIComponent(session?.idToken || "")}&os=${activeOs}`;
      try {
        liveWs = new WebSocket(url);
        liveWs.onopen = () => { appendTerm(`[ws] Connected to ${wsBase}/ws/terminal`, "t-ok"); renderTermOnly(); };
        liveWs.onmessage = (ev) => { appendTerm(String(ev.data).replace(/\r\n/g, "\n")); renderTermOnly(); };
        liveWs.onerror = () => { appendTerm("[ws] Connection failed.", "t-err"); renderTermOnly(); };
        liveWs.onclose = () => { appendTerm("[ws] Disconnected.", "t-warn"); liveWs = null; renderTermOnly(); };
        return { out: `Connecting to ${wsBase}/ws/terminal...` };
      } catch (e) {
        return { err: `ws error: ${e.message}` };
      }
    }
    if (cmd === "nslookup") {
      const domain = (pos[0] || "").trim();
      const qtype = (pos[1] || "A").toUpperCase();
      if (!domain) return { err: "Usage: nslookup <domain> [A|AAAA|MX|TXT|NS|CNAME]" };
      if (!/^[a-zA-Z0-9.-]+$/.test(domain)) return { err: `nslookup: invalid domain '${domain}'` };
      if (!["A", "AAAA", "MX", "TXT", "NS", "CNAME"].includes(qtype)) {
        return { err: `nslookup: unsupported record type '${qtype}'` };
      }

      const typeNames = { 1: "A", 2: "NS", 5: "CNAME", 15: "MX", 16: "TXT", 28: "AAAA" };
      const formatDoH = (serverLabel, data) => {
        const lines = [`Server:\t\t${serverLabel}`, ""];
        if (data.Status === 3) lines.push(`** server can't find ${domain}: NXDOMAIN`);
        else if (!data.Answer || !data.Answer.length) lines.push(`*** No ${qtype} records found for ${domain}`);
        else {
          lines.push("Non-authoritative answer:");
          for (const ans of data.Answer) {
            const t = typeNames[ans.type] || `TYPE${ans.type}`;
            lines.push(`Name:\t${ans.name}\nType:\t${t}  TTL: ${ans.TTL}\nData:\t${ans.data}`);
          }
        }
        return lines.join("\n");
      };

      // 1) If custom backend is configured, use its real server-side UDP DNS resolver
      if (cfg.backendApiUrl) {
        try {
          const d = await apiFetch(`/api/v1/tools/nslookup?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(qtype)}`);
          const lines = [`Server:\t\tBackend UDP DNS (${d.type})`, "", "Non-authoritative answer:"];
          if (!d.records || !d.records.length) lines.push(`*** No ${qtype} records found for ${domain}`);
          else for (const rec of d.records) lines.push(`Name:\t${d.name}\nData:\t${typeof rec === "string" ? rec : JSON.stringify(rec)}`);
          return { out: lines.join("\n") };
        } catch (e) {
          return { err: `nslookup: backend DNS failed (${e.message})` };
        }
      }

      // 2) Try multiple public DNS-over-HTTPS resolvers with short timeouts
      const providers = [
        {
          label: "cloudflare-dns.com (DoH)",
          url: `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(qtype)}`,
          headers: { Accept: "application/dns-json" },
        },
        {
          label: "dns.google (DoH)",
          url: `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(qtype)}`,
          headers: {},
        },
      ];
      for (const p of providers) {
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 4500);
        try {
          const res = await fetch(p.url, { headers: p.headers, signal: ctl.signal });
          clearTimeout(timer);
          if (!res.ok) continue;
          const data = await res.json();
          return { out: formatDoH(p.label, data) };
        } catch {
          clearTimeout(timer);
        }
      }
      return {
        err: "nslookup: public DNS-over-HTTPS (cloudflare-dns.com / dns.google) is blocked or timed out on your current network. Deploy /backend (uses real UDP DNS) or deploy/docker-compose.yml for unrestricted lookups.",
      };
    }
    if (REMOTE_ONLY_CMDS.has(cmd)) {
      return {
        err: `'${cmd}' is a Linux binary that needs a real Kali/Parrot OS container or VM (VirtualBox works because it runs on your own PC's CPU & network). GitHub Pages only hosts HTML/JS. Use deploy/docker-compose.yml in the repo on a Linux PC/VPS or connect a Proxmox/KVM server in Settings and run 'connect'.`,
      };
    }
    return { err: `bash: ${cmd}: command not found (type 'help')` };
  }

  /* ------------------------------------------------------------------
   * Screens
   * ------------------------------------------------------------------ */
  function render() {
    const root = document.getElementById("root");
    if (screen === "login") renderLogin(root);
    else if (screen === "verify") renderVerify(root);
    else if (screen === "grub") renderGrub(root);
    else if (screen === "tty") renderTtyFull(root);
    else renderDesktop(root);
  }

  function renderLogin(root) {
    root.innerHTML = `
      <div class="lightdm">
        <div class="lightdm-bar">
          <span>dualboot-cloud</span>
          <div class="lightdm-bar-right">
            <span id="liveClock">${esc(clockStr())}</span>
          </div>
        </div>

        <div class="lightdm-center">
          <div class="greeter-card">
            <div class="greeter-head">
              <div class="greeter-avatar">${ICONS.kali}</div>
              <h1>DualBoot Cloud</h1>
              <p>Kali Linux &amp; Parrot OS</p>
            </div>

            <div class="greeter-tabs">
              <button type="button" class="greeter-tab ${authTab === "signin" ? "active" : ""}" data-tab="signin">Sign In</button>
              <button type="button" class="greeter-tab ${authTab === "signup" ? "active" : ""}" data-tab="signup">Create Account</button>
              <button type="button" class="greeter-tab ${authTab === "reset" ? "active" : ""}" data-tab="reset">Reset</button>
            </div>

            <div class="greeter-body">
              ${authMsg ? `<div class="msg-box ${authMsg.type}">${esc(authMsg.text)}</div>` : ""}
              ${authTab !== "reset" ? `
              <button id="googleSignInBtn" class="sys-btn sys-btn-google" type="button">
                <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
                  <path fill="#4285F4" d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.46z"/>
                  <path fill="#34A853" d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10 10 0 0 0 12 22z"/>
                  <path fill="#FBBC05" d="M6.3 13.75a5.98 5.98 0 0 1 0-3.5V7.61H2.89a10 10 0 0 0 0 8.78l3.41-2.64z"/>
                  <path fill="#EA4335" d="M12 6.05c1.5 0 2.84.51 3.9 1.52l2.92-2.92C17.05 2.99 14.74 2 12 2a10 10 0 0 0-9.11 5.61l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z"/>
                </svg>
                Continue with Google
              </button>
              <div class="auth-divider"><span>OR</span></div>` : ""}

              <form id="authForm">
                <div class="field">
                  <label for="authEmail">Email Address</label>
                  <input id="authEmail" class="input" type="email" required autocomplete="email" placeholder="you@example.com" />
                </div>
                ${authTab !== "reset" ? `
                <div class="field">
                  <label for="authPass">Password</label>
                  <input id="authPass" class="input" type="password" required minlength="6" autocomplete="${authTab === "signup" ? "new-password" : "current-password"}" placeholder="Minimum 6 characters" />
                </div>` : ""}
                <button id="authSubmitBtn" class="sys-btn sys-btn-primary" type="submit" style="width:100%;padding:8px;">
                  ${authTab === "signin" ? "Log In" : authTab === "signup" ? "Sign Up & Send Verification Email" : "Send Password Reset"}
                </button>
              </form>
              <p style="margin:11px 0 0;font-size:11px;color:var(--text-muted);line-height:1.45;">
                Verified email sign-in required. Protected by Cloud Firestore Security Rules.
              </p>
            </div>

            <div class="greeter-foot">
              <span>Secure Session</span>
              <a href="${REPO_URL}" target="_blank" rel="noopener">GitHub</a>
            </div>
          </div>
        </div>
      </div>
    `;

    const gBtn = document.getElementById("googleSignInBtn");
    if (gBtn) {
      gBtn.addEventListener("click", async () => {
        gBtn.disabled = true;
        gBtn.textContent = "Opening Google...";
        authMsg = null;
        try {
          const verified = await fbSignInWithGoogle();
          if (!verified) {
            screen = "verify";
            render();
            return;
          }
          await hydrateFromBackend();
          screen = "grub";
          render();
        } catch (err) {
          const msg = err?.code === "auth/unauthorized-domain"
            ? "Add mildfriend3-blip.github.io to Firebase Console → Authentication → Settings → Authorized domains."
            : err?.code === "auth/popup-closed-by-user"
              ? "Google sign-in popup was closed."
              : err.message || "Google sign-in failed.";
          authMsg = { type: "err", text: msg };
          renderLogin(root);
        }
      });
    }
    root.querySelectorAll(".greeter-tab").forEach((t) => {
      t.addEventListener("click", () => { authTab = t.dataset.tab; authMsg = null; renderLogin(root); });
    });

    document.getElementById("authForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("authEmail").value.trim();
      const pass = document.getElementById("authPass")?.value || "";
      const btn = document.getElementById("authSubmitBtn");
      btn.disabled = true;
      btn.textContent = "Please wait...";
      authMsg = null;

      try {
        if (authTab === "signin") {
          const verified = await fbSignIn(email, pass);
          if (!verified) {
            screen = "verify";
            render();
            return;
          }
          await hydrateFromBackend();
          screen = "grub";
          render();
        } else if (authTab === "signup") {
          await fbSignUp(email, pass);
          screen = "verify";
          render();
        } else {
          await fbSendPasswordReset(email);
          authMsg = { type: "ok", text: "Password reset email sent (if registered in Firebase)." };
          renderLogin(root);
        }
      } catch (err) {
        authMsg = { type: "err", text: err.message || "Authentication failed." };
        renderLogin(root);
      }
    });
  }

  function renderVerify(root) {
    root.innerHTML = `
      <div class="lightdm">
        <div class="lightdm-bar">
          <span>dualboot-cloud</span>
          <div class="lightdm-bar-right">
            <span id="liveClock">${esc(clockStr())}</span>
          </div>
        </div>
        <div class="lightdm-center">
          <div class="greeter-card">
            <div class="greeter-head">
              <div class="greeter-avatar">${ICONS.shield}</div>
              <h1>Verify Your Email</h1>
              <p>${esc(session?.email || "")}</p>
            </div>
            <div class="greeter-body">
              <div class="msg-box warn">
                Firebase sent a verification link to your inbox. You <strong>must</strong> verify before accessing GRUB or Firestore.
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                <button id="checkVerifiedBtn" class="sys-btn sys-btn-primary" type="button">I've Verified — Continue</button>
                <button id="resendVerifyBtn" class="sys-btn" type="button">Resend Verification Email</button>
              </div>
              <div style="margin-top:14px;padding-top:12px;border-top:1px solid #2c323d;">
                <div class="field" style="margin-bottom:8px;">
                  <label for="oobLinkInput">Link shows "page mode is invalid"? Paste the email link here to verify instantly:</label>
                  <input id="oobLinkInput" class="input" type="text" placeholder="https://...verifyEmail&oobCode=..." />
                </div>
                <button id="applyOobBtn" class="sys-btn sys-btn-parrot" type="button" style="width:100%;">Verify Using Email Link</button>
              </div>
              <div style="margin-top:10px;">
                <button id="verifySignOutBtn" class="sys-btn sys-btn-danger" type="button" style="width:100%;">Sign Out</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.getElementById("checkVerifiedBtn").addEventListener("click", async () => {
      try {
        const u = await fbLookupUser();
        if (!u.emailVerified) {
          notify("Not verified yet. Open the link in your email (check spam) and retry.");
          return;
        }
        await fbRefreshIdToken(); // Mint fresh JWT containing email_verified: true
        await hydrateFromBackend();
        screen = "grub";
        render();
      } catch (e) {
        notify(e.message);
      }
    });
    document.getElementById("resendVerifyBtn").addEventListener("click", async () => {
      try { await fbSendVerificationEmail(); notify("Verification email resent."); }
      catch (e) { notify(e.message); }
    });
    document.getElementById("applyOobBtn").addEventListener("click", async () => {
      const val = document.getElementById("oobLinkInput").value;
      const btn = document.getElementById("applyOobBtn");
      btn.disabled = true;
      btn.textContent = "Verifying...";
      try {
        await fbApplyVerifyCode(val);
        await fbLookupUser();
        await fbRefreshIdToken();
        await hydrateFromBackend();
        notify("Email verified!");
        screen = "grub";
        render();
      } catch (e) {
        notify(e.message);
        btn.disabled = false;
        btn.textContent = "Verify Using Email Link";
      }
    });
    document.getElementById("verifySignOutBtn").addEventListener("click", fbSignOut);
  }

  function renderGrub(root) {
    const entries = [
      { id: "kali", label: "Kali GNU/Linux" },
      { id: "parrot", label: "Parrot Security 6.x (Kernel 6.11-parrot1-amd64)" },
    ];
    const egressOk = canUseEgress();

    root.innerHTML = `
      <div class="grub-screen">
        <div class="grub-center">
          <p class="grub-title">GNU GRUB  version 2.12</p>
          <div class="grub-box" role="listbox">
            ${entries.map((en, i) => `<button type="button" class="grub-item ${grubIdx === i ? "selected" : ""}" data-grub="${i}">${grubIdx === i ? "*" : " "}${esc(en.label)}</button>`).join("")}
          </div>
          <p class="grub-help">Use the ↑ and ↓ keys to select which entry is highlighted.<br/>Press enter to boot the selected OS, or double-tap on mobile.</p>
        </div>
        <div class="grub-meta-bar">
          <div class="grub-inline-group">
            <span>Verified: <strong>${esc(profile?.email || session?.email)}</strong></span>
            <span class="tag ${profile?.role === "admin" ? "tag-warn" : "tag-ok"}">${esc((profile?.role || "user").toUpperCase())} / ${esc((profile?.tier || "free").toUpperCase())}</span>
          </div>
          <div class="grub-inline-group">
            <button type="button" class="sys-btn sys-btn-sm ${bootMode === "desktop" ? "sys-btn-primary" : ""}" id="gModeDesk">Desktop GUI</button>
            <button type="button" class="sys-btn sys-btn-sm ${bootMode === "terminal" ? "sys-btn-primary" : ""}" id="gModeTerm">TTY Terminal</button>
            <button type="button" class="sys-btn sys-btn-sm ${netProfile === "lab" ? "sys-btn-parrot" : ""}" id="gNetLab">VLAN 10 Lab</button>
            <button type="button" class="sys-btn sys-btn-sm ${netProfile === "egress" ? "sys-btn-primary" : ""}" id="gNetEg" ${egressOk ? "" : "disabled"}>VLAN 20 Egress${egressOk ? "" : " (locked)"}</button>
            <button type="button" class="sys-btn sys-btn-sm sys-btn-primary" id="gBootBtn">Boot Selected</button>
            <button type="button" class="sys-btn sys-btn-sm" id="gLogoutBtn">Sign Out</button>
          </div>
        </div>
      </div>
    `;
    root.querySelectorAll("[data-grub]").forEach((btn) => {
      btn.addEventListener("click", () => { grubIdx = Number(btn.dataset.grub); renderGrub(root); });
      btn.addEventListener("dblclick", () => triggerGrubSelection(Number(btn.dataset.grub)));
    });
    document.getElementById("gModeDesk").addEventListener("click", () => { bootMode = "desktop"; renderGrub(root); });
    document.getElementById("gModeTerm").addEventListener("click", () => { bootMode = "terminal"; renderGrub(root); });
    document.getElementById("gNetLab").addEventListener("click", () => { netProfile = "lab"; renderGrub(root); });
    document.getElementById("gNetEg").addEventListener("click", () => { if (egressOk) { netProfile = "egress"; renderGrub(root); } });
    document.getElementById("gBootBtn").addEventListener("click", () => triggerGrubSelection(grubIdx));
    document.getElementById("gLogoutBtn").addEventListener("click", fbSignOut);
  }
  function triggerGrubSelection(idx) {
    bootOs(idx === 1 ? "parrot" : "kali", null, netProfile);
  }

  function renderTtyFull(root) {
    const info = OS_INFO[activeOs];
    const other = activeOs === "kali" ? "parrot" : "kali";
    root.innerHTML = `
      <div class="tty-full">
        <div class="tty-topbar">
          <div class="row"><strong>${esc(info.name)} (TTY1)</strong><span class="tag ${netProfile === "egress" ? "tag-kali" : "tag-ok"}">${netProfile === "egress" ? "VLAN 20" : "VLAN 10"}</span></div>
          <div class="row">
            <button type="button" class="sys-btn sys-btn-sm" id="ttyToGui">Start GUI</button>
            <button type="button" class="sys-btn sys-btn-sm" id="ttySwitch">Switch → ${OS_INFO[other].shortName}</button>
            <button type="button" class="sys-btn sys-btn-sm" id="ttyGrub">GRUB</button>
          </div>
        </div>
        <div id="ttyMount" class="term-wrap" style="flex:1;min-height:0;"></div>
      </div>
    `;
    document.getElementById("ttyToGui").addEventListener("click", () => { bootMode = "desktop"; screen = "desktop"; openWindow("terminal"); render(); });
    document.getElementById("ttySwitch").addEventListener("click", () => bootOs(other, activeOs, netProfile));
    document.getElementById("ttyGrub").addEventListener("click", () => { screen = "grub"; render(); });
    mountTerminal(document.getElementById("ttyMount"), info);
  }

  function renderDesktop(root) {
    const info = OS_INFO[activeOs];
    const other = activeOs === "kali" ? "parrot" : "kali";
    const isParrot = activeOs === "parrot";
    const topTasks = windows.map((w) => `<button type="button" class="panel-btn ${w.id === activeWinId && !w.min ? "task-active" : ""}" data-focus-win="${w.id}">${esc(w.title.split(" — ")[0])}</button>`).join("");
    const menuHtml = menuOpen ? renderAppMenu(info, other) : "";

    root.innerHTML = `
      <div class="os-shell ${activeOs}">
        <div class="os-panel os-panel-top">
          <div class="panel-left">
            <button type="button" class="panel-btn ${menuOpen ? "active" : ""}" id="appMenuToggle">${isParrot ? "Applications" : `${ICONS.kali}<span>Menu</span>`}</button>
            ${isParrot ? `<button type="button" class="panel-btn hide-sm" data-open-app="files">Places</button>` : ""}
            <button type="button" class="panel-btn" data-open-app="terminal">${ICONS.term}</button>
            <button type="button" class="panel-btn hide-sm" data-open-app="files">${ICONS.folder}</button>
            ${!isParrot ? `<div class="ws-strip hide-sm"><span class="ws-box current">1</span><span class="ws-box">2</span><span class="ws-box">3</span><span class="ws-box">4</span></div>` : ""}
          </div>
          ${!isParrot ? `<div class="panel-tasks">${topTasks}</div>` : `<div></div>`}
          <div class="panel-right">
            ${isParrot ? `<span class="tray-pill hide-sm">AnonSurf: OFF</span>` : ""}
            <span class="tray-pill">${netProfile === "egress" ? "VLAN 20" : "VLAN 10"}</span>
            ${profile?.role === "admin" ? `<button type="button" class="panel-btn hide-sm" id="topSettingsBtn">Backend</button>` : ""}
            <span id="liveClock" class="tray-pill">${esc(clockStr())}</span>
            <button type="button" class="panel-btn" id="topPowerBtn">⏻</button>
          </div>
        </div>
        ${menuHtml}
        <div class="desktop-canvas" id="desktopCanvas">
          <div class="wallpaper-mark"><pre style="font-family:var(--font-mono);font-size:13px;line-height:1.15;color:${isParrot ? "#5bc7bb" : "#5a8fe8"};margin:0;">${esc(info.ascii)}</pre></div>
          <div class="desktop-icons">
            <button class="desk-icon" type="button" data-open-app="files">${ICONS.folder}<span>shared</span></button>
            <button class="desk-icon" type="button" data-open-app="terminal">${ICONS.term}<span>${esc(info.termName)}</span></button>
            <button class="desk-icon" type="button" data-open-app="editor">${ICONS.editor}<span>${esc(info.editorName)}</span></button>
            <button class="desk-icon" type="button" data-open-app="monitor">${ICONS.monitor}<span>${esc(info.monName)}</span></button>
            <button class="desk-icon" type="button" id="deskSwitchBtn">${ICONS.switchOs}<span>${esc(OS_INFO[other].shortName)}</span></button>
            ${profile?.role === "admin" ? `<button class="desk-icon" type="button" data-open-app="admin">${ICONS.shield}<span>Admin</span></button>` : ""}
          </div>
          ${windows.filter((w) => !w.min).sort((a, b) => a.z - b.z).map((w) => `
            <div class="os-win ${w.max ? "maximized" : ""}" data-win-id="${w.id}" style="left:${w.x}px;top:${w.y}px;width:${w.w}px;height:${w.h}px;z-index:${w.z};">
              <div class="os-win-bar" data-drag-win="${w.id}">
                <span>${esc(w.title)}</span>
                <div class="win-ctls">
                  <button class="win-ctl" type="button" data-min-win="${w.id}">_</button>
                  <button class="win-ctl" type="button" data-max-win="${w.id}">□</button>
                  <button class="win-ctl close" type="button" data-close-win="${w.id}">×</button>
                </div>
              </div>
              <div class="os-win-body" id="win-body-${w.id}"></div>
            </div>`).join("")}
        </div>
        ${isParrot ? `
        <div class="os-panel os-panel-bottom">
          <div class="panel-left"><button type="button" class="panel-btn" id="showDesktopBtn">▭</button></div>
          <div class="panel-tasks">${topTasks}</div>
          <div class="panel-right"><div class="ws-strip"><span class="ws-box current">1</span><span class="ws-box">2</span><span class="ws-box">3</span><span class="ws-box">4</span></div></div>
        </div>` : ""}
      </div>
    `;

    document.getElementById("appMenuToggle").addEventListener("click", (e) => { e.stopPropagation(); menuOpen = !menuOpen; render(); });
    document.getElementById("deskSwitchBtn").addEventListener("click", () => bootOs(other, activeOs, netProfile));
    document.getElementById("topPowerBtn").addEventListener("click", openPowerMenu);
    const tsBtn = document.getElementById("topSettingsBtn");
    if (tsBtn) tsBtn.addEventListener("click", openSettingsDialog);
    const sdBtn = document.getElementById("showDesktopBtn");
    if (sdBtn) sdBtn.addEventListener("click", () => { windows.forEach((w) => (w.min = true)); render(); });

    root.querySelectorAll("[data-open-app]").forEach((el) => el.addEventListener("click", () => openWindow(el.dataset.openApp)));
    root.querySelectorAll("[data-focus-win]").forEach((el) => el.addEventListener("click", () => {
      const w = windows.find((x) => x.id === el.dataset.focusWin);
      if (!w) return;
      if (w.id === activeWinId && !w.min) w.min = true; else { w.min = false; w.z = ++zCounter; activeWinId = w.id; }
      render();
    }));
    root.querySelectorAll("[data-win-id]").forEach((el) => el.addEventListener("mousedown", () => {
      const w = windows.find((x) => x.id === el.dataset.winId);
      if (w && w.id !== activeWinId) { w.z = ++zCounter; activeWinId = w.id; el.style.zIndex = String(w.z); }
    }));
    root.querySelectorAll("[data-min-win]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const w = windows.find((x) => x.id === b.dataset.minWin); if (w) w.min = true; render(); }));
    root.querySelectorAll("[data-max-win]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const w = windows.find((x) => x.id === b.dataset.maxWin); if (w) w.max = !w.max; render(); }));
    root.querySelectorAll("[data-close-win]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); windows = windows.filter((x) => x.id !== b.dataset.closeWin); render(); }));
    root.querySelectorAll("[data-drag-win]").forEach((bar) => bar.addEventListener("mousedown", (e) => {
      if (e.target.closest("button") || window.innerWidth <= 720) return;
      const w = windows.find((x) => x.id === bar.dataset.dragWin);
      if (!w || w.max) return;
      const sx = e.clientX, sy = e.clientY, ox = w.x, oy = w.y;
      const move = (ev) => {
        w.x = Math.max(0, ox + ev.clientX - sx);
        w.y = Math.max(0, oy + ev.clientY - sy);
        const el = root.querySelector(`[data-win-id="${w.id}"]`);
        if (el) { el.style.left = w.x + "px"; el.style.top = w.y + "px"; }
      };
      const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
      window.addEventListener("mousemove", move);
      window.addEventListener("mouseup", up);
    }));

    if (menuOpen) {
      root.querySelectorAll("[data-menu-cat]").forEach((c) => c.addEventListener("click", (e) => { e.stopPropagation(); menuCat = c.dataset.menuCat; render(); }));
      root.querySelectorAll("[data-menu-tool]").forEach((t) => t.addEventListener("click", () => {
        menuOpen = false;
        openWindow("terminal");
        appendTerm(`# '${t.dataset.menuTool}' requires a live Proxmox/KVM server (connect in Settings)`, "t-warn");
        render();
      }));
      document.getElementById("menuSwitchBtn")?.addEventListener("click", () => bootOs(other, activeOs, netProfile));
      document.getElementById("menuGrubBtn")?.addEventListener("click", () => { menuOpen = false; screen = "grub"; render(); });
      document.getElementById("menuLogoutBtn")?.addEventListener("click", fbSignOut);
      document.getElementById("desktopCanvas").addEventListener("click", () => { if (menuOpen) { menuOpen = false; render(); } }, { once: true });
    }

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
    return `
      <div class="app-menu">
        <div class="app-menu-head"><strong>${esc(profile?.email || "labuser")}</strong><span class="tag ${info.tagClass}">${esc(info.shortName)}</span></div>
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
          <div class="app-items">${(info.cats[menuCat] || []).map((t) => `<button type="button" class="app-item" data-menu-tool="${esc(t)}"><span>${esc(t)}</span><small>CLI</small></button>`).join("")}</div>
        </div>
        <div class="app-menu-foot">
          <button type="button" class="sys-btn sys-btn-sm" id="menuSwitchBtn">Switch → ${esc(OS_INFO[other].shortName)}</button>
          <div class="row"><button type="button" class="sys-btn sys-btn-sm" id="menuGrubBtn">GRUB</button><button type="button" class="sys-btn sys-btn-sm sys-btn-danger" id="menuLogoutBtn">Log Out</button></div>
        </div>
      </div>
    `;
  }

  function openPowerMenu() {
    const other = activeOs === "kali" ? "parrot" : "kali";
    openDialog(
      "Session Power Options",
      `<p style="margin:0 0 12px;color:var(--text-dim);">Verified: <strong>${esc(profile?.email)}</strong> (${esc(profile?.role)} / ${esc(profile?.tier)})</p>
      <div class="row">
        <button id="pwSwitch" class="sys-btn sys-btn-primary" type="button">Switch → ${esc(OS_INFO[other].shortName)}</button>
        <button id="pwReboot" class="sys-btn" type="button">Reboot</button>
        <button id="pwGrub" class="sys-btn" type="button">Power Off to GRUB</button>
        ${profile?.role === "admin" ? `<button id="pwSettings" class="sys-btn" type="button">Backend URL</button>` : ""}
        <button id="pwLogout" class="sys-btn sys-btn-danger" type="button">Sign Out</button>
      </div>`
    );
    document.getElementById("pwSwitch").addEventListener("click", () => { closeDialog(); bootOs(other, activeOs, netProfile); });
    document.getElementById("pwReboot").addEventListener("click", () => { closeDialog(); bootOs(activeOs, activeOs, netProfile); });
    document.getElementById("pwGrub").addEventListener("click", async () => { closeDialog(); await recordSessionEvent(activeOs, bootMode, netProfile, "poweroff"); screen = "grub"; render(); });
    document.getElementById("pwSettings")?.addEventListener("click", openSettingsDialog);
    document.getElementById("pwLogout").addEventListener("click", () => { closeDialog(); fbSignOut(); });
  }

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
      if (e.key === "ArrowUp" && cmdHistory.length) { e.preventDefault(); histIdx = histIdx === -1 ? cmdHistory.length - 1 : Math.max(0, histIdx - 1); input.value = cmdHistory[histIdx]; }
      else if (e.key === "ArrowDown" && histIdx !== -1) { e.preventDefault(); histIdx += 1; if (histIdx >= cmdHistory.length) { histIdx = -1; input.value = ""; } else input.value = cmdHistory[histIdx]; }
      else if (e.key === "Tab") {
        e.preventDefault();
        const parts = input.value.split(/\s+/);
        const last = parts[parts.length - 1] || "";
        const m = listChildren(cwd).find((c) => c.name.toLowerCase().startsWith(last.toLowerCase()));
        if (m) { parts[parts.length - 1] = m.name; input.value = parts.join(" "); }
      }
    });
    container.querySelectorAll("[data-tk]").forEach((btn) => btn.addEventListener("click", async () => {
      const k = btn.dataset.tk;
      if (k === "ESC") { input.value = ""; ctrlArmed = false; altArmed = false; }
      else if (k === "CTRL") { ctrlArmed = !ctrlArmed; btn.classList.toggle("armed", ctrlArmed); }
      else if (k === "ALT") { altArmed = !altArmed; btn.classList.toggle("armed", altArmed); }
      else if (k === "UP" && cmdHistory.length) { histIdx = histIdx === -1 ? cmdHistory.length - 1 : Math.max(0, histIdx - 1); input.value = cmdHistory[histIdx]; }
      else if (k === "DOWN" && histIdx !== -1) { histIdx += 1; if (histIdx >= cmdHistory.length) { histIdx = -1; input.value = ""; } else input.value = cmdHistory[histIdx]; }
      else if (k === "TAB") {
        const parts = input.value.split(/\s+/);
        const last = parts[parts.length - 1] || "";
        const m = listChildren(cwd).find((c) => c.name.toLowerCase().startsWith(last.toLowerCase()));
        if (m) { parts[parts.length - 1] = m.name; input.value = parts.join(" "); }
      } else if (k === "PASTE") {
        try { input.value += await navigator.clipboard.readText(); } catch { notify("Long-press input to paste."); }
      } else input.value += k;
      input.focus();
    }));
  }

  function renderTermOnly() {
    const out = document.getElementById("termOut");
    if (!out) return;
    out.innerHTML = termLogs.map((l) => `<div class="t-line ${esc(l.cls)}">${esc(l.text)}</div>`).join("");
    out.scrollTop = out.scrollHeight;
  }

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
          <div class="fm-places">${places.map((p) => `<button type="button" class="fm-place ${p === curPath ? "active" : ""}" data-place="${esc(p)}">${esc(p === HOME ? "shared" : baseOf(p))}</button>`).join("")}</div>
          <div class="fm-list">
            ${kids.map((k) => `<div class="fm-row"><button type="button" class="fm-name-btn" data-open-path="${esc(k.path)}" data-open-type="${esc(k.node_type)}">${k.node_type === "dir" ? "[DIR] " : "[TXT] "}${esc(k.name)}</button><div class="row"><span style="color:var(--text-muted);">${k.node_type === "file" ? `${(k.content || "").length} B` : ""}</span><button type="button" class="sys-btn sys-btn-sm sys-btn-danger" data-del-path="${esc(k.path)}">Del</button></div></div>`).join("") || `<div style="color:var(--text-muted);padding:10px;">Empty directory</div>`}
          </div>
        </div>
      </div>
    `;
    const refresh = () => { win.title = `${info.fmName} — ${showPath(win.data.path)}`; render(); };
    container.querySelector(`#fmUp-${win.id}`)?.addEventListener("click", () => { win.data.path = up; refresh(); });
    container.querySelector(`#fmRef-${win.id}`).addEventListener("click", async () => { await loadSharedFs(); refresh(); });
    container.querySelector(`#fmMkdir-${win.id}`).addEventListener("click", async () => {
      const name = (prompt("Folder name:") || "").replace(/[\\/]/g, "").trim();
      if (!name) return;
      try { await upsertFsNode(`${curPath}/${name}`, "dir", ""); refresh(); } catch (e) { notify(e.message); }
    });
    container.querySelector(`#fmNew-${win.id}`).addEventListener("click", async () => {
      const name = (prompt("Filename:") || "").replace(/[\\/]/g, "").trim();
      if (!name) return;
      try { await upsertFsNode(`${curPath}/${name}`, "file", ""); openWindow("editor", { path: `${curPath}/${name}` }); } catch (e) { notify(e.message); }
    });
    container.querySelectorAll("[data-place]").forEach((b) => b.addEventListener("click", () => { win.data.path = b.dataset.place; refresh(); }));
    container.querySelectorAll("[data-open-path]").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.openType === "dir") { win.data.path = b.dataset.openPath; refresh(); } else openWindow("editor", { path: b.dataset.openPath });
    }));
    container.querySelectorAll("[data-del-path]").forEach((b) => b.addEventListener("click", async () => {
      try { await removeFsNode(b.dataset.delPath); refresh(); } catch (e) { notify(e.message); }
    }));
  }

  function mountEditor(container, win) {
    const p = normPath(win.data?.path || `${HOME}/untitled.txt`);
    const existing = fsMap.get(p);
    container.innerHTML = `
      <div class="editor-wrap">
        <div class="editor-bar">
          <span style="font-family:var(--font-mono);">${esc(showPath(p))}</span>
          <button type="button" class="sys-btn sys-btn-sm sys-btn-primary" id="edSave-${win.id}">Save</button>
        </div>
        <textarea id="edArea-${win.id}" class="editor-area" spellcheck="false">${esc(existing?.content || "")}</textarea>
      </div>
    `;
    container.querySelector(`#edSave-${win.id}`).addEventListener("click", async () => {
      try {
        await upsertFsNode(p, "file", container.querySelector(`#edArea-${win.id}`).value);
        notify(`Saved ${showPath(p)}${cfg.backendApiUrl ? " to custom backend." : " locally."}`);
      } catch (e) { notify(e.message); }
    });
  }

  function mountMonitor(container, info) {
    const fileCount = Array.from(fsMap.values()).filter((n) => n.node_type === "file").length;
    container.innerHTML = `
      <div class="panel-pad">
        <div class="kpi-row">
          <div class="kpi"><span>OS</span><strong>${esc(info.shortName)}</strong></div>
          <div class="kpi"><span>Network</span><strong>${netProfile === "egress" ? "VLAN 20" : "VLAN 10"}</strong></div>
          <div class="kpi"><span>Shared Files</span><strong>${fileCount}</strong></div>
          <div class="kpi"><span>Role</span><strong>${esc((profile?.role || "user").toUpperCase())}</strong></div>
        </div>
        <div class="msg-box ${cfg.backendApiUrl || cfg.firebaseProjectId ? "ok" : "warn"}">
          <strong>Auth:</strong> Firebase (email verified)<br/>
          <strong>Storage:</strong> ${cfg.backendApiUrl ? esc(cfg.backendApiUrl) : cfg.firebaseProjectId ? `Cloud Firestore (${esc(cfg.firebaseProjectId)})` : "Local fallback"}
        </div>
        <div class="row">
          ${profile?.role === "admin" ? `<button type="button" class="sys-btn" id="monCfgBtn">Backend URL</button>` : ""}
          <button type="button" class="sys-btn sys-btn-primary" id="monSwitchBtn">Switch OS</button>
        </div>
      </div>
    `;
    container.querySelector("#monCfgBtn")?.addEventListener("click", openSettingsDialog);
    container.querySelector("#monSwitchBtn").addEventListener("click", () => bootOs(activeOs === "kali" ? "parrot" : "kali", activeOs, netProfile));
  }

  function mountAdminWindow(container) {
    if (profile?.role !== "admin") {
      container.innerHTML = `<div class="panel-pad"><div class="msg-box err">Admin role required (set via <code>ADMIN_EMAILS</code> on your custom backend).</div></div>`;
      return;
    }
    container.innerHTML = `
      <div class="panel-pad">
        <div class="row" style="justify-content:space-between;">
          <strong>Custom Backend Admin Control Plane</strong>
          <div class="row">
            <button type="button" class="sys-btn sys-btn-sm" id="admRefresh">Refresh</button>
            <button type="button" class="sys-btn sys-btn-sm ${appSettings.waitlist_enabled ? "sys-btn-danger" : ""}" id="admWaitlist">Waitlist: ${appSettings.waitlist_enabled ? "ON" : "OFF"}</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Email</th><th>Role / Tier</th><th>KYC</th><th>Network</th><th>Controls</th></tr></thead>
            <tbody>
              ${adminUsers.map((u) => `
                <tr>
                  <td style="font-family:var(--font-mono);">${esc(u.email)}</td>
                  <td><span class="tag">${esc(u.role)}</span> <span class="tag ${u.tier === "paid" ? "tag-parrot" : "tag-ok"}">${esc(u.tier)}</span></td>
                  <td><span class="tag">${esc(u.kyc_status)}</span></td>
                  <td>${u.network_killed ? `<span class="tag tag-danger">KILLED</span>` : `<span class="tag tag-ok">ACTIVE</span>`}</td>
                  <td>
                    <div class="row">
                      <button type="button" class="sys-btn sys-btn-sm" data-adm-kyc="${esc(u.uid)}">${u.kyc_status === "verified" ? "Revoke Paid" : "Verify Paid"}</button>
                      <button type="button" class="sys-btn sys-btn-sm ${u.network_killed ? "sys-btn-parrot" : "sys-btn-danger"}" data-adm-kill="${esc(u.uid)}">${u.network_killed ? "Restore" : "Kill Net"}</button>
                    </div>
                  </td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Time</th><th>Admin</th><th>Action</th><th>Target</th><th>Detail</th></tr></thead>
            <tbody>
              ${adminAudit.map((a) => `<tr><td style="font-family:var(--font-mono);">${esc((a.created_at || "").slice(11, 19))}</td><td>${esc(a.admin_email)}</td><td><span class="tag tag-warn">${esc(a.action)}</span></td><td style="font-family:var(--font-mono);">${esc(a.target)}</td><td>${esc(a.detail)}</td></tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
    container.querySelector("#admRefresh").addEventListener("click", async () => { await loadAdminData(); render(); });
    container.querySelector("#admWaitlist").addEventListener("click", adminToggleWaitlist);
    container.querySelectorAll("[data-adm-kyc]").forEach((btn) => btn.addEventListener("click", async () => {
      const u = adminUsers.find((x) => x.uid === btn.dataset.admKyc);
      if (!u) return;
      const v = u.kyc_status !== "verified";
      await adminUpdateUser(u, { tier: v ? "paid" : "free", kyc_status: v ? "verified" : "none" }, "KYC_UPDATE");
    }));
    container.querySelectorAll("[data-adm-kill]").forEach((btn) => btn.addEventListener("click", async () => {
      const u = adminUsers.find((x) => x.uid === btn.dataset.admKill);
      if (!u) return;
      await adminUpdateUser(u, { network_killed: !u.network_killed }, !u.network_killed ? "KILL_SWITCH" : "RESTORE_NET");
    }));
  }

  /* ------------------------------------------------------------------
   * Global Listeners & Boot
   * ------------------------------------------------------------------ */
  document.getElementById("dialogClose").addEventListener("click", closeDialog);
  document.getElementById("dialogBackdrop").addEventListener("click", (e) => { if (e.target.id === "dialogBackdrop") closeDialog(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!document.getElementById("dialogBackdrop").hidden) { closeDialog(); return; }
      if (menuOpen) { menuOpen = false; render(); return; }
    }
    if (screen === "grub" && document.getElementById("dialogBackdrop").hidden && document.getElementById("bootScreen").hidden) {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); grubIdx = grubIdx === 0 ? 1 : 0; render(); }
      else if (e.key === "Enter") { e.preventDefault(); triggerGrubSelection(grubIdx); }
    }
  });

  clearInterval(clockTimer);
  clockTimer = setInterval(() => { const el = document.getElementById("liveClock"); if (el) el.textContent = clockStr(); }, 15000);

  (async function init() {
    // Handle direct Firebase email action links (?mode=verifyEmail&oobCode=...)
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode");
    const oobCode = params.get("oobCode");

    if (mode === "verifyEmail" && oobCode && isFirebaseConfigured()) {
      try {
        await fbApplyVerifyCode(oobCode);
        authMsg = { type: "ok", text: "Email verified successfully! You can now sign in (or continue below)." };
        window.history.replaceState({}, document.title, window.location.pathname);
        if (session?.idToken) {
          await fbLookupUser();
          await fbRefreshIdToken();
          await hydrateFromBackend();
          screen = "grub";
          render();
          return;
        }
      } catch (e) {
        authMsg = { type: "err", text: `Verification link error: ${e.message}` };
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } else if (mode === "resetPassword" && oobCode && isFirebaseConfigured()) {
      const nextPass = prompt("Enter your new password (min 6 characters):");
      if (nextPass && nextPass.length >= 6) {
        try {
          await fbConfirmPasswordReset(oobCode, nextPass);
          authMsg = { type: "ok", text: "Password updated! Please sign in with your new password." };
        } catch (e) {
          authMsg = { type: "err", text: `Password reset failed: ${e.message}` };
        }
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    if (session?.idToken && isFirebaseConfigured()) {
      try {
        const u = await fbLookupUser();
        if (!u.emailVerified) screen = "verify";
        else { await hydrateFromBackend(); screen = "grub"; }
      } catch {
        saveSession(null);
        screen = "login";
      }
    }
    render();
  })();
})();
