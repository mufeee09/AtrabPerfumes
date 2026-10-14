import React, { useState } from "react";
import AdminLogin from "./AdminLogin";
import AdminTwoFactor from "./AdminTwoFactor";
import AdminDashboard from "./AdminDashboard";
import { ArrowLeft } from "lucide-react";

import { auth } from "../firebase/config";
import { signOut } from "firebase/auth";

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

  const handleLoginSuccess = (userData) => {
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
        <AdminDashboard onLogout={handleLogout} onExitToStore={handleExit} />
      ) : (
        <div className="relative min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 overflow-hidden">
          {/* Subtle top exit button back to boutique */}
          <div className="absolute top-6 left-6 z-20">
            <button
              onClick={handleExit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/10 bg-black/40 hover:bg-white/10 text-white/70 hover:text-white text-xs uppercase tracking-widest transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Boutique</span>
            </button>
          </div>

          {/* Stepper Views */}
          <div className="w-full max-w-xl flex justify-center relative z-10 py-12">
            {step === "login" && (
              <AdminLogin onLoginSuccess={handleLoginSuccess} />
            )}
            {step === "2fa" && (
              <AdminTwoFactor
                user={currentUser}
                onVerifySuccess={handleTwoFactorSuccess}
                onCancel={handleCancel2FA}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
