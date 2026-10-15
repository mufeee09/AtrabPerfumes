import React, { useState } from "react";
import { Mail, Lock } from "lucide-react";
import { useCustomerAuth, friendlyCustomerError } from "../../context/CustomerAuthContext";
import { AuthShell, AuthCard, Field, PasswordField, Alert, PrimaryButton, TextLink, validateEmail } from "./AuthUI";

/**
 * reason: optional message shown above the form (e.g. "Sign in to complete your purchase")
 * onSuccess: called after a successful sign-in (App decides where to go next)
 */
export default function LoginPage({ reason = "", onBack, onSuccess, onGoRegister, onGoForgot }) {
  const { login, notice, clearNotice } = useCustomerAuth();
  const [form, setForm] = useState({ email: "", password: "", remember: true });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => {
    const v = k === "remember" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: "" }));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setFormError("");
    clearNotice();
    const next = {
      email: validateEmail(form.email),
      password: form.password ? "" : "Please enter your password.",
    };
    setErrors(next);
    if (next.email || next.password) return;

    setBusy(true);
    try {
      await login(form);
      // Clear the form so the details aren't left on the page
      setForm({ email: "", password: "", remember: true });
      setErrors({});
      onSuccess?.();
    } catch (err) {
      setFormError(friendlyCustomerError(err));
      setForm((f) => ({ ...f, password: "" }));
    } finally {
      setBusy(false);
    }
  };

  const banner = formError || notice;

  return (
    <AuthShell onBack={onBack}>
      <AuthCard eyebrow="Welcome back" title="Sign in" subtitle="Access your account, orders and saved details.">
        <form onSubmit={submit} noValidate className="space-y-4">
          {reason && !banner && <Alert tone="info">{reason}</Alert>}
          <Alert>{banner}</Alert>

          <Field
            label="Email address"
            icon={Mail}
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={set("email")}
            error={errors.email}
            autoFocus
          />
          <PasswordField
            label="Password"
            icon={Lock}
            autoComplete="current-password"
            placeholder="Your password"
            value={form.password}
            onChange={set("password")}
            error={errors.password}
          />

          <div className="flex items-center justify-between gap-3 text-[13px]">
            <label className="flex items-center gap-2 text-white/65 cursor-pointer select-none">
              <input type="checkbox" checked={form.remember} onChange={set("remember")} className="w-4 h-4 accent-amber-400" />
              Remember me
            </label>
            <TextLink onClick={onGoForgot}>Forgot password?</TextLink>
          </div>

          <PrimaryButton type="submit" loading={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </PrimaryButton>
        </form>

        <p className="mt-6 pt-5 border-t border-white/[0.07] text-center text-[13px] text-white/55">
          New to Atrab Aromatics? <TextLink onClick={onGoRegister}>Create an account</TextLink>
        </p>
      </AuthCard>
    </AuthShell>
  );
}
