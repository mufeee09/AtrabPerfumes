import React, { useState, useEffect } from "react";
import { ShieldCheck, QrCode, Copy, Check, ArrowRight, AlertCircle, RefreshCw, Key } from "lucide-react";
import { generateBase32Secret, generateTOTPUri, getQRCodeUrl, verifyTOTPCode } from "../utils/totp";
import { auth, db } from "../firebase/config";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";

export default function AdminTwoFactor({ onVerifySuccess, onCancel }) {
  const [savedSecret, setSavedSecret] = useState(() => {
    return localStorage.getItem("atrab_admin_2fa_secret") || "";
  });
  const [isLoadingSecret, setIsLoadingSecret] = useState(true);
  const [setupSecret, setSetupSecret] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [totpUri, setTotpUri] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  const adminEmail = auth.currentUser?.email || "admin@atrabaromatics.com";
  const adminUid = auth.currentUser?.uid || "master_admin";

  // Check Firestore for 2FA configuration
  useEffect(() => {
    let isMounted = true;

    async function load2FASecret() {
      try {
        const securityDocRef = doc(db, "admin_security", adminUid);
        const docSnap = await getDoc(securityDocRef);

        if (isMounted) {
          if (docSnap.exists() && docSnap.data().secret) {
            const secretFromDb = docSnap.data().secret;
            setSavedSecret(secretFromDb);
            localStorage.setItem("atrab_admin_2fa_secret", secretFromDb);
          } else {
            // Check fallback in localStorage
            const localSecret = localStorage.getItem("atrab_admin_2fa_secret");
            if (localSecret) {
              setSavedSecret(localSecret);
            } else {
              setSavedSecret("");
            }
          }
          setIsLoadingSecret(false);
        }
      } catch (err) {
        console.warn("Could not retrieve 2FA from Firestore, falling back to local:", err);
        if (isMounted) {
          const localSecret = localStorage.getItem("atrab_admin_2fa_secret") || "";
          setSavedSecret(localSecret);
          setIsLoadingSecret(false);
        }
      }
    }

    load2FASecret();
    return () => {
      isMounted = false;
    };
  }, [adminUid]);

  const isSetupMode = !savedSecret;

  useEffect(() => {
    if (!isLoadingSecret && isSetupMode) {
      const secret = generateBase32Secret(16);
      setSetupSecret(secret);
      const uri = generateTOTPUri(secret, adminEmail, "Atrab Aromatics");
      setTotpUri(uri);
      setQrCodeUrl(getQRCodeUrl(uri, 200));
    }
  }, [isLoadingSecret, isSetupMode, adminEmail]);

  const handleCopySecret = () => {
    navigator.clipboard.writeText(setupSecret);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");

    if (code.trim().length !== 6) {
      setError("Please enter the complete 6-digit authentication code.");
      return;
    }

    setIsVerifying(true);
    const activeSecret = isSetupMode ? setupSecret : savedSecret;

    try {
      const isValid = await verifyTOTPCode(activeSecret, code);

      if (isValid) {
        // Save to Firestore and localStorage
        try {
          const securityDocRef = doc(db, "admin_security", adminUid);
          await setDoc(
            securityDocRef,
            {
              secret: activeSecret,
              email: adminEmail,
              updatedAt: new Date().toISOString(),
              isConfigured: true,
            },
            { merge: true }
          );
        } catch (dbErr) {
          console.warn("Could not save 2FA to Firestore:", dbErr);
        }

        localStorage.setItem("atrab_admin_2fa_secret", activeSecret);
        setIsVerifying(false);
        onVerifySuccess();
      } else {
        setIsVerifying(false);
        setError("Invalid authentication code. Please check your authenticator app and try again.");
      }
    } catch (err) {
      console.error("2FA Verification error:", err);
      setIsVerifying(false);
      setError("Verification failed. Please try again.");
    }
  };

  const handleReset2FA = async () => {
    if (window.confirm("Are you sure you want to reconfigure your 2-Factor Authenticator?")) {
      try {
        const securityDocRef = doc(db, "admin_security", adminUid);
        await deleteDoc(securityDocRef);
      } catch (err) {
        console.warn("Could not clear 2FA from Firestore:", err);
      }
      localStorage.removeItem("atrab_admin_2fa_secret");
      setSavedSecret("");
      setCode("");
      setError("");
    }
  };

  if (isLoadingSecret) {
    return (
      <div className="w-full max-w-md mx-auto p-8 rounded-3xl bg-[#191a1e]/90 border border-white/10 text-center text-amber-200">
        <div className="flex items-center justify-center gap-3 py-12">
          <RefreshCw className="w-5 h-5 animate-spin text-amber-400" />
          <span className="font-mono text-xs uppercase tracking-widest">
            Checking Firebase 2FA Token...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto px-4">
      <div className="relative rounded-3xl p-8 sm:p-10 bg-[#191a1e]/90 border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl overflow-hidden text-left">
        {/* Ambient glow */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="text-center mb-6 relative z-10">
          <div className="w-14 h-14 rounded-full p-2.5 bg-black/60 border border-amber-300/40 mx-auto mb-3 flex items-center justify-center text-amber-300 shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.25em] text-amber-200 bg-amber-400/10 border border-amber-300/20 mb-2">
            Step 2 of 2 • Firebase 2FA
          </span>
          <h2 className="text-2xl font-serif text-white tracking-wide">
            {isSetupMode ? "Setup 2-Factor Auth" : "Two-Factor Verification"}
          </h2>
          <p className="text-xs text-white/50 font-light mt-1">
            {isSetupMode
              ? "Link Google Authenticator or Microsoft Authenticator"
              : "Enter the 6-digit rotating code from your authenticator app"}
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {isSetupMode ? (
          /* First-Time 2FA Setup Flow */
          <div className="space-y-5 relative z-10">
            {/* QR Code display */}
            <div className="flex flex-col items-center p-4 rounded-2xl bg-white/[0.03] border border-white/10">
              {qrCodeUrl ? (
                <div className="p-2.5 rounded-xl bg-white shadow-xl">
                  <img
                    src={qrCodeUrl}
                    alt="Authenticator QR Code"
                    className="w-40 h-40 object-contain"
                  />
                </div>
              ) : (
                <div className="w-40 h-40 flex items-center justify-center text-white/40">
                  <QrCode className="w-12 h-12 animate-pulse" />
                </div>
              )}
              <p className="text-[11px] text-white/60 font-light text-center mt-3 max-w-xs">
                Scan with <strong>Google Authenticator</strong> or <strong>Microsoft Authenticator</strong>
              </p>
            </div>

            {/* Manual Secret Key Copy Box */}
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-white/50 mb-1 font-mono">
                Manual Entry Secret Key:
              </label>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-black/40 border border-white/10">
                <code className="text-xs font-mono text-amber-200 flex-grow tracking-widest truncate">
                  {setupSecret}
                </code>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
                  title="Copy secret"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Verify Code Form */}
            <form onSubmit={handleVerify} className="space-y-4 pt-2">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-white/60 mb-2 font-mono">
                  Enter 6-Digit Code from App
                </label>
                <input
                  type="text"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="000000"
                  className="w-full text-center text-xl sm:text-2xl font-mono tracking-[0.4em] py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/20 focus:border-amber-300/80 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isVerifying || code.length !== 6}
                className="w-full py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all shadow-[0_4px_25px_rgba(255,255,255,0.2)] hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 cursor-pointer"
              >
                {isVerifying ? (
                  <span>Verifying Token...</span>
                ) : (
                  <>
                    <span>Activate & Enter Dashboard</span>
                    <ArrowRight className="w-4 h-4 text-black" />
                  </>
                )}
              </button>
            </form>
          </div>
        ) : (
          /* Normal 2FA Challenge Flow */
          <form onSubmit={handleVerify} className="space-y-5 relative z-10">
            <div>
              <label className="block text-xs uppercase tracking-wider text-white/60 mb-2 font-mono text-center">
                Security Code
              </label>
              <input
                type="text"
                autoFocus
                maxLength={6}
                pattern="[0-9]{6}"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="••••••"
                className="w-full text-center text-2xl sm:text-3xl font-mono tracking-[0.5em] py-4 rounded-xl bg-white/[0.04] border border-white/15 text-white placeholder-white/20 focus:border-amber-300/80 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isVerifying || code.length !== 6}
              className="w-full py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all shadow-[0_4px_25px_rgba(255,255,255,0.2)] hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 cursor-pointer"
            >
              {isVerifying ? (
                <span>Verifying Token...</span>
              ) : (
                <>
                  <span>Verify Security Code</span>
                  <ArrowRight className="w-4 h-4 text-black" />
                </>
              )}
            </button>

            <div className="pt-4 flex items-center justify-between text-xs text-white/40">
              <button
                type="button"
                onClick={onCancel}
                className="hover:text-white transition-colors cursor-pointer"
              >
                ← Back to Login
              </button>
              <button
                type="button"
                onClick={handleReset2FA}
                className="hover:text-amber-200 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reconfigure 2FA</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
