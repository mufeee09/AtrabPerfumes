import React, { useEffect, useState } from "react";
import { User, Phone, Mail, LogOut, ShieldCheck, MailWarning, RefreshCw, Loader2, Lock } from "lucide-react";
import { useCustomerAuth, friendlyCustomerError } from "../../context/CustomerAuthContext";
import { AuthShell, Field, Alert, PrimaryButton, SecondaryButton, validateName, validatePhone, normalizePhone } from "./AuthUI";
import { useSignOutConfirm } from "./ConfirmDialog";

const RESEND_COOLDOWN = 60; // seconds

const memberSince = (ts) => {
  const d = ts?.toDate ? ts.toDate() : ts ? new Date(ts) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "";
};

function VerifyCard({ highlight }) {
  const { user, resendVerification, checkVerified } = useCustomerAuth();
  const [cooldown, setCooldown] = useState(0);
  const [msg, setMsg] = useState({ tone: "", text: "" });
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  // Check once on open — the customer may have just clicked the email link
  useEffect(() => {
    checkVerified().catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const resend = async () => {
    setSending(true);
    setMsg({});
    try {
      await resendVerification();
      setCooldown(RESEND_COOLDOWN);
      setMsg({ tone: "success", text: `A new verification link was sent to ${user?.email}.` });
    } catch (e) {
      setMsg({ tone: "error", text: friendlyCustomerError(e) });
    } finally {
      setSending(false);
    }
  };

  const check = async () => {
    setChecking(true);
    setMsg({});
    try {
      const ok = await checkVerified();
      if (!ok) setMsg({ tone: "info", text: "Not verified yet. Open the link in the email we sent, then press this button again." });
    } catch (e) {
      setMsg({ tone: "error", text: friendlyCustomerError(e) });
    } finally {
      setChecking(false);
    }
  };

  return (
    <section
      className={`rounded-2xl sm:rounded-3xl border p-5 sm:p-6 ${
        highlight ? "bg-amber-400/[0.09] border-amber-300/50 shadow-[0_0_30px_rgba(251,191,36,0.12)]" : "bg-amber-400/[0.05] border-amber-300/25"
      }`}
      aria-labelledby="verify-title"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-11 h-11 shrink-0 rounded-full bg-amber-400/10 border border-amber-300/30 flex items-center justify-center">
          <MailWarning className="w-5 h-5 text-amber-300" />
        </div>
        <div className="min-w-0">
          <h2 id="verify-title" className="font-serif text-lg text-white">
            Verify your email
          </h2>
          <p className="mt-1 text-[13px] text-white/65 leading-relaxed">
            {highlight ? "Please verify your email to place your order. " : ""}
            We sent a link to <span className="text-white [overflow-wrap:anywhere]">{user?.email}</span>. Click it, then come back here.
          </p>
        </div>
      </div>
      {msg.text && (
        <div className="mt-4">
          <Alert tone={msg.tone}>{msg.text}</Alert>
        </div>
      )}
      <div className="mt-5 grid sm:grid-cols-2 gap-2.5">
        <PrimaryButton type="button" onClick={check} loading={checking}>
          I've verified
        </PrimaryButton>
        <SecondaryButton type="button" onClick={resend} disabled={sending || cooldown > 0} className="w-full">
          {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5 text-amber-300" />}
          {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}
        </SecondaryButton>
      </div>
    </section>
  );
}

export default function AccountPage({ onBack, verifyRequired = false, onSignOut }) {
  const { status, user, profile, emailVerified, saveProfile } = useCustomerAuth();
  const [form, setForm] = useState({ name: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [saveMsg, setSaveMsg] = useState({ tone: "", text: "" });
  const [saving, setSaving] = useState(false);
  const { askSignOut, signOutDialog } = useSignOutConfirm(onSignOut);

  useEffect(() => {
    if (profile) setForm({ name: profile.name || "", phone: normalizePhone(profile.phone) });
  }, [profile?.name, profile?.phone]); // eslint-disable-line react-hooks/exhaustive-deps

  if (status === "loading" || !user) {
    return (
      <AuthShell onBack={onBack} wide>
        <div className="py-24 flex flex-col items-center gap-3 text-white/50 text-sm">
          <Loader2 className="w-6 h-6 animate-spin text-amber-300" />
          Loading your account…
        </div>
      </AuthShell>
    );
  }

  const dirty = profile && (form.name.trim() !== (profile.name || "") || form.phone !== normalizePhone(profile.phone));
  const displayName = profile?.name || user.displayName || user.email.split("@")[0];
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaveMsg({});
    const next = { name: validateName(form.name), phone: validatePhone(form.phone) };
    setErrors(next);
    if (next.name || next.phone) return;
    setSaving(true);
    try {
      await saveProfile(form);
      setSaveMsg({ tone: "success", text: "Your details were saved." });
    } catch (err) {
      setSaveMsg({ tone: "error", text: friendlyCustomerError(err) });
    } finally {
      setSaving(false);
    }
  };


  return (
    <AuthShell onBack={onBack} wide>
      <div className="space-y-5 sm:space-y-6">
        {/* Identity */}
        <section className="rounded-2xl sm:rounded-3xl bg-[#1b1c20]/95 border border-white/10 p-5 sm:p-7 flex items-center gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full bg-gradient-to-br from-amber-300/30 to-amber-600/10 border border-amber-300/40 flex items-center justify-center font-serif text-xl sm:text-2xl text-amber-100">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <span className="block text-[10px] uppercase tracking-[0.24em] text-amber-300/80">My account</span>
            <h1 className="font-serif text-xl sm:text-2xl text-white truncate">{displayName}</h1>
            <p className="text-[12px] sm:text-[13px] text-white/50 truncate">{user.email}</p>
          </div>
          {emailVerified && (
            <span className="hidden sm:inline-flex shrink-0 items-center gap-1.5 h-8 px-3 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-[11px] uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" /> Verified
            </span>
          )}
        </section>

        {!emailVerified && <VerifyCard highlight={verifyRequired} />}

        {/* Profile */}
        <section className="rounded-2xl sm:rounded-3xl bg-[#1b1c20]/95 border border-white/10 p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-serif text-lg text-white">Personal details</h2>
            {profile?.createdAt && <span className="text-[11px] text-white/40">Member since {memberSince(profile.createdAt)}</span>}
          </div>
          <form onSubmit={save} noValidate className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                label="Full name"
                icon={User}
                autoComplete="name"
                value={form.name}
                maxLength={80}
                onChange={(e) => {
                  setForm((f) => ({ ...f, name: e.target.value }));
                  setErrors((x) => ({ ...x, name: "" }));
                }}
                error={errors.name}
              />
              <Field
                label="Mobile number"
                icon={Phone}
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="10-digit mobile number"
                value={form.phone}
                maxLength={16}
                onChange={(e) => {
                  setForm((f) => ({ ...f, phone: normalizePhone(e.target.value) }));
                  setErrors((x) => ({ ...x, phone: "" }));
                }}
                error={errors.phone}
              />
            </div>
            <Field
              label="Email address"
              icon={Mail}
              value={user.email}
              readOnly
              disabled
              right={<Lock className="w-4 h-4 text-white/30 mr-3" aria-hidden="true" />}
              hint="Your sign-in email can't be changed here. Contact us if you need to update it."
            />
            {saveMsg.text && <Alert tone={saveMsg.tone}>{saveMsg.text}</Alert>}
            <div className="flex justify-end">
              <PrimaryButton type="submit" loading={saving} disabled={!dirty} className="sm:w-auto sm:px-8">
                {saving ? "Saving…" : "Save changes"}
              </PrimaryButton>
            </div>
          </form>
        </section>

        {/* Sign out */}
        <section className="rounded-2xl sm:rounded-3xl bg-[#1b1c20]/95 border border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-base text-white">Sign out</h2>
            <p className="text-[12px] text-white/45 mt-0.5">Your bag stays saved on this device.</p>
          </div>
          <SecondaryButton type="button" onClick={askSignOut} className="w-full sm:w-auto hover:!border-red-400/50 hover:!text-red-200">
            <LogOut className="w-4 h-4 text-red-300" />
            Sign out
          </SecondaryButton>
        </section>
      </div>
      {signOutDialog}
    </AuthShell>
  );
}
