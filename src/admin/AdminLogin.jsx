import React, { useState, useEffect } from "react";
import { Lock, Mail, Eye, EyeOff, ShieldCheck, KeyRound, AlertCircle } from "lucide-react";
import { auth } from "../firebase/config";
import { signInWithEmailAndPassword } from "firebase/auth";
import { getStoredPanelLogo, getPanelLogo } from "./adminAccess";

export default function AdminLogin({ onLoginSuccess, accessError = "", logoUrl = "" }) {
  const [panelLogo, setPanelLogo] = useState(() => (logoUrl && logoUrl !== "/logos/logo.png") ? logoUrl : getStoredPanelLogo());

  useEffect(() => {
    if (logoUrl && logoUrl !== "/logos/logo.png") {
      setPanelLogo(logoUrl);
    } else {
      getPanelLogo().then((logo) => {
        if (logo) setPanelLogo(logo);
      });
    }
  }, [logoUrl]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    // Clear input fields immediately once verify is clicked
    setEmail("");
    setPassword("");

    try {
      // Sign in with Firebase
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
      await onLoginSuccess({
        email: userCredential.user.email,
        uid: userCredential.user.uid,
      });
      setIsSubmitting(false);
    } catch (err) {
      console.error("Firebase auth error:", err);
      setIsSubmitting(false);

      if (
        err.code === "auth/invalid-credential" ||
        err.code === "auth/wrong-password" ||
        err.code === "auth/user-not-found"
      ) {
        setError("Invalid administrative credentials. Access denied.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many failed attempts. Access temporarily restricted. Try again later.");
      } else {
        setError(err.message || "Authentication failed. Access denied.");
      }
    }
  };

  return (
    <div className="w-full max-w-md mx-auto px-0 sm:px-4">
      <div className="relative rounded-3xl px-5 py-7 sm:p-10 bg-[#191a1e]/90 border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl overflow-hidden text-left">
        {/* Decorative corner glows */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Brand Header */}
        <div className="text-center mb-8 relative z-10">
          <div className="w-16 h-16 rounded-full p-2 bg-black/60 border border-amber-300/40 mx-auto mb-4 flex items-center justify-center shadow-lg">
            <img
              src={panelLogo || getStoredPanelLogo()}
              onError={(e) => (e.currentTarget.src = getStoredPanelLogo())}
              alt="Admin Dashboard Insignia"
              className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.25em] text-amber-200 bg-amber-400/10 border border-amber-300/20 mb-2">
            <ShieldCheck className="w-3 h-3 text-amber-300" />
            Executive Terminal
          </span>
          <h2 className="text-2xl font-serif text-white tracking-wide">
            Administrative Access
          </h2>
          <p className="text-xs text-white/50 font-light mt-1">
            Restricted to authorized Atrab Aromatics personnel
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5 relative z-10" autoComplete="off">
          {(error || accessError) && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{error || accessError}</span>
            </div>
          )}

          {/* Email Input */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-2 font-mono">
              Administrative Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter admin email address"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs tracking-wide focus:border-amber-300/80 focus:bg-white/[0.08] outline-none transition-all"
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-2 font-mono">
              Master Access Key
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/40">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-10 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs tracking-wide focus:border-amber-300/80 focus:bg-white/[0.08] outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/40 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Action */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-[11px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.2em] flex items-center justify-center gap-2 transition-all shadow-[0_4px_25px_rgba(255,255,255,0.2)] hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <KeyRound className="w-4 h-4 text-black" />
                <span>Verify Credentials</span>
              </>
            )}
          </button>
        </form>

        {/* Security Badge Footnote */}
        <div className="mt-8 pt-5 border-t border-white/10 text-center">
          <p className="text-[10px] text-white/40 uppercase tracking-widest font-mono">
            Firebase Auth + TOTP RFC 6238 Protocol
          </p>
        </div>
      </div>
    </div>
  );
}
