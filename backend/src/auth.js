"use strict";

const admin = require("firebase-admin");
const { ensureUserAndSeed, getSetting } = require("./db");
const { parseEmailList, httpError } = require("./security");

let initialized = false;

function initFirebaseAdmin() {
  if (initialized) return;

  const projectId = process.env.FIREBASE_PROJECT_ID || undefined;
  const saB64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;

  if (saB64) {
    const decoded = JSON.parse(Buffer.from(saB64, "base64").toString("utf8"));
    admin.initializeApp({
      credential: admin.credential.cert(decoded),
      projectId: decoded.project_id || projectId,
    });
  } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId,
    });
  } else if (projectId) {
    // Works with GCE/Cloud Run metadata or local token verification against public certs
    admin.initializeApp({ projectId });
  } else {
    console.warn(
      "[auth] WARNING: FIREBASE_PROJECT_ID / service account not set. Token verification will reject all requests until configured."
    );
    initialized = true;
    return;
  }

  initialized = true;
}

async function verifyFirebaseBearer(token) {
  initFirebaseAdmin();
  if (!admin.apps.length) {
    throw httpError(503, "Firebase Admin SDK is not configured on this server.", "AUTH_NOT_CONFIGURED");
  }
  if (!token) {
    throw httpError(401, "Missing Authorization Bearer token.", "UNAUTHENTICATED");
  }
  try {
    // checkRevoked = true rejects disabled or revoked Firebase users immediately
    return await admin.auth().verifyIdToken(token, Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 || process.env.GOOGLE_APPLICATION_CREDENTIALS));
  } catch (err) {
    throw httpError(401, "Invalid or expired Firebase ID token.", "INVALID_TOKEN");
  }
}

function createAuthMiddleware(db) {
  const adminEmails = parseEmailList(process.env.ADMIN_EMAILS);

  async function requireAuth(req, res, next) {
    try {
      const authHeader = req.headers.authorization || "";
      const match = authHeader.match(/^Bearer\s+(.+)$/i);
      const token = match ? match[1].trim() : "";

      const decoded = await verifyFirebaseBearer(token);

      // MANDATORY EMAIL VERIFICATION GATE (server-side, cannot be bypassed by client)
      if (!decoded.email || decoded.email_verified !== true) {
        return res.status(403).json({
          error: "Email address must be verified via Firebase before accessing DualBoot Cloud.",
          code: "EMAIL_NOT_VERIFIED",
        });
      }

      const emailLower = decoded.email.toLowerCase();
      const isAdminEmail = adminEmails.has(emailLower);

      const exists = db.prepare("SELECT uid FROM users WHERE uid = ?").get(decoded.uid);
      if (!exists && !isAdminEmail && getSetting(db, "waitlist_enabled") === "true") {
        return res.status(403).json({
          error: "New free-tier signups are currently waitlisted by the administrator.",
          code: "WAITLIST_ACTIVE",
        });
      }

      req.firebaseUser = decoded;
      req.user = ensureUserAndSeed(db, {
        uid: decoded.uid,
        email: emailLower,
        emailVerified: true,
        isAdminEmail,
      });
      next();
    } catch (err) {
      next(err);
    }
  }

  function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        error: "Administrator role required.",
        code: "FORBIDDEN",
      });
    }
    next();
  }

  return { requireAuth, requireAdmin };
}

module.exports = {
  initFirebaseAdmin,
  verifyFirebaseBearer,
  createAuthMiddleware,
};
