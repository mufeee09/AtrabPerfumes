import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

let cached = null;

/** Reads FIREBASE_SERVICE_ACCOUNT (raw JSON, or base64 of it) and initialises once */
export function getAdmin() {
  if (cached) return cached;
  const raw = String(process.env.FIREBASE_SERVICE_ACCOUNT || "").trim();
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
  const sa = JSON.parse(json);
  if (sa.private_key) sa.private_key = sa.private_key.replace(/\\n/g, "\n");

  const app = getApps()[0] || initializeApp({ credential: cert(sa), projectId: sa.project_id });
  cached = { auth: getAuth(app), db: getFirestore(app), FieldValue };
  return cached;
}
