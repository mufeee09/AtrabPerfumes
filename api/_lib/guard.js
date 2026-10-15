/**
 * Shared helpers for admin API routes: CORS (same site + ALLOWED_ORIGINS),
 * JSON errors, and "who is calling?" checks against the admins registry.
 */
export const ADMIN_ROLES = ["SuperAdmin", "Admin"];

const allowedOrigins = () =>
  String(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

function sameSite(origin, req) {
  try {
    const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Sets CORS headers when the origin is allowed; returns whether it is */
export function applyCors(req, res) {
  const origin = String(req.headers.origin || "").replace(/\/+$/, "");
  const ok = Boolean(origin) && (sameSite(origin, req) || allowedOrigins().includes(origin));
  if (ok) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
  }
  return ok;
}

export const fail = (res, status, code, error) => res.status(status).json({ code, error });

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function readBody(req) {
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body || {};
}

/**
 * Verifies the Firebase ID token and that the caller is an ACTIVE administrator.
 * Throws ApiError on failure. Returns { uid, email, role }.
 */
export async function requireAdmin(req, { auth, db }, { superOnly = false } = {}) {
  const token = String(req.headers.authorization || "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) throw new ApiError(401, "unauthenticated", "Sign in first.");
  let decoded;
  try {
    decoded = await auth.verifyIdToken(token, true);
  } catch {
    throw new ApiError(401, "unauthenticated", "Your session has expired. Sign out and sign in again.");
  }
  const snap = await db.doc(`admins/${decoded.uid}`).get();
  const rec = snap.data();
  if (!snap.exists || rec.active !== true || !ADMIN_ROLES.includes(rec.role)) {
    throw new ApiError(403, "permission-denied", "Only an active administrator can do this.");
  }
  if (superOnly && rec.role !== "SuperAdmin") {
    throw new ApiError(403, "permission-denied", "Only a SuperAdmin can do this.");
  }
  return { uid: decoded.uid, email: rec.email || decoded.email || "", role: rec.role };
}
