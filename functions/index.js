/**
 * Atrab Aromatics — admin Cloud Functions
 * ------------------------------------------------------------------
 * setAdminPassword: lets an ACTIVE SuperAdmin set a new password for
 * another administrator. Browsers cannot change someone else's
 * password, so this runs on Google's servers with the Admin SDK.
 *
 * Deploy:  firebase deploy --only functions
 */
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

initializeApp();

const REGION = "asia-south1"; // Mumbai — must match ADMIN_FUNCTIONS_REGION in src/admin/adminAccess.js
const MIN_LEN = 8;
const MAX_LEN = 128;

export const setAdminPassword = onCall({ region: REGION, maxInstances: 5 }, async (request) => {
  const callerUid = request.auth?.uid;
  if (!callerUid) throw new HttpsError("unauthenticated", "Sign in first.");

  const { uid, password, signOutEverywhere = true } = request.data || {};
  if (typeof uid !== "string" || !/^[A-Za-z0-9]{10,128}$/.test(uid)) {
    throw new HttpsError("invalid-argument", "Invalid administrator.");
  }
  if (typeof password !== "string" || password.length < MIN_LEN || password.length > MAX_LEN) {
    throw new HttpsError("invalid-argument", `Password must be ${MIN_LEN}–${MAX_LEN} characters.`);
  }
  if (uid === callerUid) {
    throw new HttpsError("failed-precondition", "Use “Change my password” for your own account.");
  }

  const db = getFirestore();
  const [callerSnap, targetSnap] = await Promise.all([
    db.doc(`admins/${callerUid}`).get(),
    db.doc(`admins/${uid}`).get(),
  ]);

  const caller = callerSnap.data();
  if (!callerSnap.exists || caller.active !== true || caller.role !== "SuperAdmin") {
    throw new HttpsError("permission-denied", "Only an active SuperAdmin can change passwords.");
  }
  if (!targetSnap.exists) {
    throw new HttpsError("not-found", "That account is not in the administrators list.");
  }

  const auth = getAuth();
  try {
    await auth.updateUser(uid, { password });
    if (signOutEverywhere) await auth.revokeRefreshTokens(uid);
  } catch (err) {
    if (err?.code === "auth/user-not-found") {
      throw new HttpsError("not-found", "This administrator has no Firebase login (it may have been deleted in Authentication).");
    }
    if (err?.code === "auth/invalid-password") {
      throw new HttpsError("invalid-argument", "Firebase rejected this password. Try a longer one.");
    }
    console.error("setAdminPassword failed", err);
    throw new HttpsError("internal", "Could not update the password. Try again.");
  }

  // Private audit trail (no client can read it — the rules' catch-all denies access)
  await db.collection("admin_audit").add({
    action: "set-password",
    targetUid: uid,
    targetEmail: targetSnap.get("email") || "",
    byUid: callerUid,
    byEmail: caller.email || "",
    signedOutEverywhere: Boolean(signOutEverywhere),
    at: FieldValue.serverTimestamp(),
  });

  return { ok: true };
});
