"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { SHARED_HOME } = require("./security");

function openDatabase(dbPath) {
  const resolved = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const db = new DatabaseSync(resolved);

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS users (
      uid TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      email_verified INTEGER NOT NULL DEFAULT 0,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'paid')),
      kyc_status TEXT NOT NULL DEFAULT 'none' CHECK (kyc_status IN ('none', 'pending', 'verified', 'rejected')),
      network_killed INTEGER NOT NULL DEFAULT 0,
      active_os TEXT CHECK (active_os IN ('kali', 'parrot') OR active_os IS NULL),
      last_mode TEXT NOT NULL DEFAULT 'desktop' CHECK (last_mode IN ('desktop', 'terminal')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS shared_fs (
      uid TEXT NOT NULL,
      path TEXT NOT NULL,
      node_type TEXT NOT NULL CHECK (node_type IN ('dir', 'file')),
      content TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (uid, path),
      FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS vm_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uid TEXT NOT NULL,
      os TEXT NOT NULL CHECK (os IN ('kali', 'parrot')),
      mode TEXT NOT NULL CHECK (mode IN ('desktop', 'terminal')),
      network_profile TEXT NOT NULL CHECK (network_profile IN ('lab', 'egress')),
      event TEXT NOT NULL CHECK (event IN ('boot', 'switch', 'poweroff')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_uid TEXT,
      admin_email TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_shared_fs_uid ON shared_fs(uid);
    CREATE INDEX IF NOT EXISTS idx_vm_sessions_uid_time ON vm_sessions(uid, created_at DESC);
  `);

  db.prepare(`
    INSERT INTO app_settings (key, value) VALUES ('waitlist_enabled', 'false')
    ON CONFLICT(key) DO NOTHING
  `).run();

  return db;
}

function serializeUser(row) {
  if (!row) return null;
  return {
    uid: row.uid,
    email: row.email,
    email_verified: Boolean(row.email_verified),
    role: row.role,
    tier: row.tier,
    kyc_status: row.kyc_status,
    network_killed: Boolean(row.network_killed),
    active_os: row.active_os || null,
    last_mode: row.last_mode || "desktop",
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function ensureUserAndSeed(db, { uid, email, emailVerified, isAdminEmail }) {
  const existing = db.prepare("SELECT * FROM users WHERE uid = ?").get(uid);
  if (!existing) {
    // Check waitlist before provisioning brand-new non-admin users
    const role = isAdminEmail ? "admin" : "user";
    const tier = isAdminEmail ? "paid" : "free";
    const kyc = isAdminEmail ? "verified" : "none";

    db.prepare(`
      INSERT INTO users (uid, email, email_verified, role, tier, kyc_status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(uid, email.toLowerCase(), emailVerified ? 1 : 0, role, tier, kyc);

    const seed = db.prepare(`
      INSERT INTO shared_fs (uid, path, node_type, content)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(uid, path) DO NOTHING
    `);
    seed.run(uid, SHARED_HOME, "dir", "");
    seed.run(uid, `${SHARED_HOME}/Documents`, "dir", "");
    seed.run(
      uid,
      `${SHARED_HOME}/Documents/welcome.txt`,
      "file",
      "Welcome to DualBoot Cloud!\n\nYour account is verified by Firebase Auth and this file is stored on your own hardened backend database.\nFiles in ~/shared persist across Kali Linux and Parrot OS dual-boot switches.\n"
    );
    seed.run(uid, `${SHARED_HOME}/Downloads`, "dir", "");
    seed.run(uid, `${SHARED_HOME}/Notes`, "dir", "");
    seed.run(
      uid,
      `${SHARED_HOME}/Notes/checklist.md`,
      "file",
      "# Dual-Boot Notes\n- Auth: Firebase Email/Password + Mandatory Verification\n- Backend: Custom Node.js Express + SQLite WAL\n- Shared mount: /mnt/shared (~/shared)\n"
    );
    seed.run(uid, `${SHARED_HOME}/Projects`, "dir", "");
    seed.run(uid, `${SHARED_HOME}/Tools`, "dir", "");
    seed.run(uid, `${SHARED_HOME}/Wordlists`, "dir", "");
  } else {
    const promote = isAdminEmail && existing.role !== "admin";
    db.prepare(`
      UPDATE users
      SET email = ?, email_verified = ?, role = ?, updated_at = datetime('now')
      WHERE uid = ?
    `).run(email.toLowerCase(), emailVerified ? 1 : 0, promote ? "admin" : existing.role, uid);
  }
  return serializeUser(db.prepare("SELECT * FROM users WHERE uid = ?").get(uid));
}

function getSetting(db, key, fallback = "false") {
  const row = db.prepare("SELECT value FROM app_settings WHERE key = ?").get(key);
  return row ? row.value : fallback;
}

function setSetting(db, key, value) {
  db.prepare(`
    INSERT INTO app_settings (key, value, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `).run(key, String(value));
}

function writeAudit(db, { adminUid, adminEmail, action, target, detail }) {
  db.prepare(`
    INSERT INTO audit_logs (admin_uid, admin_email, action, target, detail)
    VALUES (?, ?, ?, ?, ?)
  `).run(adminUid || null, adminEmail || "system", action, target, detail || "");
}

module.exports = {
  openDatabase,
  serializeUser,
  ensureUserAndSeed,
  getSetting,
  setSetting,
  writeAudit,
};
