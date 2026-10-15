import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Crown,
  RefreshCw,
  KeyRound,
  Copy,
  Check,
  Mail,
  Trash2,
  AlertCircle,
  Eye,
  EyeOff,
  Search,
  MoreHorizontal,
  X,
  Ban,
  CircleCheck,
  LogOut,
  Lock,
  ChevronDown,
  UserX,
} from "lucide-react";
import {
  ROLES,
  ROLE_OPTIONS,
  PASSWORD_MIN,
  listAdmins,
  createAdminAccount,
  grantExistingAccount,
  updateAdmin,
  revokeAdmin,
  sendAdminPasswordEmail,
  setAdminPassword,
  changeOwnPassword,
  passwordStrength,
  friendlyAuthError,
  generatePassword,
} from "../adminAccess";

/* ================================================================== */
/*  Shared bits                                                        */
/* ================================================================== */
export const inputCls =
  "w-full h-11 px-4 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-[13px] outline-none focus:border-amber-300/80 focus:bg-white/[0.06] transition-colors";
const labelInline = "block text-[10px] leading-none uppercase tracking-[0.18em] text-white/50 font-mono";
export const labelCls = `${labelInline} mb-2.5`;
export const ghostBtn =
  "h-9 px-3 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] hover:border-white/20 text-white/75 hover:text-white text-[11px] font-mono inline-flex items-center gap-1.5 cursor-pointer transition-colors";

const initials = (a) => {
  const src = (a.displayName || a.email || "?").trim();
  const parts = src.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || "?") + (a.displayName && parts[1] ? parts[1][0] : "")).toUpperCase();
};

const formatDate = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

const RoleBadge = ({ role }) =>
  role === ROLES.SUPER ? (
    <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-amber-400/12 text-amber-200 border border-amber-300/30">
      <Crown className="w-3 h-3" /> SuperAdmin
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/[0.05] text-white/75 border border-white/10">
      <ShieldCheck className="w-3 h-3" /> Admin
    </span>
  );

const StatusPill = ({ active }) =>
  active ? (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300/90">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" /> Active
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-red-300/90">
      <span className="w-1.5 h-1.5 rounded-full bg-red-400" /> Disabled
    </span>
  );

function StatusSwitch({ active, onToggle, email }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={`${active ? "Disable" : "Enable"} ${email}`}
      title={active ? "Click to disable — they can't sign in until re-enabled" : "Click to enable access"}
      onClick={onToggle}
      className="group/sw inline-flex items-center gap-2.5 cursor-pointer"
    >
      <span
        className={`relative w-9 h-5 rounded-full border transition-colors ${
          active ? "bg-emerald-500/25 border-emerald-400/40" : "bg-white/[0.06] border-white/15 group-hover/sw:border-white/25"
        }`}
      >
        <span
          className={`absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full transition-all duration-200 ${
            active ? "left-[18px] bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.6)]" : "left-[2px] bg-white/45"
          }`}
        />
      </span>
      <span className={`text-[11px] font-mono ${active ? "text-emerald-300/90" : "text-red-300/90"}`}>{active ? "Active" : "Disabled"}</span>
    </button>
  );
}

export function CopyButton({ value, label = "Copy", className = "" }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${className}`}
      title={done ? "Copied" : label}
      aria-label={label}
    >
      {done ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
    </button>
  );
}

export function Modal({ open, onClose, title, subtitle, icon: Icon, children, busy = false }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="modal"
          className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-black/75" onClick={() => !busy && onClose()} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#16171b] border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.7)]"
          >
            <div className="flex items-start gap-3 px-6 pt-6 pb-4 border-b border-white/[0.06]">
              {Icon && (
                <div className="w-10 h-10 shrink-0 rounded-xl bg-amber-400/10 border border-amber-300/20 flex items-center justify-center">
                  <Icon className="w-[18px] h-[18px] text-amber-300" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-lg text-white leading-tight">{title}</h3>
                {subtitle && <p className="text-[11px] font-mono text-white/45 mt-1 truncate">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="w-8 h-8 -mr-1 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/5 cursor-pointer disabled:opacity-30"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function PasswordInput({ value, onChange, placeholder, autoComplete = "new-password", show, onToggle, autoFocus }) {
  return (
    <div className="relative">
      <input
        type={show ? "text" : "password"}
        className={`${inputCls} pr-11 font-mono tracking-wide`}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white cursor-pointer"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

function StrengthMeter({ password }) {
  const { score, label } = passwordStrength(password);
  if (!password) return null;
  const colors = ["bg-red-400", "bg-red-400", "bg-amber-400", "bg-lime-400", "bg-emerald-400"];
  return (
    <div className="flex items-center gap-3 mt-2">
      <div className="flex-1 grid grid-cols-4 gap-1">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-1 rounded-full transition-colors ${i <= score ? colors[score] : "bg-white/10"}`} />
        ))}
      </div>
      <span className="text-[10px] font-mono text-white/50 w-16 text-right">{label}</span>
    </div>
  );
}

export const ErrorLine = ({ children }) =>
  children ? (
    <p role="alert" className="flex items-start gap-2 text-xs text-red-300 bg-red-500/[0.07] border border-red-500/20 rounded-xl px-3 py-2.5">
      <AlertCircle className="w-4 h-4 shrink-0 mt-px" /> <span>{children}</span>
    </p>
  ) : null;

function SecretReveal({ email, password, note }) {
  return (
    <div className="rounded-2xl bg-emerald-500/[0.07] border border-emerald-400/25 p-4 space-y-3">
      <p className="flex items-center gap-2 text-sm text-emerald-100">
        <CircleCheck className="w-4 h-4 text-emerald-300" /> {email}
      </p>
      {password && (
        <div className="flex items-center gap-2 rounded-xl bg-black/40 border border-white/10 pl-3 pr-1.5 h-11">
          <code className="flex-1 font-mono text-[13px] text-white tracking-wide truncate">{password}</code>
          <CopyButton
            value={password}
            label="Copy password"
            className="h-8 px-2.5 rounded-lg text-[11px] font-mono text-emerald-200 border border-emerald-400/30 hover:bg-emerald-500/10"
          />
        </div>
      )}
      {note && <p className="text-[11px] font-mono text-emerald-200/60 leading-relaxed">{note}</p>}
    </div>
  );
}

/* ================================================================== */
/*  Add administrator                                                  */
/* ================================================================== */
const emptyForm = { email: "", displayName: "", role: ROLES.ADMIN, password: "", uid: "", sendSetupEmail: false };

function AddAdminModal({ open, onClose, admins, onAdded, notify }) {
  const [mode, setMode] = useState("new");
  const [form, setForm] = useState(emptyForm);
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    if (open) {
      setMode("new");
      setForm(emptyForm);
      setShowPw(false);
      setError("");
      setCreated(null);
    }
  }, [open]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const email = form.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (admins.some((a) => String(a.email).toLowerCase() === email)) return setError("This email is already an administrator.");
    if (mode === "new" && form.password.length < PASSWORD_MIN) return setError(`Temporary password must be at least ${PASSWORD_MIN} characters.`);
    if (mode === "existing" && !/^[A-Za-z0-9]{20,40}$/.test(form.uid.trim()))
      return setError("Paste the account's User UID from Firebase → Authentication.");

    setBusy(true);
    try {
      if (mode === "new") await createAdminAccount({ ...form, email });
      else await grantExistingAccount({ ...form, email });
      setCreated({ email, password: mode === "new" ? form.password : "", emailed: mode === "new" && form.sendSetupEmail, role: form.role });
      notify(`${email} added as ${form.role}.`);
      onAdded();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} busy={busy} icon={UserPlus} title={created ? "Administrator added" : "Add administrator"} subtitle={created ? `${created.role} access granted` : "Give someone access to this panel"}>
      {created ? (
        <div className="space-y-5">
          <SecretReveal
            email={created.email}
            password={created.password}
            note={
              created.password
                ? `Temporary password — shown only once. Share it privately.${created.emailed ? " A password-setup email was also sent." : ""} They set up their own 2FA on first sign-in.`
                : "They can sign in with their existing password and will set up 2FA on first sign-in."
            }
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setCreated(null); setForm(emptyForm); }} className={ghostBtn}>
              <UserPlus className="w-3.5 h-3.5" /> Add another
            </button>
            <button type="button" onClick={onClose} className="h-9 px-5 rounded-lg bg-white text-black hover:bg-amber-100 text-[11px] font-mono font-semibold uppercase tracking-wider cursor-pointer">
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          <div className="grid grid-cols-2 p-1 rounded-xl bg-black/40 border border-white/10" role="tablist">
            {[
              { id: "new", label: "New login" },
              { id: "existing", label: "Existing login" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={mode === t.id}
                onClick={() => { setMode(t.id); setError(""); }}
                className={`h-9 rounded-lg text-[11px] font-mono cursor-pointer transition-colors ${mode === t.id ? "bg-amber-300 text-black font-semibold" : "text-white/55 hover:text-white"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-white/45 font-mono leading-relaxed -mt-1">
            {mode === "new"
              ? "Creates a Firebase login with a temporary password."
              : "Grants access to an account that already exists in Firebase → Authentication."}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Email *</label>
              <input type="email" autoFocus className={inputCls} value={form.email} placeholder="name@atrabaromatics.com" onChange={(e) => set({ email: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Display name</label>
              <input type="text" maxLength={80} className={inputCls} value={form.displayName} placeholder="e.g. Store Manager" onChange={(e) => set({ displayName: e.target.value })} />
            </div>

            {mode === "new" ? (
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-2.5">
                  <label className={labelInline}>Temporary password *</label>
                  <button type="button" onClick={() => { set({ password: generatePassword() }); setShowPw(true); }} className="text-[10px] font-mono uppercase tracking-wider text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer">
                    <KeyRound className="w-3 h-3" /> Generate
                  </button>
                </div>
                <PasswordInput value={form.password} onChange={(v) => set({ password: v })} placeholder={`Min. ${PASSWORD_MIN} characters`} show={showPw} onToggle={() => setShowPw(!showPw)} />
                <StrengthMeter password={form.password} />
              </div>
            ) : (
              <div className="sm:col-span-2">
                <label className={labelCls}>User UID *</label>
                <input type="text" className={`${inputCls} font-mono`} value={form.uid} placeholder="e.g. H1o6uxZWGEOTPtWcaKWzQzylf422" onChange={(e) => set({ uid: e.target.value })} />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className={labelCls}>Role *</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { r: ROLES.ADMIN, icon: ShieldCheck, hint: "Manages store content & orders" },
                  { r: ROLES.SUPER, icon: Crown, hint: "Everything + manages admins" },
                ].map(({ r, icon: I, hint }) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => set({ role: r })}
                    aria-pressed={form.role === r}
                    className={`text-left p-3 rounded-xl border cursor-pointer transition-colors ${
                      form.role === r ? "bg-amber-400/10 border-amber-300/50" : "bg-white/[0.02] border-white/10 hover:border-white/20"
                    }`}
                  >
                    <span className={`flex items-center gap-1.5 text-xs font-mono ${form.role === r ? "text-amber-100" : "text-white/75"}`}>
                      <I className="w-3.5 h-3.5" /> {r}
                    </span>
                    <span className="block text-[10px] text-white/40 mt-1 leading-snug">{hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {mode === "new" && (
            <label className="flex items-center gap-2.5 text-[11px] font-mono text-white/60 cursor-pointer select-none">
              <input type="checkbox" className="w-4 h-4 accent-amber-400" checked={form.sendSetupEmail} onChange={(e) => set({ sendSetupEmail: e.target.checked })} />
              Also email them a link to set their own password
            </label>
          )}

          <ErrorLine>{error}</ErrorLine>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} disabled={busy} className={ghostBtn}>
              Cancel
            </button>
            <button type="submit" disabled={busy} className="h-9 px-5 rounded-lg bg-white text-black hover:bg-amber-100 text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-wait">
              {busy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
              {busy ? "Adding…" : "Add administrator"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/* ================================================================== */
/*  Set / change password                                              */
/* ================================================================== */
function PasswordModal({ target: liveTarget, currentUid, onClose, notify }) {
  const open = Boolean(liveTarget);
  // Keep showing the last target while the modal animates out
  const lastTarget = useRef(liveTarget);
  if (liveTarget) lastTarget.current = liveTarget;
  const target = liveTarget || lastTarget.current;
  const isSelf = target?.uid === currentUid;
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [signOut, setSignOut] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  useEffect(() => {
    if (open) {
      setCurrent(""); setPw(""); setConfirm(""); setShow(false);
      setSignOut(true); setError(""); setDone(null);
    }
  }, [open, target?.uid]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (isSelf && !current) return setError("Enter your current password.");
    if (pw.length < PASSWORD_MIN) return setError(`New password must be at least ${PASSWORD_MIN} characters.`);
    if (pw !== confirm) return setError("The two passwords don't match.");
    if (isSelf && pw === current) return setError("The new password must be different from the current one.");

    setBusy(true);
    try {
      if (isSelf) await changeOwnPassword(current, pw);
      else await setAdminPassword({ uid: target.uid, password: pw, signOutEverywhere: signOut });
      setDone({ password: isSelf ? "" : pw });
      notify(isSelf ? "Your password was changed." : `Password updated for ${target.email}.`);
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const name = target ? target.displayName || target.email : "";

  return (
    <Modal open={open} onClose={onClose} busy={busy} icon={Lock} title={done ? "Password updated" : isSelf ? "Change my password" : "Set new password"} subtitle={target?.email}>
      {done ? (
        <div className="space-y-5">
          <SecretReveal
            email={isSelf ? "Your password has been changed." : `${name} can now sign in with the new password.`}
            password={done.password}
            note={
              isSelf
                ? "Use it the next time you sign in. Your 2FA stays the same."
                : `Share it privately — it won't be shown again.${signOut ? " They've been signed out of other devices." : ""} Their 2FA stays the same.`
            }
          />
          <div className="flex justify-end">
            <button type="button" onClick={onClose} className="h-9 px-5 rounded-lg bg-white text-black hover:bg-amber-100 text-[11px] font-mono font-semibold uppercase tracking-wider cursor-pointer">
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          {isSelf && (
            <div>
              <label className={labelCls}>Current password *</label>
              <PasswordInput value={current} onChange={setCurrent} autoComplete="current-password" placeholder="Your current password" show={show} onToggle={() => setShow(!show)} autoFocus />
            </div>
          )}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className={labelInline}>New password *</label>
              <button type="button" onClick={() => { const g = generatePassword(); setPw(g); setConfirm(g); setShow(true); }} className="text-[10px] font-mono uppercase tracking-wider text-amber-300 hover:text-amber-200 inline-flex items-center gap-1 cursor-pointer">
                <KeyRound className="w-3 h-3" /> Generate
              </button>
            </div>
            <PasswordInput value={pw} onChange={setPw} placeholder={`Min. ${PASSWORD_MIN} characters`} show={show} onToggle={() => setShow(!show)} autoFocus={!isSelf} />
            <StrengthMeter password={pw} />
          </div>
          <div>
            <label className={labelCls}>Confirm new password *</label>
            <PasswordInput value={confirm} onChange={setConfirm} placeholder="Type it again" show={show} onToggle={() => setShow(!show)} />
            {confirm && pw !== confirm && <p className="text-[10px] font-mono text-red-300/80 mt-1.5">Passwords don't match</p>}
          </div>

          {!isSelf && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white/[0.02] border border-white/[0.07] cursor-pointer select-none">
              <input type="checkbox" className="w-4 h-4 mt-px accent-amber-400" checked={signOut} onChange={(e) => setSignOut(e.target.checked)} />
              <span>
                <span className="flex items-center gap-1.5 text-xs text-white/80">
                  <LogOut className="w-3.5 h-3.5 text-white/50" /> Sign them out everywhere
                </span>
                <span className="block text-[10px] font-mono text-white/40 mt-1 leading-relaxed">Recommended if the old password may be known to someone else.</span>
              </span>
            </label>
          )}

          <ErrorLine>{error}</ErrorLine>

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} disabled={busy} className={ghostBtn}>
              Cancel
            </button>
            <button type="submit" disabled={busy} className="h-9 px-5 rounded-lg bg-white text-black hover:bg-amber-100 text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-wait">
              {busy ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
              {busy ? "Saving…" : "Update password"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/* ================================================================== */
/*  Row actions menu                                                   */
/* ================================================================== */
function RowMenu({ items }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="More actions"
        className={`w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
          open ? "bg-white/10 border-white/20 text-white" : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white hover:bg-white/[0.08]"
        }`}
      >
        <MoreHorizontal className="w-4 h-4" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute right-0 top-full mt-2 z-30 w-56 p-1.5 rounded-xl bg-[#1d1e23] border border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.6)] origin-top-right"
          >
            {items.map((it, i) =>
              it === "divider" ? (
                <div key={`d${i}`} className="my-1 h-px bg-white/[0.07]" />
              ) : (
                <button
                  key={it.label}
                  type="button"
                  role="menuitem"
                  onClick={() => { setOpen(false); it.onClick(); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs cursor-pointer transition-colors ${
                    it.danger ? "text-red-300 hover:bg-red-500/10" : "text-white/80 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <it.icon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                  {it.label}
                </button>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ================================================================== */
/*  Main screen                                                        */
/* ================================================================== */
const FILTERS = [
  { id: "all", label: "All" },
  { id: ROLES.SUPER, label: "SuperAdmins" },
  { id: ROLES.ADMIN, label: "Admins" },
  { id: "disabled", label: "Disabled" },
];

export default function AdminsManager({ currentUid, requestConfirmation, notify }) {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [pwTarget, setPwTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      setAdmins(await listAdmins());
    } catch (err) {
      setLoadError(friendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const live = admins.filter((a) => a.active !== false);
    return {
      total: admins.length,
      super: live.filter((a) => a.role === ROLES.SUPER).length,
      admin: live.filter((a) => a.role === ROLES.ADMIN).length,
      disabled: admins.length - live.length,
    };
  }, [admins]);
  const superCount = stats.super;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return admins
      .filter((a) => {
        if (filter === "disabled") return a.active === false;
        if (filter !== "all") return a.role === filter && a.active !== false;
        return true;
      })
      .filter((a) => !q || [a.email, a.displayName, a.uid].some((v) => String(v || "").toLowerCase().includes(q)))
      .sort((a, b) => (a.uid === currentUid ? -1 : b.uid === currentUid ? 1 : 0));
  }, [admins, query, filter, currentUid]);

  /* ---------- actions ---------- */
  const changeRole = (a, role) => {
    if (role === a.role) return;
    if (a.role === ROLES.SUPER && role !== ROLES.SUPER && superCount <= 1) return notify("At least one active SuperAdmin is required.");
    requestConfirmation({
      title: "Change Administrator Role",
      message: `Change ${a.email} from ${a.role} to ${role}?${role === ROLES.SUPER ? " SuperAdmins can add, edit and remove other admins and change their passwords." : ""}`,
      confirmText: "Change Role",
      type: "save",
      onConfirm: async () => {
        try {
          await updateAdmin(a.uid, { role });
          notify(`${a.email} is now ${role}.`);
          load();
        } catch (err) {
          notify(friendlyAuthError(err));
        }
      },
    });
  };

  const toggleActive = (a) => {
    const next = a.active === false;
    if (!next && a.role === ROLES.SUPER && superCount <= 1) return notify("At least one active SuperAdmin is required.");
    requestConfirmation({
      title: next ? "Re-enable Administrator" : "Disable Administrator",
      message: next ? `Allow ${a.email} to sign in to the admin panel again?` : `${a.email} will be signed out right away and can't sign in to the admin panel until you enable them again. Their account and data stay. Continue?`,
      confirmText: next ? "Enable" : "Disable",
      type: next ? "save" : "danger",
      onConfirm: async () => {
        try {
          await updateAdmin(a.uid, { active: next });
          notify(`${a.email} ${next ? "enabled" : "disabled"}.`);
          load();
        } catch (err) {
          notify(friendlyAuthError(err));
        }
      },
    });
  };

  const remove = (a) => {
    if (a.role === ROLES.SUPER && superCount <= 1 && a.active !== false) return notify("At least one active SuperAdmin is required.");
    requestConfirmation({
      title: "Remove Administrator Access",
      message: `Remove ${a.email} from administrators? They can no longer open the admin panel. Their login still exists in Firebase Authentication — delete it there too if they should not have an account at all.`,
      confirmText: "Remove Access",
      type: "danger",
      onConfirm: async () => {
        try {
          await revokeAdmin(a.uid);
          notify(`${a.email} removed from administrators.`);
          load();
        } catch (err) {
          notify(friendlyAuthError(err));
        }
      },
    });
  };

  const sendReset = async (a) => {
    try {
      await sendAdminPasswordEmail(a.email);
      notify(`Password reset link sent to ${a.email}.`);
    } catch (err) {
      notify(friendlyAuthError(err));
    }
  };

  /* ---------- render ---------- */
  const statTiles = [
    { label: "Total", value: stats.total, icon: Users, tone: "text-white" },
    { label: "SuperAdmins", value: stats.super, icon: Crown, tone: "text-amber-200" },
    { label: "Admins", value: stats.admin, icon: ShieldCheck, tone: "text-white" },
    { label: "Disabled", value: stats.disabled, icon: UserX, tone: stats.disabled ? "text-red-300" : "text-white/40" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-amber-300/80">Access control</span>
          <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1">Administrators</h2>
          <p className="text-xs text-white/45 mt-1.5">Manage who can open this panel, their role, and their password.</p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="h-11 px-5 rounded-full bg-white text-black hover:bg-amber-100 text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer shadow-[0_6px_24px_rgba(255,255,255,0.12)] transition-colors"
        >
          <UserPlus className="w-4 h-4" /> Add administrator
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statTiles.map((s) => (
          <div key={s.label} className="p-4 rounded-2xl bg-[#191a1e]/80 border border-white/[0.08] flex items-center justify-between">
            <div>
              <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-white/40">{s.label}</span>
              <span className={`block text-2xl font-serif mt-1 ${s.tone}`}>{loading && !admins.length ? "–" : s.value}</span>
            </div>
            <s.icon className={`w-5 h-5 ${s.tone} opacity-50`} />
          </div>
        ))}
      </div>

      {/* List */}
      <div className="rounded-3xl bg-[#191a1e]/90 border border-white/10">
        {/* Toolbar */}
        <div className="flex flex-col md:flex-row md:items-center gap-3 p-4 sm:p-5 border-b border-white/[0.07]">
          <div className="flex items-center gap-2 flex-1 md:max-w-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email or UID"
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300/80"
              />
            </div>
            <button type="button" onClick={load} className="w-10 h-10 shrink-0 rounded-xl border border-white/10 bg-white/[0.03] text-white/50 hover:text-white hover:bg-white/[0.08] flex items-center justify-center cursor-pointer" title="Refresh" aria-label="Refresh">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
          <div className="grid grid-cols-4 md:flex md:ml-auto p-1 rounded-xl bg-black/30 border border-white/[0.08]">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={`h-8 px-1 md:px-3 rounded-lg text-[10.5px] md:text-[11px] font-mono whitespace-nowrap cursor-pointer transition-colors ${
                  filter === f.id ? "bg-white/10 text-white" : "text-white/45 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Column headings (desktop) */}
        <div className="hidden lg:grid grid-cols-[minmax(0,1fr)_160px_124px_110px_164px] gap-4 px-6 py-3 text-[10px] font-mono uppercase tracking-[0.18em] text-white/35 border-b border-white/[0.05]">
          <span>Administrator</span>
          <span>Role</span>
          <span>Status</span>
          <span>Added</span>
          <span className="text-right">Actions</span>
        </div>

        {loadError ? (
          <div className="p-6"><ErrorLine>{loadError}</ErrorLine></div>
        ) : loading && admins.length === 0 ? (
          <ul className="divide-y divide-white/[0.05]" aria-busy="true">
            {[0, 1].map((i) => (
              <li key={i} className="px-6 py-5 flex items-center gap-4 animate-pulse">
                <div className="w-11 h-11 rounded-full bg-white/[0.06]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-40 rounded bg-white/[0.06]" />
                  <div className="h-2.5 w-56 rounded bg-white/[0.04]" />
                </div>
              </li>
            ))}
          </ul>
        ) : visible.length === 0 ? (
          <div className="py-14 text-center">
            <Users className="w-8 h-8 mx-auto text-white/15" />
            <p className="text-sm text-white/60 mt-3">No administrators match</p>
            <button type="button" onClick={() => { setQuery(""); setFilter("all"); }} className="text-[11px] font-mono text-amber-300 hover:text-amber-200 mt-2 cursor-pointer">
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {visible.map((a) => {
              const isMe = a.uid === currentUid;
              const inactive = a.active === false;
              const isSuper = a.role === ROLES.SUPER;
              const menuItems = isMe
                ? [{ label: "Email me a reset link", icon: Mail, onClick: () => sendReset(a) }]
                : [
                    { label: "Email a reset link", icon: Mail, onClick: () => sendReset(a) },
                    { label: inactive ? "Enable access" : "Disable access", icon: inactive ? CircleCheck : Ban, onClick: () => toggleActive(a) },
                    "divider",
                    { label: "Remove administrator", icon: Trash2, danger: true, onClick: () => remove(a) },
                  ];

              return (
                <li
                  key={a.uid}
                  className={`group px-4 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_160px_124px_110px_164px] gap-3 lg:gap-4 lg:items-center transition-colors hover:bg-white/[0.015] ${
                    isMe ? "bg-amber-400/[0.025]" : ""
                  }`}
                >
                  {/* Identity */}
                  <div className={`flex items-center gap-3.5 min-w-0 ${inactive ? "opacity-50" : ""}`}>
                    <div
                      className={`relative w-11 h-11 shrink-0 rounded-full flex items-center justify-center font-serif text-sm ${
                        isSuper ? "bg-gradient-to-br from-amber-300/25 to-amber-600/10 text-amber-100 ring-1 ring-amber-300/40" : "bg-white/[0.05] text-white/80 ring-1 ring-white/10"
                      }`}
                    >
                      {initials(a)}
                      {isSuper && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#191a1e] flex items-center justify-center">
                          <Crown className="w-2.5 h-2.5 text-amber-300" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm text-white truncate">{a.displayName || a.email.split("@")[0]}</span>
                        {isMe && <span className="shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-mono uppercase tracking-wider bg-amber-300/15 text-amber-200 border border-amber-300/25">You</span>}
                      </div>
                      <span className="block text-[11px] font-mono text-white/50 truncate">{a.email}</span>
                      <span className="flex items-center gap-1.5 text-[10px] font-mono text-white/25 mt-0.5 min-w-0">
                        <span className="truncate" title={a.uid}>UID {a.uid}</span>
                        <CopyButton value={a.uid} label="Copy UID" className="shrink-0 text-white/30 hover:text-white/70 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100" />
                      </span>
                    </div>
                  </div>

                  {/* Role / status / date: inline chips on mobile, columns on desktop */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-[58px] lg:pl-0 lg:contents">
                    <div>
                      {isMe ? (
                        <RoleBadge role={a.role} />
                      ) : (
                        <div className="relative w-[150px]">
                          <select
                            value={ROLE_OPTIONS.includes(a.role) ? a.role : ""}
                            onChange={(e) => changeRole(a, e.target.value)}
                            aria-label={`Role for ${a.email}`}
                            className={`appearance-none w-full h-9 pl-3 pr-8 rounded-lg border text-[11px] font-mono outline-none focus:border-amber-300 cursor-pointer ${
                              isSuper ? "bg-amber-400/[0.08] border-amber-300/30 text-amber-100" : "bg-[#222328] border-white/10 text-white/85"
                            }`}
                          >
                            {!ROLE_OPTIONS.includes(a.role) && <option value="">Unknown role</option>}
                            {ROLE_OPTIONS.map((r) => (
                              <option key={r} value={r} className="bg-[#222328] text-white">
                                {r}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40 pointer-events-none" />
                        </div>
                      )}
                    </div>
                    <div>
                      {isMe ? <StatusPill active={!inactive} /> : <StatusSwitch active={!inactive} onToggle={() => toggleActive(a)} email={a.email} />}
                    </div>
                    <div className="text-[11px] font-mono text-white/40">
                      <span className="lg:hidden text-white/25">Added </span>
                      {formatDate(a.createdAt)}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pl-[58px] lg:pl-0 lg:justify-end">
                    <button type="button" onClick={() => setPwTarget(a)} className={ghostBtn} title={isMe ? "Change my password" : "Set a new password"}>
                      <KeyRound className="w-3.5 h-3.5 text-amber-300/90" />
                      {isMe ? "My password" : "Password"}
                    </button>
                    <RowMenu items={menuItems} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <AddAdminModal open={addOpen} onClose={() => setAddOpen(false)} admins={admins} onAdded={load} notify={notify} />
      <PasswordModal target={pwTarget} currentUid={currentUid} onClose={() => setPwTarget(null)} notify={notify} />
    </div>
  );
}
