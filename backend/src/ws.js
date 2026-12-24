"use strict";

const { WebSocketServer } = require("ws");
const { verifyFirebaseBearer } = require("./auth");
const { ensureUserAndSeed } = require("./db");
const { parseEmailList } = require("./security");

/**
 * Authenticated WebSocket terminal gateway (/ws/terminal).
 * Validates Firebase ID token + mandatory email_verified=true + network_killed=false.
 * Ready to bridge into a real Proxmox/KVM SSH PTY when hypervisor nodes are attached.
 */
function attachTerminalGateway(server, db) {
  const wss = new WebSocketServer({ server, path: "/ws/terminal" });
  const adminEmails = parseEmailList(process.env.ADMIN_EMAILS);

  wss.on("connection", async (ws, req) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const token = url.searchParams.get("token") || "";
      const osChoice = url.searchParams.get("os") === "parrot" ? "parrot" : "kali";

      const decoded = await verifyFirebaseBearer(token);
      if (!decoded.email || decoded.email_verified !== true) {
        ws.close(4003, "Email verification required");
        return;
      }

      const user = ensureUserAndSeed(db, {
        uid: decoded.uid,
        email: decoded.email.toLowerCase(),
        emailVerified: true,
        isAdminEmail: adminEmails.has(decoded.email.toLowerCase()),
      });

      if (user.network_killed) {
        ws.close(4004, "Network suspended by admin");
        return;
      }

      ws.send(
        `[gateway] Authenticated ${user.email} (${user.role}/${user.tier}) for ${osChoice}.\r\n` +
        `[gateway] Ready for Proxmox/KVM SSH PTY bridge (configure PROXMOX_API_URL to attach live VMs).\r\n`
      );

      ws.on("message", (msg) => {
        const line = String(msg).trim();
        if (!line) return;
        ws.send(`[gateway] No KVM hypervisor node attached yet. Received: ${line.slice(0, 120)}\r\n`);
      });
    } catch {
      ws.close(4001, "Unauthorized");
    }
  });

  return wss;
}

module.exports = { attachTerminalGateway };
