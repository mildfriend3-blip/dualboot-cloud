"use strict";

require("dotenv").config();
const http = require("node:http");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const { openDatabase } = require("./db");
const { initFirebaseAdmin, createAuthMiddleware } = require("./auth");
const { buildRoutes } = require("./routes");
const { attachTerminalGateway } = require("./ws");

const PORT = Number(process.env.PORT || 3001);
const DB_PATH = process.env.DB_PATH || "./data/dualboot.db";
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || "https://mildfriend3-blip.github.io,http://localhost:8080")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

initFirebaseAdmin();
const db = openDatabase(DB_PATH);
const auth = createAuthMiddleware(db);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
      return cb(new Error("Origin not allowed by CORS policy"));
    },
    credentials: false,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  })
);
app.use(express.json({ limit: "512kb" }));

app.use(
  "/api/",
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please slow down.", code: "RATE_LIMITED" },
  })
);

app.use("/api/v1", buildRoutes(db, auth));

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: "Not found", code: "NOT_FOUND" });
});

// Central error handler (never leak stack traces in production)
app.use((err, _req, res, _next) => {
  const status = err.status || (err.message === "Origin not allowed by CORS policy" ? 403 : 500);
  if (status >= 500) console.error("[server error]", err.message);
  res.status(status).json({
    error: status >= 500 ? "Internal server error" : err.message,
    code: err.code || "ERROR",
  });
});

const server = http.createServer(app);
attachTerminalGateway(server, db);

server.listen(PORT, () => {
  console.log(`DualBoot Cloud backend listening on :${PORT}`);
  console.log(`Allowed CORS origins: ${ALLOWED_ORIGINS.join(", ")}`);
  console.log(`SQLite DB: ${DB_PATH}`);
});

function shutdown() {
  server.close(() => {
    try { db.close(); } catch {}
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
