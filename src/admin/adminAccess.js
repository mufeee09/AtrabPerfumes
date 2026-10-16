/**
 * Admin access & roles
 * ------------------------------------------------------------------
 * Firestore: admins/{uid} = {
 *   email: string, role: "SuperAdmin" | "Admin", active: boolean,
 *   displayName?: string, createdAt?: ISO string, createdBy?: string, updatedAt?: ISO string
 * }
 * Only users with an ACTIVE admins/{uid} document can use the admin panel
 * (enforced by firestore.rules, mirrored here for a clear UI message).
 *
 * Firestore: admin_settings/branding = { panelLogo: string, updatedAt, updatedBy }
 */
import { initializeApp, deleteApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc } from "firebase/firestore";
import { auth, db, firebaseConfig } from "../firebase/config";
import { CLOUDINARY_DEFAULT_LOGO } from "../utils/cloudinary";

export const ROLES = { SUPER: "SuperAdmin", ADMIN: "Admin" };
export const ROLE_OPTIONS = [ROLES.SUPER, ROLES.ADMIN];

/** Returns the active admin dashboard panel logo from local cache or default */
export function getStoredPanelLogo() {
  try {
    const saved = localStorage.getItem("atrab_panel_logo");
    if (saved && saved !== "/logos/logo.png") return saved;
  } catch {}
  return CLOUDINARY_DEFAULT_LOGO;
}

export const DEFAULT_PANEL_LOGO = getStoredPanelLogo();

const nowIso = () => new Date().toISOString();

/**
 * Reads the signed-in user's admin record.
 * Returns { ok: true, record } or { ok: false, reason: "missing" | "inactive" | "invalid-role" | "error" }
 */
export async function getAdminAccess(uid) {
  if (!uid) return { ok: false, reason: "missing" };
  try {
    const snap = await getDoc(doc(db, "admins", uid));
    if (!snap.exists()) return { ok: false, reason: "missing" };
    const data = snap.data();
    if (!ROLE_OPTIONS.includes(data.role)) return { ok: false, reason: "invalid-role", record: { uid, ...data } };
    if (data.active === false) return { ok: false, reason: "inactive", record: { uid, ...data } };
    return { ok: true, record: { uid, ...data } };
  } catch (err) {
    console.error("Admin access check failed:", err);
    return { ok: false, reason: err?.code === "permission-denied" ? "missing" : "error" };
  }
}

export const accessDeniedMessage = (reason) =>
  ({
    missing: "This account is not registered as an administrator. Ask a SuperAdmin to grant access.",
    inactive: "This administrator account has been disabled. Contact a SuperAdmin.",
    "invalid-role": 'This account has an unknown role. A SuperAdmin must set role to "SuperAdmin" or "Admin".',
    error: "Could not verify administrator access. Check your connection and try again.",
  }[reason] || "Access denied.");

/** SuperAdmin only (enforced by rules) */
export async function listAdmins() {
  const snap = await getDocs(collection(db, "admins"));
  return snap.docs
    .map((d) => ({ uid: d.id, ...d.data() }))
    .sort((a, b) => (a.role === b.role ? String(a.email).localeCompare(String(b.email)) : a.role === ROLES.SUPER ? -1 : 1));
}

const cleanRecord = ({ email, role, active, displayName, createdAt, createdBy }) => ({
  email: String(email || "").trim().toLowerCase(),
  role,
  active: Boolean(active),
  displayName: String(displayName || "").trim().slice(0, 80),
  createdAt: createdAt || nowIso(),
  createdBy: createdBy || auth.currentUser?.email || "",
  updatedAt: nowIso(),
});

/**
 * Creates a brand-new Firebase Auth login and grants it admin access.
 * Uses a temporary secondary Firebase app so the SuperAdmin stays signed in.
 */
export async function createAdminAccount({ email, password, displayName, role, sendSetupEmail }) {
  const secondary = initializeApp(firebaseConfig, `admin-creator-${Date.now()}`);
  try {
    const secondaryAuth = getAuth(secondary);
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email.trim().toLowerCase(), password);
    const uid = cred.user.uid;
    await signOut(secondaryAuth);
    // Written by the signed-in SuperAdmin (primary app) — rules require SuperAdmin
    await setDoc(doc(db, "admins", uid), cleanRecord({ email, role, active: true, displayName }));
    if (sendSetupEmail) {
      try {
        await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      } catch (e) {
        console.warn("Setup email failed:", e);
      }
    }
    return uid;
  } finally {
    deleteApp(secondary).catch(() => {});
  }
}

/** Grants admin access to an EXISTING Firebase Auth login (by its UID) */
export async function grantExistingAccount({ uid, email, displayName, role }) {
  await setDoc(doc(db, "admins", uid.trim()), cleanRecord({ email, role, active: true, displayName }));
}

export async function updateAdmin(uid, patch) {
  await updateDoc(doc(db, "admins", uid), { ...patch, updatedAt: nowIso() });
}

/** Removes panel access (the Firebase Auth login itself stays — delete it in the Firebase console if needed) */
export async function revokeAdmin(uid) {
  await deleteDoc(doc(db, "admins", uid));
}

export async function sendAdminPasswordEmail(email) {
  await sendPasswordResetEmail(auth, email);
}

/* ---------------- Passwords ---------------- */
export const PASSWORD_MIN = 8;

// URL of the free Vercel password API, set in .env:
// VITE_PASSWORD_API_URL=https://your-project.vercel.app/api/set-admin-password
// Defaults to the /api function deployed with this site on Vercel
export const PASSWORD_API_URL = String(import.meta.env.VITE_PASSWORD_API_URL || "").trim() || "/api/set-admin-password";

const apiError = (code, message) => Object.assign(new Error(message), { code: `api/${code}` });

/**
 * Calls one of the site's /api functions as the signed-in admin.
 * The browser SDK cannot change other users' logins, so these small Vercel
 * functions (api/) do it with the Firebase Admin SDK after checking our token.
 */
async function callAdminApi(url, payload, label = "admin service") {
  if (!url) throw apiError("not-set", "");
  const user = auth.currentUser;
  if (!user) throw apiError("unauthenticated", "Sign in first.");
  const token = await user.getIdToken();

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  } catch {
    throw apiError("unreachable", "");
  }
  const type = res.headers.get("content-type") || "";
  if (!type.includes("application/json")) {
    // HTML back = no /api function here (local `npm run dev`, or the api/ folder isn't deployed yet).
    // Anything else = the function itself crashed (see Vercel → Logs).
    throw type.includes("text/html") || res.status === 404
      ? apiError("not-deployed", "")
      : apiError("crashed", `The ${label} crashed (HTTP ${res.status}). Open Vercel → your project → Logs to see why.`);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.ok) throw apiError(body.code || `http-${res.status}`, body.error || `${label} error (${res.status}).`);
  return body;
}

/** SuperAdmin sets a new password for ANOTHER admin */
export async function setAdminPassword({ uid, password, signOutEverywhere = true }) {
  await callAdminApi(PASSWORD_API_URL, { uid, password, signOutEverywhere }, "password service");
}

/* ---------------- Customers (api/admin-customers.js) ---------------- */
export const CUSTOMERS_API_URL =
  String(import.meta.env.VITE_CUSTOMERS_API_URL || "").trim() || "/api/admin-customers";

const customersApi = (payload) => callAdminApi(CUSTOMERS_API_URL, payload, "customer service");

/** Login details for up to 100 customers: { [uid]: { emailVerified, disabled, lastSignInTime, creationTime } | { missing } } */
export async function customerAuthInfo(uids) {
  if (!uids?.length) return {};
  const out = {};
  for (let i = 0; i < uids.length; i += 100) {
    const { users } = await customersApi({ action: "auth-info", uids: uids.slice(i, i + 100) });
    Object.assign(out, users);
  }
  return out;
}

export const updateCustomer = (uid, { name, phone }) => customersApi({ action: "update", uid, name, phone });
export const setCustomerActive = (uid, active) => customersApi({ action: active ? "reactivate" : "deactivate", uid });
/** SuperAdmin only. Updates sign-in email in Firebase Auth and Firestore */
export const updateCustomerEmail = (uid, newEmail) => customersApi({ action: "change-email", uid, newEmail });
/** SuperAdmin only. Returns { result: "deleted" | "anonymized" | "already-deleted" } */
export const deleteCustomer = (uid, confirmEmail) => customersApi({ action: "delete", uid, confirmEmail });
export const sendCustomerPasswordEmail = (email) => sendPasswordResetEmail(auth, email);

/** Signed-in admin changes their OWN password (needs the current one) */
export async function changeOwnPassword(currentPassword, newPassword) {
  const user = auth.currentUser;
  if (!user?.email) throw Object.assign(new Error("Not signed in."), { code: "auth/no-current-user" });
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
  await updatePassword(user, newPassword);
}

/** 0–4 score + label for the strength meter */
export function passwordStrength(pw = "") {
  if (!pw) return { score: 0, label: "" };
  let score = 0;
  if (pw.length >= PASSWORD_MIN) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  if (pw.length < PASSWORD_MIN) score = Math.min(score, 1);
  return { score, label: ["Too short", "Weak", "Fair", "Good", "Strong"][score] };
}

export function friendlyAuthError(err) {
  const code = err?.code || "";
  if (code === "api/not-set" || code === "api/not-deployed")
    return window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
      ? "This feature uses the site's /api service, which doesn't run with `npm run dev`. Test it on your live Vercel site."
      : "The /api service isn't deployed yet: push the latest code (with the api/ folder and vercel.json) so Vercel redeploys.";
  if (code === "api/not-configured")
    return "The /api service isn't configured: add FIREBASE_SERVICE_ACCOUNT in Vercel → Settings → Environment Variables, then redeploy.";
  if (code === "api/unreachable")
    return "Can't reach the /api service. Check your internet connection and that the latest version is deployed on Vercel.";
  if (code.startsWith("api/") && err?.message) return err.message;
  if (code === "auth/invalid-credential" || code === "auth/wrong-password") return "Your current password is incorrect.";
  if (code === "auth/requires-recent-login") return "For security, sign out and sign in again, then retry.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes and try again.";
  if (code === "auth/email-already-in-use")
    return 'This email already has a login. Use "Existing login" and paste its UID from Firebase → Authentication.';
  if (code === "auth/invalid-email") return "That email address is not valid.";
  if (code === "auth/weak-password") return "Password must be at least 8 characters.";
  if (code === "auth/operation-not-allowed") return "Enable Email/Password sign-in in Firebase → Authentication → Sign-in method.";
  if (code === "permission-denied") return "Permission denied — only an active SuperAdmin can manage admins (check firestore.rules are deployed).";
  return err?.message || "Something went wrong.";
}

/* ---------------- Panel branding ---------------- */
export async function getPanelLogo() {
  try {
    const snap = await getDoc(doc(db, "admin_settings", "branding"));
    if (snap.exists() && snap.data().panelLogo) {
      const remote = snap.data().panelLogo;
      if (remote && remote !== "/logos/logo.png") {
        try {
          localStorage.setItem("atrab_panel_logo", remote);
        } catch {}
        return remote;
      }
    }
  } catch (e) {
    console.warn("Could not retrieve remote panel logo:", e);
  }
  return getStoredPanelLogo();
}

export async function savePanelLogo(url) {
  const finalLogo = (url && url !== "/logos/logo.png") ? url : CLOUDINARY_DEFAULT_LOGO;
  try {
    localStorage.setItem("atrab_panel_logo", finalLogo);
    window.dispatchEvent(new CustomEvent("atrab_panel_logo_updated", { detail: finalLogo }));
  } catch {}
  await setDoc(
    doc(db, "admin_settings", "branding"),
    { panelLogo: finalLogo, updatedAt: nowIso(), updatedBy: auth.currentUser?.email || "" },
    { merge: true }
  );
}

/** Strong random temporary password (shown once to the SuperAdmin) */
export function generatePassword(length = 14) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%*?";
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join("");
}
