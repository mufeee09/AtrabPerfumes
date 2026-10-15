let cached = null;

/**
 * Reads FIREBASE_SERVICE_ACCOUNT (raw JSON, or base64 of it) and initialises once.
 * firebase-admin is imported lazily so a load problem becomes a clear JSON error,
 * not a Vercel "FUNCTION_INVOCATION_FAILED" page.
 */
export async function getAdmin() {
  if (cached) return cached;

  const raw = String(process.env.FIREBASE_SERVICE_ACCOUNT || "").trim();
  if (!raw) throw Object.assign(new Error("FIREBASE_SERVICE_ACCOUNT is not set in Vercel."), { code: "not-configured" });

  let sa;
  try {
    const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    sa = JSON.parse(json);
  } catch {
    throw Object.assign(new Error("FIREBASE_SERVICE_ACCOUNT is not valid JSON — paste the whole key file again."), { code: "not-configured" });
  }
  if (!sa.private_key || !sa.client_email) {
    throw Object.assign(new Error("FIREBASE_SERVICE_ACCOUNT is missing private_key / client_email."), { code: "not-configured" });
  }
  sa.private_key = String(sa.private_key).replace(/\\n/g, "\n");

  const [{ initializeApp, getApps, cert }, { getAuth }, { getFirestore, FieldValue }] = await Promise.all([
    import("firebase-admin/app"),
    import("firebase-admin/auth"),
    import("firebase-admin/firestore"),
  ]);

  const app = getApps()[0] || initializeApp({ credential: cert(sa), projectId: sa.project_id });
  cached = { auth: getAuth(app), db: getFirestore(app), FieldValue };
  return cached;
}
