import React, { useState } from "react";
import { User, Mail, Phone, Lock, MailCheck } from "lucide-react";
import { useCustomerAuth, friendlyCustomerError } from "../../context/CustomerAuthContext";
import {
  AuthShell,
  AuthCard,
  Field,
  PasswordField,
  PasswordChecklist,
  Alert,
  PrimaryButton,
  SecondaryButton,
  TextLink,
  validateName,
  validateEmail,
  validatePhone,
  normalizePhone,
  validatePassword,
} from "./AuthUI";

const empty = { name: "", email: "", phone: "", password: "", confirm: "", terms: false };

export default function RegisterPage({ onBack, onGoLogin, onContinue, onGoAccount }) {
  const { register } = useCustomerAuth();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null); // email the verification link was sent to

  const set = (k) => (e) => {
    const v = k === "terms" ? e.target.checked : k === "phone" ? normalizePhone(e.target.value) : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((x) => ({ ...x, [k]: "" }));
  };

  const validate = () => {
    const next = {
      name: validateName(form.name),
      email: validateEmail(form.email),
      phone: validatePhone(form.phone),
      password: validatePassword(form.password),
      confirm: !form.confirm ? "Please confirm your password." : form.confirm !== form.password ? "Passwords don't match." : "",
      terms: form.terms ? "" : "Please accept the terms to continue.",
    };
    setErrors(next);
    return !Object.values(next).some(Boolean);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setFormError("");
    if (!validate()) return;
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, phone: form.phone, password: form.password });
      setDone(form.email.trim());
      setForm(empty);
      setErrors({});
    } catch (err) {
      setFormError(friendlyCustomerError(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <AuthShell onBack={onBack}>
        <AuthCard eyebrow="Account created" title="Check your inbox">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-center mb-5">
              <MailCheck className="w-7 h-7 text-emerald-300" />
            </div>
            <p className="text-sm text-white/70 leading-relaxed">
              We've sent a verification link to <span className="text-white font-medium [overflow-wrap:anywhere]">{done}</span>. Click it to verify
              your email — you'll need a verified email to place orders.
            </p>
            <p className="mt-3 text-[12px] text-white/40">Can't find it? Check your spam folder.</p>
            <div className="mt-7 grid gap-2.5">
              <PrimaryButton type="button" onClick={onContinue}>
                Continue shopping
              </PrimaryButton>
              <SecondaryButton type="button" onClick={onGoAccount} className="w-full">
                Go to my account
              </SecondaryButton>
            </div>
          </div>
        </AuthCard>
      </AuthShell>
    );
  }

  return (
    <AuthShell onBack={onBack}>
      <AuthCard eyebrow="Join the maison" title="Create your account" subtitle="Save your details and track every order.">
        <form onSubmit={submit} noValidate className="space-y-4">
          <Alert>{formError}</Alert>

          <Field label="Full name" icon={User} autoComplete="name" placeholder="Your full name" value={form.name} onChange={set("name")} error={errors.name} maxLength={80} />
          <Field
            label="Email address"
            icon={Mail}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={set("email")}
            error={errors.email}
          />
          <Field
            label="Mobile number"
            icon={Phone}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="10-digit mobile number"
            value={form.phone}
            onChange={set("phone")}
            error={errors.phone}
            hint="10 digits, without +91"
            maxLength={16}
          />
          <div>
            <PasswordField
              label="Password"
              icon={Lock}
              autoComplete="new-password"
              placeholder="Create a password"
              value={form.password}
              onChange={set("password")}
              error={errors.password}
            />
            {form.password && <PasswordChecklist password={form.password} />}
          </div>
          <PasswordField
            label="Confirm password"
            icon={Lock}
            autoComplete="new-password"
            placeholder="Type it again"
            value={form.confirm}
            onChange={set("confirm")}
            error={errors.confirm}
          />

          <div>
            <label className="flex items-start gap-2.5 text-[13px] text-white/65 leading-relaxed cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.terms}
                onChange={set("terms")}
                aria-invalid={Boolean(errors.terms)}
                className="w-4 h-4 mt-0.5 shrink-0 accent-amber-400"
              />
              <span>I agree to the Atrab Aromatics Terms & Conditions and Privacy Policy.</span>
            </label>
            {errors.terms && <p className="mt-1.5 text-[12px] text-red-300">{errors.terms}</p>}
          </div>

          <PrimaryButton type="submit" loading={busy}>
            {busy ? "Creating account…" : "Create account"}
          </PrimaryButton>
        </form>

        <p className="mt-6 pt-5 border-t border-white/[0.07] text-center text-[13px] text-white/55">
          Already have an account? <TextLink onClick={onGoLogin}>Sign in</TextLink>
        </p>
      </AuthCard>
    </AuthShell>
  );
}
