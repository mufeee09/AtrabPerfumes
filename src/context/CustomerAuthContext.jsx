/**
 * Customer accounts (storefront)
 * ------------------------------------------------------------------
 * Firestore: customers/{uid} = {
 *   uid, name, email, phone, role: "customer", status: "active" | "inactive",
 *   emailVerified, termsAcceptedAt, createdAt, updatedAt
 * }
 * - role/status are set here only at creation; firestore.rules lock them
 *   (customers can never change role or status — only the trusted backend can).
 * - An inactive profile (or a login disabled by the admin) is signed out
 *   immediately and shown the deactivation message.
 */
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile as updateAuthProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  reload,
} from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { customerAuth, customerDb } from "../firebase/customer";

export const DEACTIVATED_MESSAGE =
  "Your account has been deactivated. You can continue browsing our website, but you cannot sign in to your account. Please contact our support team for assistance.";
const ADMIN_ACCOUNT_MESSAGE =
  "This email belongs to an administrator login. Please use a different email address for your customer account.";

const profileRef = (uid) => doc(customerDb, "customers", uid);
const actionUrl = (hash) => `${window.location.origin}/${hash}`;

const err = (code) => Object.assign(new Error(code), { code });

export function friendlyCustomerError(e) {
  const code = e?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return "Incorrect email or password.";
    case "auth/user-disabled":
    case "customer/inactive":
      return DEACTIVATED_MESSAGE;
    case "customer/admin-account":
      return ADMIN_ACCOUNT_MESSAGE;
    case "auth/email-already-in-use":
      return "An account with this email already exists. Sign in, or use “Forgot password” to reset it.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements":
      return "Please choose a stronger password.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your internet connection and try again.";
    case "customer/profile-failed":
      return "Your account was created, but we couldn't save your profile. Please sign in again.";
    default:
      return "Something went wrong. Please try again.";
  }
}

const newProfile = (user, { name = "", phone = "" } = {}, termsAccepted = false) => ({
  uid: user.uid,
  name: String(name).trim().slice(0, 80),
  email: user.email,
  phone: String(phone).trim().slice(0, 20),
  role: "customer",
  status: "active",
  emailVerified: false,
  ...(termsAccepted ? { termsAcceptedAt: serverTimestamp() } : {}),
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
});

async function sendVerification(user) {
  try {
    await sendEmailVerification(user, { url: actionUrl("#account") });
  } catch (e) {
    // Domain not in Firebase "Authorized domains" → send the plain link instead
    if (e?.code === "auth/unauthorized-continue-uri" || e?.code === "auth/invalid-continue-uri") {
      await sendEmailVerification(user);
    } else {
      throw e;
    }
  }
}

const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const [status, setStatus] = useState("loading"); // loading | signedOut | signedIn
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [notice, setNotice] = useState("");
  const registeringRef = useRef(false);

  // Mirror Firebase's verified flag into the profile (rules only allow `true` when the token says so)
  const syncVerified = useCallback(async (u, data) => {
    if (!u?.emailVerified || data?.emailVerified === true) return;
    try {
      await u.getIdToken(true);
      await updateDoc(profileRef(u.uid), { emailVerified: true, updatedAt: serverTimestamp() });
    } catch (e) {
      console.warn("Could not sync email verification:", e);
    }
  }, []);

  useEffect(() => {
    let unsubProfile = null;
    const unsubAuth = onAuthStateChanged(customerAuth, (u) => {
      unsubProfile?.();
      unsubProfile = null;
      if (!u) {
        setUser(null);
        setProfile(null);
        setEmailVerified(false);
        setStatus("signedOut");
        return;
      }
      setUser(u);
      setEmailVerified(Boolean(u.emailVerified));
      setStatus("loading");

      unsubProfile = onSnapshot(
        profileRef(u.uid),
        async (snap) => {
          if (!snap.exists()) {
            if (registeringRef.current) return; // being created right now
            // Repair a profile that was never written (e.g. registration interrupted).
            try {
              const adminSnap = await getDoc(doc(customerDb, "admins", u.uid));
              if (adminSnap.exists()) {
                setNotice(ADMIN_ACCOUNT_MESSAGE);
                await signOut(customerAuth);
                return;
              }
              await setDoc(profileRef(u.uid), newProfile(u, { name: u.displayName || "" }));
            } catch (e) {
              console.warn("Could not create customer profile:", e);
              setProfile(null);
              setStatus("signedIn");
            }
            return;
          }
          const data = snap.data();
          if (data.status !== "active") {
            // Deactivated by the boutique — end the session everywhere it's open
            setNotice(DEACTIVATED_MESSAGE);
            await signOut(customerAuth);
            return;
          }
          setProfile({ id: snap.id, ...data });
          setStatus("signedIn");
          syncVerified(u, data);
        },
        (e) => {
          console.warn("Customer profile listener failed:", e);
          if (e?.code === "permission-denied") {
            setNotice(DEACTIVATED_MESSAGE);
            signOut(customerAuth);
          }
        }
      );
    });
    return () => {
      unsubProfile?.();
      unsubAuth();
    };
  }, [syncVerified]);

  /** Re-reads the Firebase user; returns true once the email is verified */
  const checkVerified = useCallback(async () => {
    const u = customerAuth.currentUser;
    if (!u) return false;
    await reload(u);
    const fresh = customerAuth.currentUser;
    setEmailVerified(Boolean(fresh?.emailVerified));
    if (fresh?.emailVerified) await syncVerified(fresh, profile);
    return Boolean(fresh?.emailVerified);
  }, [profile, syncVerified]);

  // Coming back to the tab after clicking the email link → pick up the new status
  useEffect(() => {
    if (status !== "signedIn" || emailVerified) return;
    const onFocus = () => checkVerified().catch(() => {});
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [status, emailVerified, checkVerified]);

  const register = async ({ name, email, phone, password }) => {
    setNotice("");
    registeringRef.current = true;
    try {
      await setPersistence(customerAuth, browserLocalPersistence);
      const cred = await createUserWithEmailAndPassword(customerAuth, email.trim(), password);
      await updateAuthProfile(cred.user, { displayName: name.trim() }).catch(() => {});
      const data = newProfile(cred.user, { name, phone }, true);
      try {
        await setDoc(profileRef(cred.user.uid), data);
      } catch {
        try {
          await setDoc(profileRef(cred.user.uid), newProfile(cred.user, { name, phone }, true));
        } catch {
          throw err("customer/profile-failed");
        }
      }
      try {
        await sendVerification(cred.user);
      } catch (e) {
        console.warn("Verification email failed:", e);
      }
      return cred.user;
    } finally {
      registeringRef.current = false;
    }
  };

  const login = async ({ email, password, remember = true }) => {
    setNotice("");
    await setPersistence(customerAuth, remember ? browserLocalPersistence : browserSessionPersistence);
    const cred = await signInWithEmailAndPassword(customerAuth, email.trim(), password);
    // Check the account before granting access
    let snap = null;
    try {
      snap = await getDoc(profileRef(cred.user.uid));
    } catch (e) {
      await signOut(customerAuth);
      throw e?.code === "permission-denied" ? err("customer/inactive") : e;
    }
    if (snap.exists() && snap.data().status !== "active") {
      await signOut(customerAuth);
      throw err("customer/inactive");
    }
    if (!snap.exists()) {
      const adminSnap = await getDoc(doc(customerDb, "admins", cred.user.uid)).catch(() => null);
      if (adminSnap?.exists()) {
        await signOut(customerAuth);
        throw err("customer/admin-account");
      }
    }
    return cred.user;
  };

  const logout = async () => {
    setNotice("");
    await signOut(customerAuth);
  };

  /** Always resolves the same way so it never reveals whether an email is registered */
  const resetPassword = async (email) => {
    try {
      await sendPasswordResetEmail(customerAuth, email.trim(), { url: actionUrl("#login") });
    } catch (e) {
      const code = e?.code || "";
      if (code === "auth/unauthorized-continue-uri" || code === "auth/invalid-continue-uri") {
        await sendPasswordResetEmail(customerAuth, email.trim()).catch(() => {});
        return;
      }
      if (code === "auth/too-many-requests" || code === "auth/network-request-failed" || code === "auth/invalid-email") throw e;
      // user-not-found etc. → same confirmation as success
    }
  };

  const resendVerification = async () => {
    const u = customerAuth.currentUser;
    if (!u) throw err("auth/user-not-found");
    await sendVerification(u);
  };

  const saveProfile = async ({ name, phone }) => {
    const u = customerAuth.currentUser;
    if (!u) throw err("auth/user-not-found");
    await updateDoc(profileRef(u.uid), {
      name: String(name).trim().slice(0, 80),
      phone: String(phone).trim().slice(0, 20),
      updatedAt: serverTimestamp(),
    });
    await updateAuthProfile(u, { displayName: String(name).trim() }).catch(() => {});
  };

  const value = {
    status,
    user,
    profile,
    isSignedIn: status === "signedIn" && Boolean(user),
    emailVerified,
    notice,
    clearNotice: () => setNotice(""),
    register,
    login,
    logout,
    resetPassword,
    resendVerification,
    checkVerified,
    saveProfile,
  };

  return <CustomerAuthContext.Provider value={value}>{children}</CustomerAuthContext.Provider>;
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) throw new Error("useCustomerAuth must be used within a CustomerAuthProvider");
  return ctx;
}
