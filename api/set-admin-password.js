/**
 * POST /api/set-admin-password
 * ------------------------------------------------------------------
 * Lets an ACTIVE SuperAdmin set a new password for another administrator.
 * Runs as a Vercel serverless function inside the same project as the website,
 * using the Firebase Admin SDK, so Firebase can stay on the free Spark plan.
 *
 * Request:  Authorization: Bearer <Firebase ID token of the SuperAdmin>
 *           Body (JSON): { uid, password, signOutEverywhere }
 * Response: { ok: true }  or  { error: "message", code: "..." }
 *
 * Vercel environment variables (Project → Settings → Environment Variables):
 *   FIREBASE_SERVICE_ACCOUNT  the whole service-account JSON (paste as-is)          — required
 *   ALLOWED_ORIGINS           extra sites allowed to call this (comma-separated)  — optional
 *                             The website's own domain is always allowed, e.g. add
 *                             http://localhost:5173 only if you test from local dev.
 */
import { getAdmin } from "./_lib/firebaseAdmin.js";

const MIN_LEN = 8;
const MAX_LEN = 128;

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

function applyCors(req, res) {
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

const fail = (res, status, code, error) => res.status(status).json({ code, error });

export default async function handler(req, res) {
  try {
    return await handle(req, res);
  } catch (err) {
    console.error("set-admin-password crashed:", err);
    if (!res.headersSent) return fail(res, 500, "internal", `Unexpected server error: ${err?.message || err}`);
  }
}

async function handle(req, res) {
  const originOk = applyCors(req, res);
  if (req.method === "OPTIONS") return res.status(originOk ? 204 : 403).end();
  if (!originOk) return fail(res, 403, "origin-not-allowed", "This website is not allowed to call the password service. Add its URL to ALLOWED_ORIGINS in Vercel.");
  if (req.method !== "POST") return fail(res, 405, "method-not-allowed", "Use POST.");

  let admin;
  try {
    admin = await getAdmin();
  } catch (err) {
    console.error("Firebase Admin init failed:", err);
    return fail(
      res,
      500,
      err?.code === "not-configured" ? "not-configured" : "init-failed",
      err?.code === "not-configured" ? err.message : `Password service could not start: ${err?.message || err}`
    );
  }
  const { auth, db, FieldValue } = admin;

  // 1. Who is calling?
  const token = String(req.headers.authorization || "").match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return fail(res, 401, "unauthenticated", "Sign in first.");
  let callerUid;
  try {
    callerUid = (await auth.verifyIdToken(token, true)).uid;
  } catch {
    return fail(res, 401, "unauthenticated", "Your session has expired. Sign out and sign in again.");
  }

  // 2. Validate input
  const body = typeof req.body === "string" ? safeJson(req.body) : req.body || {};
  const { uid, password, signOutEverywhere = true } = body;
  if (typeof uid !== "string" || !/^[A-Za-z0-9]{10,128}$/.test(uid)) return fail(res, 400, "invalid-argument", "Invalid administrator.");
  if (typeof password !== "string" || password.length < MIN_LEN || password.length > MAX_LEN)
    return fail(res, 400, "invalid-argument", `Password must be ${MIN_LEN}–${MAX_LEN} characters.`);
  if (uid === callerUid) return fail(res, 400, "failed-precondition", "Use “My password” to change your own password.");

  // 3. Caller must be an active SuperAdmin; target must be in the admins list
  const [callerSnap, targetSnap] = await Promise.all([db.doc(`admins/${callerUid}`).get(), db.doc(`admins/${uid}`).get()]);
  const caller = callerSnap.data();
  if (!callerSnap.exists || caller.active !== true || caller.role !== "SuperAdmin")
    return fail(res, 403, "permission-denied", "Only an active SuperAdmin can change passwords.");
  if (!targetSnap.exists) return fail(res, 404, "not-found", "That account is not in the administrators list.");

  // 4. Update the password
  try {
    await auth.updateUser(uid, { password });
    if (signOutEverywhere) await auth.revokeRefreshTokens(uid);
  } catch (err) {
    if (err?.code === "auth/user-not-found")
      return fail(res, 404, "not-found", "This administrator has no Firebase login (it may have been deleted in Authentication).");
    if (err?.code === "auth/invalid-password") return fail(res, 400, "invalid-argument", "Firebase rejected this password. Try a longer one.");
    console.error("updateUser failed:", err);
    return fail(res, 500, "internal", "Could not update the password. Try again.");
  }

  // 5. Private audit trail (clients can't read it: firestore.rules catch-all denies)
  await db
    .collection("admin_audit")
    .add({
      action: "set-password",
      targetUid: uid,
      targetEmail: targetSnap.get("email") || "",
      byUid: callerUid,
      byEmail: caller.email || "",
      signedOutEverywhere: Boolean(signOutEverywhere),
      at: FieldValue.serverTimestamp(),
    })
    .catch((e) => console.warn("audit log failed:", e.message));

  return res.status(200).json({ ok: true });
}

function safeJson(s) {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}
