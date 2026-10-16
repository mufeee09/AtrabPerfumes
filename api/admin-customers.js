/**
 * POST /api/admin-customers
 * ------------------------------------------------------------------
 * Privileged customer management for the admin panel (Firebase Admin SDK).
 * Every request: Firebase ID token of an ACTIVE admin (Admin or SuperAdmin).
 *
 * Body: { action, ...params }
 *   auth-info   { uids: string[] }            → login details (verified, disabled, last sign-in)
 *   update      { uid, name, phone }          → edit profile (name 2–80, phone empty or 10 digits)
 *   deactivate  { uid }                       → status inactive + Firebase login disabled + sessions revoked
 *   reactivate  { uid }                       → login enabled + status active
 *   delete      { uid, confirmEmail }         → SuperAdmin only. Customers with orders are ANONYMISED
 *                                               (orders kept, personal data removed); others are deleted.
 * Every change is written to customer_audit (readable by admins, never writable from browsers).
 */
import { getAdmin } from "./_lib/firebaseAdmin.js";
import { applyCors, fail, readBody, requireAdmin, ApiError } from "./_lib/guard.js";

const UID_RE = /^[A-Za-z0-9]{10,128}$/;
const NAME_RE = /^[\p{L}][\p{L} .'-]{1,79}$/u;
const PHONE_RE = /^[6-9][0-9]{9}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export default async function handler(req, res) {
  try {
    const originOk = applyCors(req, res);
    if (req.method === "OPTIONS") return res.status(originOk ? 204 : 403).end();
    if (!originOk) return fail(res, 403, "origin-not-allowed", "This website is not allowed to call this service.");
    if (req.method !== "POST") return fail(res, 405, "method-not-allowed", "Use POST.");

    let admin;
    try {
      admin = await getAdmin();
    } catch (err) {
      console.error("Firebase Admin init failed:", err);
      return fail(res, 500, err?.code === "not-configured" ? "not-configured" : "init-failed", err?.message || String(err));
    }

    const body = readBody(req);
    const action = String(body.action || "");
    const handlers = { "auth-info": authInfo, update, deactivate, reactivate, delete: remove, "change-email": changeEmail };
    if (!handlers[action]) return fail(res, 400, "invalid-argument", "Unknown action.");

    const caller = await requireAdmin(req, admin, { superOnly: action === "delete" || action === "change-email" });
    const result = await handlers[action](admin, caller, body);
    return res.status(200).json({ ok: true, ...result });
  } catch (err) {
    if (err instanceof ApiError) return fail(res, err.status, err.code, err.message);
    console.error("admin-customers crashed:", err);
    if (!res.headersSent) return fail(res, 500, "internal", `Unexpected server error: ${err?.message || err}`);
  }
}

/* ------------------------------------------------------------------ */

function requireUid(uid) {
  if (typeof uid !== "string" || !UID_RE.test(uid)) throw new ApiError(400, "invalid-argument", "Invalid customer.");
  return uid;
}

async function loadCustomer(db, uid) {
  const ref = db.doc(`customers/${uid}`);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, "not-found", "This customer no longer exists.");
  return { ref, data: snap.data() };
}

async function audit({ db, FieldValue }, caller, customerUid, action, meta = {}) {
  try {
    await db.collection("customer_audit").add({
      customerUid,
      action,
      adminUid: caller.uid,
      adminEmail: caller.email,
      at: FieldValue.serverTimestamp(),
      meta,
    });
  } catch (e) {
    console.warn("audit write failed:", e.message);
  }
}

const ignoreNotFound = (e) => {
  if (e?.code !== "auth/user-not-found") throw e;
};

/* ---------------- actions ---------------- */

async function authInfo({ auth }, _caller, { uids }) {
  if (!Array.isArray(uids) || uids.length === 0) return { users: {} };
  const list = [...new Set(uids)].filter((u) => typeof u === "string" && UID_RE.test(u)).slice(0, 100);
  const out = await auth.getUsers(list.map((uid) => ({ uid })));
  const users = {};
  for (const u of out.users) {
    users[u.uid] = {
      emailVerified: u.emailVerified,
      disabled: u.disabled,
      lastSignInTime: u.metadata?.lastSignInTime || null,
      creationTime: u.metadata?.creationTime || null,
    };
  }
  for (const nf of out.notFound) if (nf.uid) users[nf.uid] = { missing: true };
  return { users };
}

async function update({ db, auth, FieldValue }, caller, { uid, name, phone }) {
  requireUid(uid);
  const cleanName = String(name || "").trim().replace(/\s+/g, " ");
  const cleanPhone = String(phone || "").trim();
  if (!NAME_RE.test(cleanName)) throw new ApiError(400, "invalid-argument", "Enter a valid name (2–80 letters).");
  if (cleanPhone && !PHONE_RE.test(cleanPhone)) throw new ApiError(400, "invalid-argument", "Mobile number must be 10 digits starting with 6–9.");

  const { ref, data } = await loadCustomer(db, uid);
  if (data.status === "deleted") throw new ApiError(400, "failed-precondition", "This customer was deleted.");
  const changed = [];
  if (cleanName !== data.name) changed.push("name");
  if (cleanPhone !== data.phone) changed.push("phone");
  if (!changed.length) return { changed };

  await ref.update({ name: cleanName, phone: cleanPhone, updatedAt: FieldValue.serverTimestamp() });
  if (changed.includes("name")) await auth.updateUser(uid, { displayName: cleanName }).catch(ignoreNotFound);
  await audit({ db, FieldValue }, caller, uid, "profile-update", { fields: changed });
  return { changed };
}

async function changeEmail({ db, auth, FieldValue }, caller, { uid, newEmail }) {
  requireUid(uid);
  const cleanEmail = String(newEmail || "").trim().toLowerCase();
  if (!cleanEmail || !EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254) {
    throw new ApiError(400, "invalid-argument", "Enter a valid email address.");
  }

  const { ref, data } = await loadCustomer(db, uid);
  if (data.status === "deleted") throw new ApiError(400, "failed-precondition", "This customer was deleted.");
  const oldEmail = String(data.email || "").trim().toLowerCase();
  if (cleanEmail === oldEmail) {
    throw new ApiError(400, "invalid-argument", "New email must be different from the current email.");
  }

  // 1. Update Firebase Authentication login
  try {
    await auth.updateUser(uid, {
      email: cleanEmail,
      emailVerified: false,
    });
  } catch (err) {
    if (err?.code === "auth/email-already-exists" || err?.code === "auth/email-already-in-use") {
      throw new ApiError(409, "email-already-in-use", "An account with this email already exists.");
    }
    if (err?.code === "auth/invalid-email") {
      throw new ApiError(400, "invalid-argument", "Enter a valid email address.");
    }
    throw err;
  }

  // 2. Revoke refresh tokens so any current sessions on the old email are ended
  await auth.revokeRefreshTokens(uid).catch(ignoreNotFound);

  // 3. Update Firestore customers/{uid} profile
  await ref.update({
    email: cleanEmail,
    emailVerified: false,
    updatedAt: FieldValue.serverTimestamp(),
  });

  // 4. Record audit log
  await audit({ db, FieldValue }, caller, uid, "change-email", {
    oldEmail,
    newEmail: cleanEmail,
  });

  return { email: cleanEmail };
}

async function deactivate({ db, auth, FieldValue }, caller, { uid }) {
  requireUid(uid);
  const { ref, data } = await loadCustomer(db, uid);
  if (data.status === "deleted") throw new ApiError(400, "failed-precondition", "This customer was deleted.");
  if (data.status !== "inactive") {
    // 1. Firestore first — the website signs the customer out the moment this changes
    await ref.update({
      status: "inactive",
      deactivatedAt: FieldValue.serverTimestamp(),
      deactivatedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });
  }
  // 2. Block the Firebase login itself and end every existing session
  await auth.updateUser(uid, { disabled: true }).catch(ignoreNotFound);
  await auth.revokeRefreshTokens(uid).catch(ignoreNotFound);
  await audit({ db, FieldValue }, caller, uid, "deactivate");
  return { status: "inactive" };
}

async function reactivate({ db, auth, FieldValue }, caller, { uid }) {
  requireUid(uid);
  const { ref, data } = await loadCustomer(db, uid);
  if (data.status === "deleted") throw new ApiError(400, "failed-precondition", "This customer was deleted and can't be reactivated.");
  // 1. Re-enable the login (still blocked by Firestore status until step 2)
  try {
    await auth.updateUser(uid, { disabled: false });
  } catch (e) {
    if (e?.code === "auth/user-not-found") throw new ApiError(404, "not-found", "This customer's login no longer exists.");
    throw e;
  }
  // 2. Allow access again
  await ref.update({
    status: "active",
    reactivatedAt: FieldValue.serverTimestamp(),
    reactivatedBy: caller.uid,
    deactivatedAt: FieldValue.delete(),
    deactivatedBy: FieldValue.delete(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  await audit({ db, FieldValue }, caller, uid, "reactivate");
  return { status: "active" };
}

async function remove({ db, auth, FieldValue }, caller, { uid, confirmEmail }) {
  requireUid(uid);
  const { ref, data } = await loadCustomer(db, uid);
  if (data.status === "deleted") return { result: "already-deleted" };
  if (!data.email || String(confirmEmail || "").trim().toLowerCase() !== String(data.email).toLowerCase()) {
    throw new ApiError(400, "invalid-argument", "Type the customer's email exactly to confirm.");
  }

  const orders = await db.collection("orders").where("customerUid", "==", uid).limit(1).get();
  const hasOrders = !orders.empty;

  // 1. Lock the login first so nothing can recreate the profile mid-way
  await auth.updateUser(uid, { disabled: true }).catch(ignoreNotFound);
  await auth.revokeRefreshTokens(uid).catch(ignoreNotFound);

  // 2. Customer data: keep an anonymous shell when orders exist (orders stay intact)
  if (hasOrders) {
    await ref.set(
      {
        uid,
        name: "Deleted customer",
        email: "",
        phone: "",
        role: "customer",
        status: "deleted",
        emailVerified: false,
        anonymized: true,
        deletedAt: FieldValue.serverTimestamp(),
        deletedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
        termsAcceptedAt: FieldValue.delete(),
        deactivatedAt: FieldValue.delete(),
        deactivatedBy: FieldValue.delete(),
      },
      { merge: true }
    );
  } else {
    await ref.delete();
  }

  // 3. Remove the Firebase login (frees the email to register again as a new account)
  await auth.deleteUser(uid).catch(ignoreNotFound);
  await audit({ db, FieldValue }, caller, uid, hasOrders ? "anonymize" : "delete", { ordersKept: hasOrders });
  return { result: hasOrders ? "anonymized" : "deleted" };
}
