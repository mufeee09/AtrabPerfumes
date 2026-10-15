import React, { useState, useEffect } from "react";
import AdminLogin from "./AdminLogin";
import AdminTwoFactor from "./AdminTwoFactor";
import AdminDashboard from "./AdminDashboard";
import { ArrowLeft } from "lucide-react";

import { auth, db } from "../firebase/config";
import { doc, onSnapshot } from "firebase/firestore";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { getAdminAccess, accessDeniedMessage, getPanelLogo, getStoredPanelLogo, DEFAULT_PANEL_LOGO, ROLE_OPTIONS } from "./adminAccess";

export default function AdminPortal({ onExitToStore }) {
  const [currentUser, setCurrentUser] = useState(null);

  // Session authentication check
  const [step, setStep] = useState(() => {
    try {
      const isAuth = sessionStorage.getItem("atrab_admin_session") === "authenticated";
      return isAuth ? "dashboard" : "login";
    } catch {
      return "login";
    }
  });

  const [adminRecord, setAdminRecord] = useState(null); // { uid, email, role, active, displayName }
  const [accessError, setAccessError] = useState("");
  const [panelLogo, setPanelLogo] = useState(() => getStoredPanelLogo());

  useEffect(() => {
    let isMounted = true;
    getPanelLogo().then((logo) => {
      if (isMounted && logo) setPanelLogo(logo);
    });

    const handleLogoUpdate = (e) => {
      if (e.detail && isMounted) setPanelLogo(e.detail);
    };

    window.addEventListener("atrab_panel_logo_updated", handleLogoUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("atrab_panel_logo_updated", handleLogoUpdate);
    };
  }, []);

  const denyAccess = async (message) => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Firebase signOut error:", e);
    }
    try {
      sessionStorage.removeItem("atrab_admin_session");
    } catch {
      /* ignore */
    }
    setAdminRecord(null);
    setCurrentUser(null);
    setAccessError(message);
    setStep("login");
  };

  // Restored sessions (page reload) must still be a registered, active admin
  useEffect(() => {
    if (step !== "dashboard" || adminRecord) return;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        denyAccess("Your session has expired. Please sign in again.");
        return;
      }
      const res = await getAdminAccess(user.uid);
      if (res.ok) setAdminRecord(res.record);
      else denyAccess(accessDeniedMessage(res.reason));
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, adminRecord]);

  // Live watch: if a SuperAdmin disables or removes this admin (or changes
  // their role) while they are inside the panel, react immediately.
  const watchedUid = step === "dashboard" ? adminRecord?.uid : null;
  useEffect(() => {
    if (!watchedUid) return;
    const unsub = onSnapshot(
      doc(db, "admins", watchedUid),
      (snap) => {
        if (!snap.exists()) return denyAccess(accessDeniedMessage("missing"));
        const data = snap.data();
        if (data.active === false) return denyAccess(accessDeniedMessage("inactive"));
        if (!ROLE_OPTIONS.includes(data.role)) return denyAccess(accessDeniedMessage("invalid-role"));
        setAdminRecord((prev) =>
          prev && prev.role === data.role && prev.displayName === data.displayName ? prev : { ...prev, ...data, uid: watchedUid }
        );
      },
      (err) => console.warn("Admin access watch failed:", err)
    );
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedUid]);

  const handleLoginSuccess = async (userData) => {
    // Gate BEFORE 2FA: only registered, active admins continue
    setAccessError("");
    const res = await getAdminAccess(userData.uid);
    if (!res.ok) {
      await denyAccess(accessDeniedMessage(res.reason));
      return;
    }
    setAdminRecord(res.record);
    setCurrentUser(userData);
    setStep("2fa");
  };

  const handleTwoFactorSuccess = () => {
    try {
      sessionStorage.setItem("atrab_admin_session", "authenticated");
    } catch (e) {
      console.error("Session storage error:", e);
    }
    setStep("dashboard");
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Firebase signOut error:", e);
    }
    try {
      sessionStorage.removeItem("atrab_admin_session");
    } catch (e) {
      console.error("Session storage error:", e);
    }
    setCurrentUser(null);
    setAdminRecord(null);
    setStep("login");
  };

  const handleCancel2FA = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error("Firebase signOut error:", e);
    }
    setCurrentUser(null);
    setStep("login");
  };

  const handleExit = () => {
    if (onExitToStore) {
      onExitToStore();
    } else {
      window.location.pathname = "/";
      window.location.hash = "#products";
    }
  };

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #2c2d32 0%, #1c1d21 25%, #141416 60%, #0e0e10 100%)",
      }}
      className="min-h-screen text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black flex flex-col"
    >
      {step === "dashboard" ? (
        adminRecord ? (
          <AdminDashboard
            onLogout={handleLogout}
            onExitToStore={handleExit}
            adminRecord={adminRecord}
            panelLogo={panelLogo}
            onPanelLogoChange={setPanelLogo}
          />
        ) : (
          <div className="min-h-screen flex items-center justify-center text-xs font-mono text-white/50">
            Verifying administrator access…
          </div>
        )
      ) : (
        <div className="relative min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
          {/* Subtle top exit button back to boutique */}
          <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20">
            <button
              onClick={handleExit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-black/40 hover:bg-white/10 text-white/70 hover:text-white text-xs uppercase tracking-widest transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Boutique</span>
            </button>
          </div>

          {/* Stepper Views */}
          <div className="w-full max-w-xl flex justify-center relative z-10 pt-16 pb-8 sm:py-12">
            {step === "login" && (
              <AdminLogin onLoginSuccess={handleLoginSuccess} accessError={accessError} logoUrl={panelLogo} />
            )}
            {step === "2fa" && (
              <AdminTwoFactor
                user={currentUser}
                onVerifySuccess={handleTwoFactorSuccess}
                onCancel={handleCancel2FA}
                logoUrl={panelLogo}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
