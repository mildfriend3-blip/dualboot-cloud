"use strict";

const SHARED_HOME = "/home/labuser/shared";
const MAX_FILE_BYTES = 256 * 1024; // 256 KB per text file in control-plane DB
const MAX_PATH_LEN = 240;
const MAX_DEPTH = 10;

/**
 * Strictly normalize and confine any virtual filesystem path under /home/labuser/shared.
 * Rejects null bytes, backslashes, traversal segments, and overly deep/long paths.
 */
function safeSharedPath(input) {
  if (typeof input !== "string") throw badRequest("Path must be a string.");
  const raw = input.trim();
  if (!raw || raw.includes("\0") || raw.includes("\\")) {
    throw badRequest("Invalid characters in path.");
  }
  if (raw.length > MAX_PATH_LEN) {
    throw badRequest("Path exceeds maximum allowed length.");
  }

  let candidate = raw;
  if (candidate === "~" || candidate === "~/shared") candidate = SHARED_HOME;
  else if (candidate.startsWith("~/shared/")) candidate = SHARED_HOME + candidate.slice(8);
  else if (candidate.startsWith("~/")) candidate = `${SHARED_HOME}/${candidate.slice(2)}`;

  if (!candidate.startsWith("/")) {
    candidate = `${SHARED_HOME}/${candidate}`;
  }

  const rawParts = candidate.split("/");
  if (rawParts.some((seg) => seg === "..")) {
    throw badRequest("Path traversal is not permitted.");
  }

  const clean = [];
  for (const seg of rawParts) {
    if (!seg || seg === ".") continue;
    clean.push(seg);
  }
  const normalized = "/" + clean.join("/");
  if (normalized !== SHARED_HOME && !normalized.startsWith(`${SHARED_HOME}/`)) {
    throw badRequest("Path must stay inside /home/labuser/shared.");
  }
  const relDepth = normalized === SHARED_HOME ? 0 : normalized.slice(SHARED_HOME.length + 1).split("/").length;
  if (relDepth > MAX_DEPTH) {
    throw badRequest("Directory nesting exceeds maximum depth.");
  }
  return normalized;
}

function parentPath(p) {
  if (p === SHARED_HOME) return null;
  const idx = p.lastIndexOf("/");
  return idx > 0 ? p.slice(0, idx) : SHARED_HOME;
}

function assertValidContent(content) {
  if (typeof content !== "string") throw badRequest("File content must be a string.");
  if (Buffer.byteLength(content, "utf8") > MAX_FILE_BYTES) {
    throw badRequest(`File exceeds ${MAX_FILE_BYTES / 1024} KB limit.`);
  }
  return content;
}

function parseEmailList(raw) {
  return new Set(
    String(raw || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

function badRequest(message, code = "BAD_REQUEST") {
  const err = new Error(message);
  err.status = 400;
  err.code = code;
  return err;
}

function httpError(status, message, code = "ERROR") {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

module.exports = {
  SHARED_HOME,
  MAX_FILE_BYTES,
  safeSharedPath,
  parentPath,
  assertValidContent,
  parseEmailList,
  badRequest,
  httpError,
};
