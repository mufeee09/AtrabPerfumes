import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Users,
  UserRound,
  UserCheck,
  UserX,
  MailCheck,
  MailWarning,
  Search,
  RefreshCw,
  Download,
  X,
  Mail,
  Phone,
  CalendarDays,
  Clock,
  ShoppingBag,
  Ban,
  CircleCheck,
  Trash2,
  Save,
  History,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  AlertTriangle,
  Info,
  Loader2,
  KeyRound,
  Fingerprint,
  ShieldAlert,
} from "lucide-react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../../firebase/config";
import {
  customerAuthInfo,
  updateCustomer,
  setCustomerActive,
  updateCustomerEmail,
  deleteCustomer,
  sendCustomerPasswordEmail,
  friendlyAuthError,
} from "../adminAccess";
import { inputCls, labelCls, ghostBtn, CopyButton, Modal, ErrorLine } from "./AdminsManager";

/* ================================================================== */
/*  Helpers                                                            */
/* ================================================================== */
const PAGE_SIZE = 20;
const NAME_RE = /^[\p{L}][\p{L} .'-]{1,79}$/u;
const PHONE_RE = /^[6-9][0-9]{9}$/;

const toDate = (v) => {
  if (!v) return null;
  if (typeof v.toDate === "function") return v.toDate();
  if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const ms = (v) => toDate(v)?.getTime() || 0;
const fmtDate = (v) => toDate(v)?.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) || "—";
const fmtDateTime = (v) =>
  toDate(v)?.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) || "—";

function timeAgo(v) {
  const d = toDate(v);
  if (!d) return "Never";
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "Just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return fmtDate(d);
}

/** Old profiles may hold "+91 98765 43210" — show/edit them as 10 digits */
const tenDigits = (p) => {
  let d = String(p || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
};
const fmtPhone = (p) => {
  const d = tenDigits(p);
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : p || "—";
};

const inr = (n) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const orderAmount = (o) => Number(o.totalAmount ?? o.amount ?? 0) || 0;

const initials = (c) => {
  const parts = String(c.name || c.email || "?").trim().split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || "?") + (c.name && parts[1] ? parts[1][0] : "")).toUpperCase();
};

const AUDIT_LABELS = {
  "profile-update": "Profile edited",
  "change-email": "Sign-in email changed",
  deactivate: "Account deactivated",
  reactivate: "Account reactivated",
  anonymize: "Account deleted (orders kept, personal data removed)",
  delete: "Account deleted",
};

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/* ================================================================== */
/*  Small UI pieces                                                    */
/* ================================================================== */
function StatusBadge({ status }) {
  const map = {
    active: { cls: "text-emerald-300/90", dot: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]", label: "Active" },
    inactive: { cls: "text-red-300/90", dot: "bg-red-400", label: "Inactive" },
    deleted: { cls: "text-white/35", dot: "bg-white/25", label: "Deleted" },
  };
  const s = map[status] || map.active;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-mono ${s.cls}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} /> {s.label}
    </span>
  );
}

function VerifiedBadge({ verified, compact = false }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-200 border border-emerald-400/25" title="Email verified">
      <MailCheck className="w-3 h-3" /> {compact ? "" : "Verified"}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 h-6 px-2 rounded-full text-[10px] font-mono bg-amber-500/10 text-amber-200 border border-amber-400/25" title="Email not verified — can't check out">
      <MailWarning className="w-3 h-3" /> {compact ? "" : "Unverified"}
    </span>
  );
}

function Avatar({ c, size = "w-11 h-11 text-sm" }) {
  const deleted = c.status === "deleted";
  return (
    <div
      className={`${size} shrink-0 rounded-full flex items-center justify-center font-serif ring-1 ${
        deleted ? "bg-white/[0.03] text-white/25 ring-white/[0.06]" : "bg-gradient-to-br from-white/[0.09] to-white/[0.02] text-white/85 ring-white/10"
      }`}
    >
      {deleted ? <UserX className="w-4 h-4" /> : initials(c)}
    </div>
  );
}

function ActiveSwitch({ active, onToggle, busy, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={label}
      disabled={busy}
      onClick={onToggle}
      title={active ? "Deactivate — they're signed out and can't sign in or order" : "Reactivate this customer"}
      className="group/sw inline-flex items-center gap-2.5 cursor-pointer disabled:cursor-wait"
    >
      <span
        className={`relative w-9 h-5 rounded-full border transition-colors ${
          active ? "bg-emerald-500/25 border-emerald-400/40" : "bg-white/[0.06] border-white/15 group-hover/sw:border-white/25"
        }`}
      >
        {busy ? (
          <Loader2 className="absolute inset-0 m-auto w-3 h-3 animate-spin text-white/70" />
        ) : (
          <span
            className={`absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full transition-all duration-200 ${
              active ? "left-[18px] bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.6)]" : "left-[2px] bg-white/45"
            }`}
          />
        )}
      </span>
      <span className={`text-[11px] font-mono ${active ? "text-emerald-300/90" : "text-red-300/90"}`}>{active ? "Active" : "Inactive"}</span>
    </button>
  );
}

function Notice({ tone = "info", children }) {
  const styles = {
    info: "bg-sky-500/[0.06] border-sky-400/20 text-sky-100/80",
    warn: "bg-amber-500/[0.07] border-amber-400/25 text-amber-100/85",
    danger: "bg-red-500/[0.07] border-red-500/25 text-red-200/90",
  };
  const Icon = tone === "info" ? Info : tone === "warn" ? AlertTriangle : ShieldAlert;
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[12px] leading-relaxed ${styles[tone]}`}>
      <Icon className="w-4 h-4 shrink-0 mt-px opacity-80" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const InfoRow = ({ icon: Icon, label, children }) => (
  <div className="flex items-start gap-3 py-2.5">
    <Icon className="w-4 h-4 text-white/30 mt-0.5 shrink-0" />
    <div className="min-w-0 flex-1">
      <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-white/35">{label}</span>
      <div className="text-[13px] text-white/85 mt-0.5 [overflow-wrap:anywhere]">{children}</div>
    </div>
  </div>
);

/* ================================================================== */
/*  Change Email (SuperAdmin)                                          */
/* ================================================================== */
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function ChangeCustomerEmailModal({ customer, onClose, onEmailChanged, notify }) {
  const [newEmail, setNewEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setNewEmail("");
    setError("");
    setBusy(false);
  }, [customer?.uid]);

  if (!customer) return <Modal open={false} onClose={onClose} title="" />;

  const clean = newEmail.trim().toLowerCase();
  const current = String(customer.email || "").trim().toLowerCase();
  const isValid = EMAIL_RE.test(clean) && clean !== current;

  const submit = async (e) => {
    e.preventDefault();
    if (!isValid || busy) return;
    setBusy(true);
    setError("");
    try {
      await updateCustomerEmail(customer.uid, clean);
      notify(`Customer sign-in email updated to ${clean}.`);
      onEmailChanged(customer.uid, clean);
      onClose();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={Boolean(customer)}
      onClose={onClose}
      busy={busy}
      icon={Mail}
      title="Change customer sign-in email"
      subtitle={customer.name ? `${customer.name} (${customer.email})` : customer.email}
    >
      <form onSubmit={submit} className="space-y-5">
        <Notice tone="warn">
          <strong>Important security note:</strong> Changing their email will update their sign-in credentials in both Authentication and their profile. Their active sessions will be revoked and they must use this new email to log in.
        </Notice>

        <div>
          <label className={labelCls}>Current email</label>
          <input
            type="email"
            readOnly
            disabled
            value={customer.email || ""}
            className={`${inputCls} opacity-60 cursor-not-allowed`}
          />
        </div>

        <div>
          <label className={labelCls} htmlFor="new-customer-email">
            New sign-in email address
          </label>
          <input
            id="new-customer-email"
            type="email"
            className={inputCls}
            value={newEmail}
            onChange={(e) => {
              setNewEmail(e.target.value);
              if (error) setError("");
            }}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="customer@example.com"
            autoFocus
          />
          {clean && clean === current && (
            <p className="mt-1.5 text-[11px] text-amber-300">New email must be different from current email.</p>
          )}
        </div>

        <ErrorLine>{error}</ErrorLine>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className={`${ghostBtn} h-10 justify-center`}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isValid || busy}
            className="h-10 px-5 rounded-lg bg-amber-400 text-black hover:bg-amber-300 disabled:bg-white/10 disabled:text-white/35 text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {busy ? "Updating…" : "Update email"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ================================================================== */
/*  Delete (SuperAdmin) — type the email to confirm                    */
/* ================================================================== */
function DeleteCustomerModal({ customer, orderCount, onClose, onDeleted, notify }) {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setTyped("");
    setError("");
    setBusy(false);
  }, [customer?.uid]);

  if (!customer) return <Modal open={false} onClose={onClose} title="" />;
  const matches = typed.trim().toLowerCase() === String(customer.email || "").toLowerCase();

  const submit = async (e) => {
    e.preventDefault();
    if (!matches || busy) return;
    setBusy(true);
    setError("");
    try {
      const { result } = await deleteCustomer(customer.uid, typed.trim());
      notify(result === "anonymized" ? `${customer.email} deleted — orders kept anonymously.` : `${customer.email} deleted permanently.`);
      onDeleted(customer.uid, result);
      onClose();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={Boolean(customer)} onClose={onClose} busy={busy} icon={Trash2} title="Delete customer account" subtitle={customer.email}>
      <form onSubmit={submit} className="space-y-5">
        <Notice tone="danger">
          <strong className="text-red-100">This can't be undone.</strong> Their login is removed and they're signed out everywhere. The same email can
          register again later as a brand-new account.
        </Notice>
        {orderCount > 0 ? (
          <Notice tone="warn">
            They have <strong>{orderCount}</strong> order{orderCount === 1 ? "" : "s"}. Orders are kept for your records, but the customer's name,
            email and phone are removed from their profile (it shows as “Deleted customer”).
          </Notice>
        ) : (
          <Notice>No orders — the profile is deleted completely.</Notice>
        )}
        <div>
          <label className={labelCls} htmlFor="del-confirm">
            Type <span className="text-white/80 normal-case tracking-normal">{customer.email}</span> to confirm
          </label>
          <input
            id="del-confirm"
            className={inputCls}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={customer.email}
            autoFocus
          />
        </div>
        <ErrorLine>{error}</ErrorLine>
        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
          <button type="button" onClick={onClose} disabled={busy} className={`${ghostBtn} h-10 justify-center`}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={!matches || busy}
            className="h-10 px-5 rounded-lg bg-red-500/90 hover:bg-red-500 disabled:bg-red-500/25 disabled:text-white/40 text-white text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            {busy ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ================================================================== */
/*  Customer detail drawer                                             */
/* ================================================================== */
function CustomerDrawer({ customer, login, orders, isSuperAdmin, busy, onClose, onToggleActive, onAskChangeEmail, onAskDelete, onSaved, notify, apiError, layout = "drawer" }) {
  const isPage = layout === "page";
  const [form, setForm] = useState({ name: "", phone: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [audit, setAudit] = useState({ loading: false, items: [], error: "" });
  const [auditKey, setAuditKey] = useState(0);

  const uid = customer?.uid;
  useEffect(() => {
    if (!customer) return;
    setForm({ name: customer.name || "", phone: tenDigits(customer.phone) });
    setErrors({});
    setSaveError("");
  }, [uid, customer?.name, customer?.phone]); // eslint-disable-line react-hooks/exhaustive-deps

  // Activity log (single-field query → no composite index needed; sorted here)
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    setAudit((a) => ({ ...a, loading: true, error: "" }));
    getDocs(query(collection(db, "customer_audit"), where("customerUid", "==", uid)))
      .then((snap) => {
        if (cancelled) return;
        const items = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.at) - ms(a.at));
        setAudit({ loading: false, items, error: "" });
      })
      .catch((err) => {
        if (cancelled) return;
        setAudit({
          loading: false,
          items: [],
          error: err?.code === "permission-denied" ? "Publish the latest firestore.rules to see the activity log." : "Couldn't load activity.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [uid, auditKey, customer?.email]);

  useEffect(() => {
    if (!customer) return;
    // Escape goes back in both layouts; only the drawer locks page scrolling
    const onKey = (e) => e.key === "Escape" && !saving && !document.querySelector('[role="dialog"][aria-label="Delete customer account"]') && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    if (!isPage) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [Boolean(customer), saving, isPage]); // eslint-disable-line react-hooks/exhaustive-deps

  const c = customer;
  const deleted = c?.status === "deleted";
  const active = c?.status !== "inactive" && !deleted;
  const verified = login?.emailVerified ?? c?.emailVerified;
  const dirty = c && (form.name.trim() !== (c.name || "") || form.phone !== tenDigits(c.phone));
  const spent = orders.reduce((s, o) => s + orderAmount(o), 0);

  const save = async (e) => {
    e.preventDefault();
    if (!dirty || saving) return;
    const name = form.name.trim().replace(/\s+/g, " ");
    const next = {
      name: !name ? "Enter the customer's name." : !NAME_RE.test(name) ? "Use 2–80 letters (spaces, . ' - allowed)." : "",
      phone: !form.phone ? "" : form.phone.length !== 10 ? "Mobile number must be exactly 10 digits." : !PHONE_RE.test(form.phone) ? "Must start with 6, 7, 8 or 9." : "",
    };
    setErrors(next);
    if (next.name || next.phone) return;
    setSaving(true);
    setSaveError("");
    try {
      await updateCustomer(c.uid, { name, phone: form.phone });
      onSaved(c.uid, { name, phone: form.phone });
      notify(`${name}'s profile updated.`);
      setAuditKey((k) => k + 1);
    } catch (err) {
      setSaveError(friendlyAuthError(err));
    } finally {
      setSaving(false);
    }
  };

  const sendReset = async () => {
    setResetBusy(true);
    try {
      await sendCustomerPasswordEmail(c.email);
      notify(`Password reset link sent to ${c.email}.`);
    } catch (err) {
      notify(friendlyAuthError(err));
    } finally {
      setResetBusy(false);
    }
  };

  const noticesEl = c && (
    <>
              {deleted && (
                <Notice>
                  This account was deleted{c.deletedAt ? ` on ${fmtDate(c.deletedAt)}` : ""}. Its orders are kept, but personal details were removed.
                </Notice>
              )}
              {!deleted && c.status === "inactive" && (
                <Notice tone="warn">
                  Deactivated{c.deactivatedAt ? ` on ${fmtDate(c.deactivatedAt)}` : ""}. They can't sign in, check out or see their account until you
                  reactivate them.
                </Notice>
              )}
              {!deleted && login?.missing && (
                <Notice tone="danger">This profile has no Firebase login anymore (it may have been removed in the Firebase console).</Notice>
              )}
              {!deleted && login && !login.missing && login.disabled && c.status === "active" && (
                <Notice tone="warn">Their Firebase login is disabled even though the profile is active. Toggle Inactive → Active to fix it.</Notice>
              )}
    </>
  );

  if (isPage) {
    if (!c) return null;
    const card = "rounded-3xl bg-[#191a1e]/90 border border-white/10";
    const h4 = "text-[11px] font-mono uppercase tracking-[0.18em] text-white/40 mb-4 flex items-center gap-2";
    const lastSignIn = login && !login.missing ? timeAgo(login.lastSignInTime) : apiError ? "Unavailable" : "—";
    return (
      <div className="space-y-6" role="region" aria-label={`Customer ${c.name || c.email}`}>
        {/* Back */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="group inline-flex items-center gap-2 h-10 pl-3 pr-4 rounded-full border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-white/75 hover:text-white text-[11px] font-mono uppercase tracking-wider cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" /> All customers
          </button>
          <span className="text-[11px] font-mono text-white/30">
            Customers <span className="text-white/20 mx-1.5">/</span> <span className="text-white/60">{c.name || "Customer"}</span>
          </span>
        </div>

        {/* Hero */}
        <div className={`${card} p-7 relative overflow-hidden`}>
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-amber-300/[0.05] blur-3xl" />
          <div className="relative flex items-center gap-6">
            <Avatar c={c} size="w-20 h-20 text-2xl" />
            <div className="min-w-0 flex-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-amber-300/80">Customer profile</span>
              <h2 className="font-serif text-3xl text-white leading-tight truncate mt-1">{c.name || "Unnamed customer"}</h2>
              <p className="text-[13px] font-mono text-white/50 truncate mt-1">{c.email || "Personal data removed"}</p>
              <div className="flex flex-wrap items-center gap-3 mt-3">
                <StatusBadge status={c.status} />
                {!deleted && <VerifiedBadge verified={verified} />}
                <span className="text-[11px] font-mono text-white/35">Joined {fmtDate(c.createdAt || login?.creationTime)}</span>
              </div>
            </div>
          </div>
          <div className="relative grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-white/[0.06]">
              {[
                { label: "Orders", value: orders.length, tone: "text-white" },
                { label: "Total spent", value: inr(spent), tone: "text-amber-100" },
                { label: "Last sign-in", value: lastSignIn, tone: "text-white/85", small: true },
              ].map((s) => (
                <div key={s.label} className="min-w-0 rounded-2xl bg-white/[0.03] border border-white/[0.07] px-4 py-3.5">
                  <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-white/35">{s.label}</span>
                  <span className={`block font-serif mt-1 truncate ${s.small ? "text-lg leading-8" : "text-2xl"} ${s.tone}`}>{s.value}</span>
                </div>
              ))}
          </div>
        </div>

        {noticesEl}

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] gap-6 items-start">
          {/* Main column */}
          <div className="space-y-6 min-w-0">
              {!deleted && (
                <section className={`${card} p-6`}>
                  <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-300/80 mb-4">Edit profile</h4>
                  <form onSubmit={save} noValidate className="space-y-4">
                    <div>
                      <label className={labelCls} htmlFor="c-name">
                        Full name
                      </label>
                      <input
                        id="c-name"
                        className={`${inputCls} ${errors.name ? "border-red-400/60" : ""}`}
                        value={form.name}
                        maxLength={80}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, name: e.target.value }));
                          if (errors.name) setErrors((x) => ({ ...x, name: "" }));
                        }}
                      />
                      {errors.name && <p className="mt-1.5 text-[11px] text-red-300">{errors.name}</p>}
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="c-phone">
                        Mobile number <span className="normal-case tracking-normal text-white/30">· 10 digits, no +91</span>
                      </label>
                      <input
                        id="c-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={16}
                        className={`${inputCls} font-mono tracking-wider ${errors.phone ? "border-red-400/60" : ""}`}
                        value={form.phone}
                        placeholder="9876543210"
                        onChange={(e) => {
                          setForm((f) => ({ ...f, phone: tenDigits(e.target.value) }));
                          if (errors.phone) setErrors((x) => ({ ...x, phone: "" }));
                        }}
                      />
                      {errors.phone && <p className="mt-1.5 text-[11px] text-red-300">{errors.phone}</p>}
                    </div>
                    <p className="text-[11px] text-white/35 leading-relaxed">
                      {isSuperAdmin
                        ? "Email can't be changed here — use “Sign-in email” under Account below to update it."
                        : "Email can't be changed here — it's their sign-in address."}
                    </p>
                    <ErrorLine>{saveError}</ErrorLine>
                    <div className="flex justify-end gap-2">
                      {dirty && (
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ name: c.name || "", phone: tenDigits(c.phone) });
                            setErrors({});
                          }}
                          className={ghostBtn}
                        >
                          Reset
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={!dirty || saving}
                        className="h-9 px-4 rounded-lg bg-white text-black hover:bg-amber-100 disabled:bg-white/10 disabled:text-white/35 text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </form>
                </section>
              )}
            <section className={`${card} p-6`}>
              <h4 className={h4}>
                <ShoppingBag className="w-3.5 h-3.5" /> Orders
              </h4>
              {orders.length === 0 ? (
                <p className="text-[12px] text-white/35 rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center">No orders yet.</p>
              ) : (
                <ul className="rounded-2xl border border-white/[0.08] divide-y divide-white/[0.06]">
                  {orders.map((o) => (
                    <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_120px_100px_100px] gap-4 items-center px-4 py-3.5">
                      <p className="text-[13px] text-white/85 truncate">
                        {(o.items || []).map((i) => i.name).filter(Boolean).join(", ") || `Order ${o.id.slice(0, 8)}`}
                      </p>
                      <span className="text-[11px] font-mono text-white/45">{fmtDate(o.createdAt)}</span>
                      <span className="text-[11px] font-mono text-white/45 capitalize">{o.status || "placed"}</span>
                      <span className="text-[13px] font-mono text-white/85 text-right">{inr(orderAmount(o))}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <div className={`${card} p-6`}>
              <section>
                <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/40 mb-3 flex items-center gap-2">
                  <History className="w-3.5 h-3.5" /> Admin activity
                </h4>
                {audit.loading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-10 rounded-xl bg-white/[0.04]" />
                    <div className="h-10 rounded-xl bg-white/[0.03]" />
                  </div>
                ) : audit.error ? (
                  <p className="text-[12px] text-white/40">{audit.error}</p>
                ) : audit.items.length === 0 ? (
                  <p className="text-[12px] text-white/35">No admin changes yet.</p>
                ) : (
                  <ol className="relative border-l border-white/10 ml-1.5 space-y-4">
                    {audit.items.slice(0, 20).map((a) => (
                      <li key={a.id} className="pl-4 relative">
                        <span
                          className={`absolute -left-[4.5px] top-1.5 w-2 h-2 rounded-full ${
                            a.action === "deactivate" || a.action === "delete" || a.action === "anonymize"
                              ? "bg-red-400"
                              : a.action === "reactivate"
                              ? "bg-emerald-400"
                              : "bg-amber-300"
                          }`}
                        />
                        <p className="text-[12px] text-white/85">
                          {AUDIT_LABELS[a.action] || a.action}
                          {a.action === "profile-update" && a.meta?.fields?.length ? ` · ${a.meta.fields.join(" & ")}` : ""}
                          {a.action === "change-email" && a.meta?.newEmail ? ` · to ${a.meta.newEmail}` : ""}
                        </p>
                        <p className="text-[10px] font-mono text-white/35 mt-0.5">
                          {fmtDateTime(a.at)} · {a.adminEmail || "admin"}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </div>

          {/* Side column (above the main column, side by side, on smaller laptops) */}
          <div className="min-w-0 order-first xl:order-none grid grid-cols-2 xl:grid-cols-1 gap-6 items-start">
            <section className={`${card} px-6 py-5`}>
              <h4 className={`${h4} !mb-1`}>Details</h4>
                <div className="mt-3 divide-y divide-white/[0.05]">
                  <InfoRow icon={Phone} label="Mobile">
                    {c.phone ? fmtPhone(c.phone) : <span className="text-white/35">Not added</span>}
                  </InfoRow>
                  <InfoRow icon={CalendarDays} label="Registered">
                    {fmtDateTime(c.createdAt || login?.creationTime)}
                  </InfoRow>
                  <InfoRow icon={Clock} label="Last sign-in">
                    {login && !login.missing ? (
                      <span title={fmtDateTime(login.lastSignInTime)}>{timeAgo(login.lastSignInTime)}</span>
                    ) : (
                      <span className="text-white/35">{apiError ? "Unavailable" : "—"}</span>
                    )}
                  </InfoRow>
                  <InfoRow icon={Fingerprint} label="Customer ID">
                    <span className="inline-flex items-center gap-2 font-mono text-[12px] text-white/60">
                      {c.uid}
                      <CopyButton value={c.uid} label="Copy customer ID" className="text-white/35 hover:text-white" />
                    </span>
                  </InfoRow>
                </div>
            </section>
            {!deleted && <div className={`${card} p-6`}>
              {!deleted && (
                <section>
                  <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/40 mb-3">Account</h4>
                  <div className="rounded-2xl border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
                    <div className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="text-[13px] text-white">Account access</p>
                        <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">
                          {active ? "Turn off to sign them out and block sign-in & checkout." : "Turn on to let them sign in and order again."}
                        </p>
                      </div>
                      <ActiveSwitch active={active} busy={busy} onToggle={() => onToggleActive(c)} label={`${active ? "Deactivate" : "Reactivate"} ${c.email}`} />
                    </div>
                    <div className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="text-[13px] text-white">Password</p>
                        <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">Email them a secure link to set a new password.</p>
                      </div>
                      <button type="button" onClick={sendReset} disabled={resetBusy || !active} className={`${ghostBtn} shrink-0 disabled:opacity-40 disabled:cursor-not-allowed`}>
                        {resetBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5 text-amber-300/90" />}
                        Send link
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="text-[13px] text-white">Sign-in email</p>
                        <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed truncate">{c.email}</p>
                      </div>
                      {isSuperAdmin ? (
                        <button
                          type="button"
                          onClick={() => onAskChangeEmail(c)}
                          disabled={!active}
                          className={`${ghostBtn} shrink-0 disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                          <Mail className="w-3.5 h-3.5 text-amber-300/90" />
                          Change email
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-white/30 shrink-0">SuperAdmin only</span>
                      )}
                    </div>
                    {isSuperAdmin && (
                      <div className="flex items-center justify-between gap-4 p-4 bg-red-500/[0.03]">
                        <div className="min-w-0">
                          <p className="text-[13px] text-red-200">Delete account</p>
                          <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">Permanently remove their login and personal data.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAskDelete(c)}
                          className="h-9 px-3 shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-200 text-[11px] font-mono inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                  {!isSuperAdmin && <p className="text-[11px] text-white/30 mt-2">Only a SuperAdmin can delete customer accounts.</p>}
                </section>
              )}
            </div>}
          </div>
        </div>
      </div>
    );
  }

  return createPortal(
    <AnimatePresence>
      {c && (
        <motion.div key="drawer" className="fixed inset-0 z-[9990] flex justify-end items-end sm:items-stretch" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <div className="absolute inset-0 bg-black/70" onClick={() => !saving && onClose()} />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`Customer ${c.name || c.email}`}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full sm:max-w-[460px] h-[100dvh] bg-[#16171b] border-l border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.7)] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-start gap-3.5 px-5 sm:px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-5 border-b border-white/[0.07]">
              <Avatar c={c} size="w-12 h-12 text-base" />
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-xl text-white leading-tight truncate">{c.name || "Unnamed customer"}</h3>
                <p className="text-[12px] font-mono text-white/50 truncate mt-0.5">{c.email || "Personal data removed"}</p>
                <div className="flex flex-wrap items-center gap-2.5 mt-2.5">
                  <StatusBadge status={c.status} />
                  {!deleted && <VerifiedBadge verified={verified} />}
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 -mr-1.5 rounded-lg flex items-center justify-center text-white/45 hover:text-white hover:bg-white/5 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5 space-y-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {noticesEl}

              {/* Overview */}
              <section>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-3.5">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-white/35">Orders</span>
                    <span className="block font-serif text-2xl text-white mt-1">{orders.length}</span>
                  </div>
                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] p-3.5">
                    <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-white/35">Total spent</span>
                    <span className="block font-serif text-2xl text-amber-100 mt-1">{inr(spent)}</span>
                  </div>
                </div>
                <div className="mt-3 divide-y divide-white/[0.05]">
                  <InfoRow icon={Phone} label="Mobile">
                    {c.phone ? fmtPhone(c.phone) : <span className="text-white/35">Not added</span>}
                  </InfoRow>
                  <InfoRow icon={CalendarDays} label="Registered">
                    {fmtDateTime(c.createdAt || login?.creationTime)}
                  </InfoRow>
                  <InfoRow icon={Clock} label="Last sign-in">
                    {login && !login.missing ? (
                      <span title={fmtDateTime(login.lastSignInTime)}>{timeAgo(login.lastSignInTime)}</span>
                    ) : (
                      <span className="text-white/35">{apiError ? "Unavailable" : "—"}</span>
                    )}
                  </InfoRow>
                  <InfoRow icon={Fingerprint} label="Customer ID">
                    <span className="inline-flex items-center gap-2 font-mono text-[12px] text-white/60">
                      {c.uid}
                      <CopyButton value={c.uid} label="Copy customer ID" className="text-white/35 hover:text-white" />
                    </span>
                  </InfoRow>
                </div>
              </section>

              {/* Edit */}
              {!deleted && (
                <section className="rounded-2xl bg-[#1b1c21] border border-white/[0.08] p-4 sm:p-5">
                  <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-amber-300/80 mb-4">Edit profile</h4>
                  <form onSubmit={save} noValidate className="space-y-4">
                    <div>
                      <label className={labelCls} htmlFor="c-name">
                        Full name
                      </label>
                      <input
                        id="c-name"
                        className={`${inputCls} ${errors.name ? "border-red-400/60" : ""}`}
                        value={form.name}
                        maxLength={80}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, name: e.target.value }));
                          if (errors.name) setErrors((x) => ({ ...x, name: "" }));
                        }}
                      />
                      {errors.name && <p className="mt-1.5 text-[11px] text-red-300">{errors.name}</p>}
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="c-phone">
                        Mobile number <span className="normal-case tracking-normal text-white/30">· 10 digits, no +91</span>
                      </label>
                      <input
                        id="c-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={16}
                        className={`${inputCls} font-mono tracking-wider ${errors.phone ? "border-red-400/60" : ""}`}
                        value={form.phone}
                        placeholder="9876543210"
                        onChange={(e) => {
                          setForm((f) => ({ ...f, phone: tenDigits(e.target.value) }));
                          if (errors.phone) setErrors((x) => ({ ...x, phone: "" }));
                        }}
                      />
                      {errors.phone && <p className="mt-1.5 text-[11px] text-red-300">{errors.phone}</p>}
                    </div>
                    <p className="text-[11px] text-white/35 leading-relaxed">
                      {isSuperAdmin
                        ? "Email can't be changed here — use “Sign-in email” under Account below to update it."
                        : "Email can't be changed here — it's their sign-in address."}
                    </p>
                    <ErrorLine>{saveError}</ErrorLine>
                    <div className="flex justify-end gap-2">
                      {dirty && (
                        <button
                          type="button"
                          onClick={() => {
                            setForm({ name: c.name || "", phone: tenDigits(c.phone) });
                            setErrors({});
                          }}
                          className={ghostBtn}
                        >
                          Reset
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={!dirty || saving}
                        className="h-9 px-4 rounded-lg bg-white text-black hover:bg-amber-100 disabled:bg-white/10 disabled:text-white/35 text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        {saving ? "Saving…" : "Save changes"}
                      </button>
                    </div>
                  </form>
                </section>
              )}

              {/* Account actions */}
              {!deleted && (
                <section>
                  <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/40 mb-3">Account</h4>
                  <div className="rounded-2xl border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
                    <div className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="text-[13px] text-white">Account access</p>
                        <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">
                          {active ? "Turn off to sign them out and block sign-in & checkout." : "Turn on to let them sign in and order again."}
                        </p>
                      </div>
                      <ActiveSwitch active={active} busy={busy} onToggle={() => onToggleActive(c)} label={`${active ? "Deactivate" : "Reactivate"} ${c.email}`} />
                    </div>
                    <div className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="text-[13px] text-white">Password</p>
                        <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">Email them a secure link to set a new password.</p>
                      </div>
                      <button type="button" onClick={sendReset} disabled={resetBusy || !active} className={`${ghostBtn} shrink-0 disabled:opacity-40 disabled:cursor-not-allowed`}>
                        {resetBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5 text-amber-300/90" />}
                        Send link
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-4 p-4">
                      <div className="min-w-0">
                        <p className="text-[13px] text-white">Sign-in email</p>
                        <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed truncate">{c.email}</p>
                      </div>
                      {isSuperAdmin ? (
                        <button
                          type="button"
                          onClick={() => onAskChangeEmail(c)}
                          disabled={!active}
                          className={`${ghostBtn} shrink-0 disabled:opacity-40 disabled:cursor-not-allowed`}
                        >
                          <Mail className="w-3.5 h-3.5 text-amber-300/90" />
                          Change email
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-white/30 shrink-0">SuperAdmin only</span>
                      )}
                    </div>
                    {isSuperAdmin && (
                      <div className="flex items-center justify-between gap-4 p-4 bg-red-500/[0.03]">
                        <div className="min-w-0">
                          <p className="text-[13px] text-red-200">Delete account</p>
                          <p className="text-[11px] text-white/40 mt-0.5 leading-relaxed">Permanently remove their login and personal data.</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAskDelete(c)}
                          className="h-9 px-3 shrink-0 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-200 text-[11px] font-mono inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                  {!isSuperAdmin && <p className="text-[11px] text-white/30 mt-2">Only a SuperAdmin can delete customer accounts.</p>}
                </section>
              )}

              {/* Orders */}
              <section>
                <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/40 mb-3">Recent orders</h4>
                {orders.length === 0 ? (
                  <p className="text-[12px] text-white/35 rounded-2xl border border-dashed border-white/10 px-4 py-5 text-center">No orders yet.</p>
                ) : (
                  <ul className="rounded-2xl border border-white/[0.08] divide-y divide-white/[0.06]">
                    {orders.slice(0, 6).map((o) => (
                      <li key={o.id} className="flex items-center gap-3 px-4 py-3">
                        <ShoppingBag className="w-4 h-4 text-amber-300/50 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] text-white/85 truncate">
                            {(o.items || []).map((i) => i.name).filter(Boolean).join(", ") || `Order ${o.id.slice(0, 8)}`}
                          </p>
                          <p className="text-[10px] font-mono text-white/35 mt-0.5">
                            {fmtDate(o.createdAt)} · {o.status || "placed"}
                          </p>
                        </div>
                        <span className="text-[12px] font-mono text-white/80 shrink-0">{inr(orderAmount(o))}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Activity */}
              <section>
                <h4 className="text-[11px] font-mono uppercase tracking-[0.18em] text-white/40 mb-3 flex items-center gap-2">
                  <History className="w-3.5 h-3.5" /> Admin activity
                </h4>
                {audit.loading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-10 rounded-xl bg-white/[0.04]" />
                    <div className="h-10 rounded-xl bg-white/[0.03]" />
                  </div>
                ) : audit.error ? (
                  <p className="text-[12px] text-white/40">{audit.error}</p>
                ) : audit.items.length === 0 ? (
                  <p className="text-[12px] text-white/35">No admin changes yet.</p>
                ) : (
                  <ol className="relative border-l border-white/10 ml-1.5 space-y-4">
                    {audit.items.slice(0, 20).map((a) => (
                      <li key={a.id} className="pl-4 relative">
                        <span
                          className={`absolute -left-[4.5px] top-1.5 w-2 h-2 rounded-full ${
                            a.action === "deactivate" || a.action === "delete" || a.action === "anonymize"
                              ? "bg-red-400"
                              : a.action === "reactivate"
                              ? "bg-emerald-400"
                              : "bg-amber-300"
                          }`}
                        />
                        <p className="text-[12px] text-white/85">
                          {AUDIT_LABELS[a.action] || a.action}
                          {a.action === "profile-update" && a.meta?.fields?.length ? ` · ${a.meta.fields.join(" & ")}` : ""}
                          {a.action === "change-email" && a.meta?.newEmail ? ` · to ${a.meta.newEmail}` : ""}
                        </p>
                        <p className="text-[10px] font-mono text-white/35 mt-0.5">
                          {fmtDateTime(a.at)} · {a.adminEmail || "admin"}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/** Laptop/desktop (≥1024px) opens customers as a full page; smaller screens use the slide-over panel */
function useIsDesktop(query = "(min-width: 1024px)") {
  const get = () => typeof window !== "undefined" && window.matchMedia?.(query).matches;
  const [match, setMatch] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return Boolean(match);
}

/* ================================================================== */
/*  Main screen                                                        */
/* ================================================================== */
const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
  { id: "unverified", label: "Unverified" },
  { id: "deleted", label: "Deleted" },
];
const SORTS = [
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "name", label: "Name A–Z" },
  { id: "name-desc", label: "Name Z–A" },
  { id: "orders", label: "Most orders" },
  { id: "recent-login", label: "Last sign-in" },
];

export default function CustomersManager({ isSuperAdmin, requestConfirmation, notify }) {
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [logins, setLogins] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [apiError, setApiError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [openUid, setOpenUid] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [emailTarget, setEmailTarget] = useState(null);
  const [busyUid, setBusyUid] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const snap = await getDocs(collection(db, "customers"));
      const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
      setCustomers(list);

      // Orders are optional context — the screen still works if they can't be read
      getDocs(collection(db, "orders"))
        .then((os) => setOrders(os.docs.map((d) => ({ id: d.id, ...d.data() })).filter((o) => o.customerUid)))
        .catch(() => setOrders([]));

      // Login details (verified / last sign-in) come from the /api service
      const uids = list.filter((c) => c.status !== "deleted").map((c) => c.uid);
      customerAuthInfo(uids)
        .then((info) => {
          setLogins(info);
          setApiError("");
        })
        .catch((err) => setApiError(friendlyAuthError(err)));
    } catch (err) {
      setLoadError(
        err?.code === "permission-denied"
          ? "Permission denied — publish the latest firestore.rules (customers must be readable by admins)."
          : friendlyAuthError(err)
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const ordersByUid = useMemo(() => {
    const m = {};
    for (const o of orders) (m[o.customerUid] ||= []).push(o);
    for (const k of Object.keys(m)) m[k].sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
    return m;
  }, [orders]);

  const isVerified = useCallback((c) => logins[c.uid]?.emailVerified ?? c.emailVerified === true, [logins]);

  const stats = useMemo(() => {
    const live = customers.filter((c) => c.status !== "deleted");
    return {
      total: live.length,
      active: live.filter((c) => c.status === "active").length,
      inactive: live.filter((c) => c.status === "inactive").length,
      verified: live.filter(isVerified).length,
    };
  }, [customers, isVerified]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    const list = customers.filter((c) => {
      if (filter === "deleted") return c.status === "deleted";
      if (c.status === "deleted") return false;
      if (filter === "active") return c.status === "active";
      if (filter === "inactive") return c.status === "inactive";
      if (filter === "unverified") return !isVerified(c);
      return true;
    });
    const searched = !q
      ? list
      : list.filter(
          (c) =>
            [c.name, c.email, c.uid].some((v) => String(v || "").toLowerCase().includes(q)) ||
            (qDigits.length >= 3 && tenDigits(c.phone).includes(qDigits))
        );
    const name = (c) => String(c.name || c.email || "").toLowerCase();
    const sorters = {
      newest: (a, b) => ms(b.createdAt) - ms(a.createdAt),
      oldest: (a, b) => ms(a.createdAt) - ms(b.createdAt),
      name: (a, b) => name(a).localeCompare(name(b)),
      "name-desc": (a, b) => name(b).localeCompare(name(a)),
      orders: (a, b) => (ordersByUid[b.uid]?.length || 0) - (ordersByUid[a.uid]?.length || 0),
      "recent-login": (a, b) => ms(logins[b.uid]?.lastSignInTime) - ms(logins[a.uid]?.lastSignInTime),
    };
    return [...searched].sort(sorters[sort] || sorters.newest);
  }, [customers, search, filter, sort, isVerified, ordersByUid, logins]);

  useEffect(() => setPage(1), [search, filter, sort]);
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageItems = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const openCustomer = customers.find((c) => c.uid === openUid) || null;
  const isDesktop = useIsDesktop();
  const showPage = isDesktop && Boolean(openCustomer);

  // Full-page view: start at the top, and return to the same spot in the list on "back"
  const listScroll = useRef(0);
  const openDetails = (uid) => {
    listScroll.current = window.scrollY;
    setOpenUid(uid);
  };
  useEffect(() => {
    if (!isDesktop) return;
    if (openUid) window.scrollTo({ top: 0 });
    else requestAnimationFrame(() => window.scrollTo({ top: listScroll.current }));
  }, [openUid, isDesktop]);

  /* ---------- actions ---------- */
  const patchLocal = (uid, patch) => setCustomers((list) => list.map((c) => (c.uid === uid ? { ...c, ...patch } : c)));

  const toggleActive = (c) => {
    const activate = c.status === "inactive";
    const who = c.name || c.email;
    requestConfirmation({
      title: activate ? "Reactivate Customer" : "Deactivate Customer",
      message: activate
        ? `Allow ${who} (${c.email}) to sign in, view their account and place orders again?`
        : `${who} (${c.email}) will be signed out on every device right away and can't sign in or check out until you reactivate them. Their profile and orders stay. Continue?`,
      confirmText: activate ? "Reactivate" : "Deactivate",
      type: activate ? "save" : "danger",
      onConfirm: async () => {
        setBusyUid(c.uid);
        try {
          await setCustomerActive(c.uid, activate);
          patchLocal(c.uid, { status: activate ? "active" : "inactive", deactivatedAt: activate ? null : new Date() });
          setLogins((l) => (l[c.uid] ? { ...l, [c.uid]: { ...l[c.uid], disabled: !activate } } : l));
          notify(`${c.email} ${activate ? "reactivated" : "deactivated"}.`);
        } catch (err) {
          notify(friendlyAuthError(err));
        } finally {
          setBusyUid(null);
        }
      },
    });
  };

  const onDeleted = (uid, result) => {
    if (result === "anonymized") {
      patchLocal(uid, { name: "Deleted customer", email: "", phone: "", status: "deleted", anonymized: true, deletedAt: new Date() });
    } else {
      setCustomers((list) => list.filter((c) => c.uid !== uid));
      setOpenUid(null);
    }
  };

  const exportCsv = () => {
    const header = ["Name", "Email", "Mobile", "Status", "Email verified", "Registered", "Last sign-in", "Orders", "Total spent (INR)", "Customer ID"];
    const rows = visible.map((c) => {
      const os = ordersByUid[c.uid] || [];
      return [
        c.name,
        c.email,
        tenDigits(c.phone),
        c.status,
        isVerified(c) ? "yes" : "no",
        toDate(c.createdAt)?.toISOString() || "",
        toDate(logins[c.uid]?.lastSignInTime)?.toISOString() || "",
        os.length,
        Math.round(os.reduce((s, o) => s + orderAmount(o), 0)),
        c.uid,
      ];
    });
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `atrab-customers-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* ---------- render ---------- */
  const statTiles = [
    { label: "Customers", value: stats.total, icon: Users, tone: "text-white" },
    { label: "Active", value: stats.active, icon: UserCheck, tone: "text-emerald-300" },
    { label: "Inactive", value: stats.inactive, icon: UserX, tone: stats.inactive ? "text-red-300" : "text-white/40" },
    { label: "Verified", value: stats.verified, icon: MailCheck, tone: "text-amber-200", sub: stats.total ? `${Math.round((stats.verified / stats.total) * 100)}%` : "" },
  ];
  const COLS = "lg:grid-cols-[minmax(0,1.6fr)_120px_120px_70px_110px_110px_36px]";

  const detailProps = {
    login: openCustomer ? logins[openCustomer.uid] : null,
    orders: openCustomer ? ordersByUid[openCustomer.uid] || [] : [],
    isSuperAdmin,
    busy: busyUid === openCustomer?.uid,
    apiError,
    onClose: () => setOpenUid(null),
    onToggleActive: toggleActive,
    onAskChangeEmail: (c) => setEmailTarget(c),
    onAskDelete: (c) => setDeleteTarget(c),
    onSaved: patchLocal,
    notify,
  };
  const deleteModal = (
    <DeleteCustomerModal
      customer={deleteTarget}
      orderCount={deleteTarget ? ordersByUid[deleteTarget.uid]?.length || 0 : 0}
      onClose={() => setDeleteTarget(null)}
      onDeleted={onDeleted}
      notify={notify}
    />
  );
  const emailModal = (
    <ChangeCustomerEmailModal
      customer={emailTarget}
      onClose={() => setEmailTarget(null)}
      onEmailChanged={(uid, newEmail) => {
        patchLocal(uid, { email: newEmail, emailVerified: false });
        setLogins((l) => (l[uid] ? { ...l, [uid]: { ...l[uid], emailVerified: false } } : l));
      }}
      notify={notify}
    />
  );

  if (showPage) {
    return (
      <>
        <CustomerDrawer layout="page" customer={openCustomer} {...detailProps} />
        {deleteModal}
        {emailModal}
      </>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-amber-300/80">Clientele</span>
          <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1">Customers</h2>
          <p className="text-xs text-white/45 mt-1.5">Everyone who created a storefront account — edit details, manage access and review activity.</p>
        </div>
        <button type="button" onClick={exportCsv} disabled={!visible.length} className={`${ghostBtn} h-10 px-4 self-start sm:self-auto disabled:opacity-40 disabled:cursor-not-allowed`}>
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statTiles.map((s) => (
          <div key={s.label} className="p-4 rounded-2xl bg-[#191a1e]/80 border border-white/[0.08] flex items-center justify-between">
            <div>
              <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-white/40">{s.label}</span>
              <span className={`block text-2xl font-serif mt-1 ${s.tone}`}>
                {loading && !customers.length ? "–" : s.value}
                {s.sub && !loading && <span className="text-[11px] font-mono text-white/35 ml-1.5">{s.sub}</span>}
              </span>
            </div>
            <s.icon className={`w-5 h-5 ${s.tone} opacity-50`} />
          </div>
        ))}
      </div>

      {apiError && !loadError && (
        <Notice tone="warn">
          <span className="block">Login details (verified status, last sign-in) and account actions are unavailable right now.</span>
          <span className="block text-amber-100/60 mt-1">{apiError}</span>
        </Notice>
      )}

      {/* List */}
      <div className="rounded-3xl bg-[#191a1e]/90 border border-white/10">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 p-4 sm:p-5 border-b border-white/[0.07]">
          <div className="flex flex-col md:flex-row gap-2.5">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email or mobile"
                  aria-label="Search customers"
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300/80"
                />
              </div>
              <button
                type="button"
                onClick={load}
                className="w-10 h-10 shrink-0 rounded-xl border border-white/10 bg-white/[0.03] text-white/50 hover:text-white hover:bg-white/[0.08] flex items-center justify-center cursor-pointer"
                title="Refresh"
                aria-label="Refresh"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
            <div className="relative md:w-44">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort customers"
                className="appearance-none w-full h-10 pl-3.5 pr-9 rounded-xl bg-[#222328] border border-white/10 text-white/85 text-xs font-mono outline-none focus:border-amber-300 cursor-pointer"
              >
                {SORTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40 pointer-events-none" />
            </div>
          </div>
          <div className="flex overflow-x-auto no-scrollbar -mx-1 px-1">
            <div className="flex p-1 rounded-xl bg-black/30 border border-white/[0.08] shrink-0">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={filter === f.id}
                  className={`h-8 px-3 rounded-lg text-[11px] font-mono whitespace-nowrap cursor-pointer transition-colors ${
                    filter === f.id ? "bg-white/10 text-white" : "text-white/45 hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Column headings (desktop) */}
        <div className={`hidden lg:grid ${COLS} gap-4 px-6 py-3 text-[10px] font-mono uppercase tracking-[0.18em] text-white/35 border-b border-white/[0.05]`}>
          <span>Customer</span>
          <span>Mobile</span>
          <span>Status</span>
          <span>Orders</span>
          <span>Registered</span>
          <span>Last sign-in</span>
          <span />
        </div>

        {loadError ? (
          <div className="p-6">
            <ErrorLine>{loadError}</ErrorLine>
          </div>
        ) : loading && customers.length === 0 ? (
          <ul className="divide-y divide-white/[0.05]" aria-busy="true">
            {[0, 1, 2].map((i) => (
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
          <div className="py-14 px-6 text-center">
            <UserRound className="w-8 h-8 mx-auto text-white/15" />
            <p className="text-sm text-white/60 mt-3">{customers.length ? "No customers match" : "No customers yet"}</p>
            {customers.length ? (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="text-[11px] font-mono text-amber-300 hover:text-amber-200 mt-2 cursor-pointer"
              >
                Clear filters
              </button>
            ) : (
              <p className="text-[12px] text-white/35 mt-1.5">Accounts appear here as soon as someone registers on the store.</p>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {pageItems.map((c) => {
              const login = logins[c.uid];
              const deleted = c.status === "deleted";
              const active = c.status !== "inactive" && !deleted;
              const count = ordersByUid[c.uid]?.length || 0;
              const lastSignIn = deleted ? "—" : login ? (login.missing ? "No login" : timeAgo(login.lastSignInTime)) : "—";
              const open = () => openDetails(c.uid);
              const onRowKey = (e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  open();
                }
              };
              // Status control: switch for live accounts, plain badge for deleted ones.
              // Clicks on it never open the customer details.
              const statusControl = deleted ? (
                <StatusBadge status={c.status} />
              ) : (
                <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="inline-flex">
                  <ActiveSwitch
                    active={active}
                    busy={busyUid === c.uid}
                    onToggle={() => toggleActive(c)}
                    label={`${active ? "Deactivate" : "Reactivate"} ${c.email}`}
                  />
                </span>
              );
              return (
                <li key={c.uid}>
                  {/* ---------- Mobile / tablet card ---------- */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={open}
                    onKeyDown={onRowKey}
                    className="lg:hidden w-full text-left px-4 sm:px-6 py-5 cursor-pointer transition-colors hover:bg-white/[0.02] focus-visible:bg-white/[0.03] outline-none"
                  >
                    {/* Identity */}
                    <div className={`flex items-center gap-3.5 min-w-0 ${deleted ? "opacity-60" : ""}`}>
                      <Avatar c={c} />
                      <div className="min-w-0 flex-1">
                        <span className="block text-[15px] text-white truncate">{c.name || "Unnamed customer"}</span>
                        <span className="block text-[11px] font-mono text-white/50 truncate mt-0.5">{c.email || "Personal data removed"}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/25 shrink-0" />
                    </div>

                    {/* Details */}
                    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
                      <div className="min-w-0">
                        <dt className="flex items-center gap-1.5 text-[9.5px] font-mono uppercase tracking-[0.16em] text-white/35">
                          <Phone className="w-3 h-3" /> Mobile
                        </dt>
                        <dd className="mt-1 text-[12px] font-mono text-white/80 truncate">{c.phone ? fmtPhone(c.phone) : "—"}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="flex items-center gap-1.5 text-[9.5px] font-mono uppercase tracking-[0.16em] text-white/35">
                          <ShoppingBag className="w-3 h-3" /> Orders
                        </dt>
                        <dd className="mt-1 text-[12px] font-mono text-white/80">
                          {count} order{count === 1 ? "" : "s"}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="flex items-center gap-1.5 text-[9.5px] font-mono uppercase tracking-[0.16em] text-white/35">
                          <CalendarDays className="w-3 h-3" /> Joined
                        </dt>
                        <dd className="mt-1 text-[12px] font-mono text-white/80 truncate">{fmtDate(c.createdAt)}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="flex items-center gap-1.5 text-[9.5px] font-mono uppercase tracking-[0.16em] text-white/35">
                          <Clock className="w-3 h-3" /> Last sign-in
                        </dt>
                        <dd className="mt-1 text-[12px] font-mono text-white/80 truncate" title={login?.lastSignInTime ? fmtDateTime(login.lastSignInTime) : ""}>
                          {lastSignIn}
                        </dd>
                      </div>
                    </dl>

                    {/* Verification + status */}
                    <div className="mt-3.5 flex items-center justify-between gap-3">
                      {deleted ? <span /> : <VerifiedBadge verified={isVerified(c)} />}
                      {statusControl}
                    </div>
                  </div>

                  {/* ---------- Desktop row ---------- */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={open}
                    onKeyDown={onRowKey}
                    className={`group hidden lg:grid ${COLS} gap-4 items-center w-full text-left px-6 py-4 cursor-pointer transition-colors hover:bg-white/[0.02] focus-visible:bg-white/[0.03] outline-none`}
                  >
                    {/* Identity */}
                    <div className={`flex items-center gap-3.5 min-w-0 ${deleted ? "opacity-60" : ""}`}>
                      <Avatar c={c} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm text-white truncate">{c.name || "Unnamed customer"}</span>
                          {!deleted && <span className="hidden xl:inline-flex"><VerifiedBadge verified={isVerified(c)} compact /></span>}
                        </div>
                        <span className="block text-[11px] font-mono text-white/50 truncate">{c.email || "Personal data removed"}</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-white/70 whitespace-nowrap">{c.phone ? fmtPhone(c.phone) : "—"}</span>
                    <div>{statusControl}</div>
                    <span className="text-[11px] font-mono text-white/70 whitespace-nowrap">{count}</span>
                    <span className="text-[11px] font-mono text-white/45 whitespace-nowrap">{fmtDate(c.createdAt)}</span>
                    <span className="text-[11px] font-mono text-white/45 whitespace-nowrap" title={login?.lastSignInTime ? fmtDateTime(login.lastSignInTime) : ""}>
                      {lastSignIn}
                    </span>
                    <ChevronRight className="w-4 h-4 text-white/25 group-hover:text-white/70 justify-self-end transition-colors" />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Pagination */}
        {visible.length > PAGE_SIZE && (
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-t border-white/[0.07] text-[11px] font-mono text-white/45">
            <span>
              {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, visible.length)} of {visible.length}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="w-9 h-9 rounded-lg border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-white/60">
                {safePage} / {pages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                disabled={safePage >= pages}
                className="w-9 h-9 rounded-lg border border-white/10 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <CustomerDrawer customer={isDesktop ? null : openCustomer} {...detailProps} />
      {deleteModal}
      {emailModal}
    </div>
  );
}
