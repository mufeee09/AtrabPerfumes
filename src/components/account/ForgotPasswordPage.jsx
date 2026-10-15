import React, { useState } from "react";
import { Mail, MailCheck } from "lucide-react";
import { useCustomerAuth, friendlyCustomerError } from "../../context/CustomerAuthContext";
import { AuthShell, AuthCard, Field, Alert, PrimaryButton, SecondaryButton, TextLink, validateEmail } from "./AuthUI";

export default function ForgotPasswordPage({ onBack, onGoLogin }) {
  const { resetPassword } = useCustomerAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setFormError("");
    const v = validateEmail(email);
    setError(v);
    if (v) return;
    setBusy(true);
    try {
      await resetPassword(email);
      setSentTo(email.trim());
    } catch (err) {
      setFormError(friendlyCustomerError(err));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <AuthShell onBack={onBack}>
        <AuthCard eyebrow="Password reset" title="Check your email">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-amber-400/10 border border-amber-300/30 flex items-center justify-center mb-5">
              <MailCheck className="w-7 h-7 text-amber-300" />
            </div>
            <p className="text-sm text-white/70 leading-relaxed">
              If an account exists for <span className="text-white font-medium [overflow-wrap:anywhere]">{sentTo}</span>, we've sent a link to reset the
              password. The link expires after a short time.
            </p>
            <div className="mt-7 grid gap-2.5">
              <PrimaryButton type="button" onClick={onGoLogin}>
                Back to sign in
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setSentTo("")} className="w-full">
                Use a different email
              </SecondaryButton>
            </div>
          </div>
        </AuthCard>
      </AuthShell>
    );
  }

  return (
    <AuthShell onBack={onBack}>
      <AuthCard eyebrow="Account help" title="Forgot your password?" subtitle="Enter your account email and we'll send you a reset link.">
        <form onSubmit={submit} noValidate className="space-y-4">
          <Alert>{formError}</Alert>
          <Field
            label="Email address"
            icon={Mail}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
            error={error}
            autoFocus
          />
          <PrimaryButton type="submit" loading={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </PrimaryButton>
        </form>
        <p className="mt-6 pt-5 border-t border-white/[0.07] text-center text-[13px] text-white/55">
          Remembered it? <TextLink onClick={onGoLogin}>Back to sign in</TextLink>
        </p>
      </AuthCard>
    </AuthShell>
  );
}
