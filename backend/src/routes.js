"use strict";

const dns = require("node:dns/promises");
const express = require("express");
const {
  SHARED_HOME,
  safeSharedPath,
  parentPath,
  assertValidContent,
  badRequest,
  httpError,
} = require("./security");
const { serializeUser, getSetting, setSetting, writeAudit } = require("./db");

function canUseEgress(user) {
  return (
    user.role === "admin" ||
    (user.tier === "paid" && user.kyc_status === "verified" && !user.network_killed)
  );
}

function buildRoutes(db, { requireAuth, requireAdmin }) {
  const router = express.Router();

  // Public health check (no sensitive data)
  router.get("/health", (_req, res) => {
    res.json({
      ok: true,
      service: "dualboot-cloud-backend",
      auth: "firebase-email-verified",
      time: new Date().toISOString(),
    });
  });

  // All routes below require cryptographically verified Firebase ID Token + email_verified=true
  router.use(requireAuth);

  router.get("/me", (req, res) => {
    res.json({
      profile: req.user,
      allowed_networks: canUseEgress(req.user) ? ["lab", "egress"] : ["lab"],
      waitlist_enabled: getSetting(db, "waitlist_enabled") === "true",
    });
  });

  // VM lifecycle event recording (server enforces tier/network permissions!)
  router.post("/vm/event", (req, res, next) => {
    try {
      const os = req.body?.os;
      const mode = req.body?.mode;
      const requestedNet = req.body?.network_profile || "lab";
      const event = req.body?.event;

      if (!["kali", "parrot"].includes(os)) throw badRequest("Invalid OS (expected kali or parrot).");
      if (!["desktop", "terminal"].includes(mode)) throw badRequest("Invalid mode.");
      if (!["boot", "switch", "poweroff"].includes(event)) throw badRequest("Invalid event.");
      if (!["lab", "egress"].includes(requestedNet)) throw badRequest("Invalid network profile.");

      if (req.user.network_killed && event !== "poweroff") {
        throw httpError(403, "Network access for this account has been suspended by an administrator.", "NETWORK_KILLED");
      }

      const finalNet = requestedNet === "egress" && canUseEgress(req.user) ? "egress" : "lab";
      const activeOs = event === "poweroff" ? null : os;

      db.prepare(`
        UPDATE users
        SET active_os = ?, last_mode = ?, updated_at = datetime('now')
        WHERE uid = ?
      `).run(activeOs, mode, req.user.uid);

      db.prepare(`
        INSERT INTO vm_sessions (uid, os, mode, network_profile, event)
        VALUES (?, ?, ?, ?, ?)
      `).run(req.user.uid, os, mode, finalNet, event);

      const updated = serializeUser(db.prepare("SELECT * FROM users WHERE uid = ?").get(req.user.uid));
      res.json({ profile: updated, network_profile: finalNet });
    } catch (err) {
      next(err);
    }
  });

  // Shared persistent filesystem (strictly scoped to req.user.uid)
  router.get("/files", (req, res) => {
    const rows = db.prepare(`
      SELECT path, node_type, content, updated_at
      FROM shared_fs
      WHERE uid = ?
      ORDER BY path ASC
    `).all(req.user.uid);
    res.json({ files: rows });
  });

  router.put("/files/node", (req, res, next) => {
    try {
      const targetPath = safeSharedPath(req.body?.path);
      const nodeType = req.body?.node_type;
      if (!["dir", "file"].includes(nodeType)) throw badRequest("node_type must be dir or file.");

      const content = nodeType === "file" ? assertValidContent(req.body?.content ?? "") : "";
      const par = parentPath(targetPath);
      if (par) {
        const parentRow = db.prepare("SELECT node_type FROM shared_fs WHERE uid = ? AND path = ?").get(req.user.uid, par);
        if (!parentRow || parentRow.node_type !== "dir") {
          throw badRequest(`Parent directory does not exist: ${par}`);
        }
      }

      db.prepare(`
        INSERT INTO shared_fs (uid, path, node_type, content, updated_at)
        VALUES (?, ?, ?, ?, datetime('now'))
        ON CONFLICT(uid, path) DO UPDATE SET
          node_type = excluded.node_type,
          content = excluded.content,
          updated_at = datetime('now')
      `).run(req.user.uid, targetPath, nodeType, content);

      const saved = db.prepare(`
        SELECT path, node_type, content, updated_at
        FROM shared_fs
        WHERE uid = ? AND path = ?
      `).get(req.user.uid, targetPath);

      res.json({ node: saved });
    } catch (err) {
      next(err);
    }
  });

  router.delete("/files/node", (req, res, next) => {
    try {
      const targetPath = safeSharedPath(req.query?.path || req.body?.path);
      if (targetPath === SHARED_HOME) throw badRequest("Cannot delete ~/shared root directory.");

      db.prepare(`
        DELETE FROM shared_fs
        WHERE uid = ? AND (path = ? OR path LIKE ?)
      `).run(req.user.uid, targetPath, `${targetPath}/%`);

      res.json({ ok: true, deleted: targetPath });
    } catch (err) {
      next(err);
    }
  });

  // Real server-side UDP DNS lookup (works even when user ISP blocks DoH)
  router.get("/tools/nslookup", async (req, res, next) => {
    try {
      const name = String(req.query?.name || "").trim();
      const type = String(req.query?.type || "A").toUpperCase();
      if (!name || name.length > 253 || !/^[a-zA-Z0-9.-]+$/.test(name)) {
        throw badRequest("Invalid domain name.");
      }
      if (!["A", "AAAA", "MX", "TXT", "NS", "CNAME"].includes(type)) {
        throw badRequest("Unsupported record type.");
      }
      const records = await dns.resolve(name, type);
      res.json({ name, type, records });
    } catch (err) {
      if (err.code === "ENOTFOUND" || err.code === "ENODATA") {
        return res.json({ name: String(req.query?.name || ""), type: String(req.query?.type || "A").toUpperCase(), records: [] });
      }
      next(err);
    }
  });

  // -------- Admin Endpoints (Strictly role='admin') --------
  router.get("/admin/overview", requireAdmin, (_req, res) => {
    const users = db.prepare("SELECT * FROM users ORDER BY created_at DESC").all().map(serializeUser);
    const auditLogs = db.prepare("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 40").all();
    const sessions = db.prepare("SELECT * FROM vm_sessions ORDER BY id DESC LIMIT 30").all();
    res.json({
      users,
      audit_logs: auditLogs,
      sessions,
      waitlist_enabled: getSetting(db, "waitlist_enabled") === "true",
    });
  });

  router.patch("/admin/users/:uid", requireAdmin, (req, res, next) => {
    try {
      const targetUid = req.params.uid;
      const existing = db.prepare("SELECT * FROM users WHERE uid = ?").get(targetUid);
      if (!existing) throw httpError(404, "User not found.");

      const nextTier = req.body?.tier ?? existing.tier;
      const nextKyc = req.body?.kyc_status ?? existing.kyc_status;
      const nextKilled =
        typeof req.body?.network_killed === "boolean"
          ? req.body.network_killed ? 1 : 0
          : existing.network_killed;

      if (!["free", "paid"].includes(nextTier)) throw badRequest("Invalid tier.");
      if (!["none", "pending", "verified", "rejected"].includes(nextKyc)) throw badRequest("Invalid kyc_status.");

      db.prepare(`
        UPDATE users
        SET tier = ?, kyc_status = ?, network_killed = ?, updated_at = datetime('now')
        WHERE uid = ?
      `).run(nextTier, nextKyc, nextKilled, targetUid);

      writeAudit(db, {
        adminUid: req.user.uid,
        adminEmail: req.user.email,
        action: nextKilled !== existing.network_killed ? (nextKilled ? "KILL_SWITCH" : "RESTORE_NET") : "USER_UPDATE",
        target: existing.email,
        detail: `tier=${nextTier}, kyc=${nextKyc}, killed=${Boolean(nextKilled)}`,
      });

      const updated = serializeUser(db.prepare("SELECT * FROM users WHERE uid = ?").get(targetUid));
      res.json({ user: updated });
    } catch (err) {
      next(err);
    }
  });

  router.post("/admin/settings/waitlist", requireAdmin, (req, res) => {
    const enabled = Boolean(req.body?.enabled);
    setSetting(db, "waitlist_enabled", enabled ? "true" : "false");
    writeAudit(db, {
      adminUid: req.user.uid,
      adminEmail: req.user.email,
      action: "WAITLIST_TOGGLE",
      target: "free-tier",
      detail: `waitlist_enabled=${enabled}`,
    });
    res.json({ waitlist_enabled: enabled });
  });

  return router;
}

module.exports = { buildRoutes };
