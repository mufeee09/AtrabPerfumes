import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  MessageSquare,
  Search,
  Phone,
  Mail,
  Send,
  Trash2,
  CheckCircle2,
  Clock,
  RefreshCw,
  Download,
  X,
  Sparkles,
  PhoneCall,
  Copy,
  Check,
  Inbox,
  MailOpen,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CalendarDays,
  RotateCcw,
} from "lucide-react";
import { collection, onSnapshot, doc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../../firebase/config";

/* ================================================================== */
/*  Helpers                                                            */
/* ================================================================== */
const PAGE_SIZE = 20;

const toDate = (v) => {
  if (!v) return null;
  if (typeof v.toDate === "function") return v.toDate();
  if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};
const ms = (v) => toDate(v)?.getTime() || 0;
const fmtDate = (v) => toDate(v)?.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) || "—";
const fmtDateTime = (v) =>
  toDate(v)?.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) || "—";

const timeAgo = (v) => {
  const d = toDate(v);
  if (!d) return "Just now";
  const sec = Math.round((Date.now() - d.getTime()) / 1000);
  if (sec < 60) return "Just now";
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.round(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return fmtDate(d);
};

const statusOf = (i) => (i.status === "read" || i.status === "responded" ? i.status : "unread");

/** "6369649782" / "+91 63696 49782" → 10 digits (or the raw digits if it isn't an Indian mobile) */
const tenDigits = (p) => {
  let d = String(p || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
};
const fmtPhone = (p) => {
  const d = tenDigits(p);
  return d.length === 10 ? `${d.slice(0, 5)} ${d.slice(5)}` : p || "";
};
const telHref = (p) => {
  const d = tenDigits(p);
  return d ? `tel:${d.length === 10 ? "+91" + d : "+" + d}` : null;
};
const waHref = (p, name) => {
  const d = tenDigits(p);
  if (!d) return null;
  const msg = encodeURIComponent(
    `Hello ${name || "there"}, thank you for contacting Atrab Aromatics regarding your bespoke fragrance inquiry. We are honoured to connect with you.`
  );
  return `https://wa.me/${d.length === 10 ? "91" + d : d}?text=${msg}`;
};
const mailHref = (email, name, message) => {
  if (!email) return null;
  const subject = encodeURIComponent("Atrab Aromatics — Bespoke Fragrance Consultation");
  const quoted = String(message || "").slice(0, 600);
  const body = encodeURIComponent(
    `Dear ${name || "Valued Client"},\n\nThank you for reaching out to the Atrab Aromatics atelier.\n\nRegarding your inquiry:\n"${quoted}"\n\nKind regards,\nConcierge Team\nAtrab Aromatics`
  );
  return `mailto:${email}?subject=${subject}&body=${body}`;
};

const initials = (name, email) => {
  const parts = String(name || email || "?").trim().split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || "?") + (name && parts[1] ? parts[1][0] : "")).toUpperCase();
};

const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const STATUS = {
  unread: { label: "New", chip: "bg-amber-400/12 border-amber-400/30 text-amber-200", dot: "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" },
  read: { label: "Read", chip: "bg-white/[0.05] border-white/12 text-white/60", dot: "bg-white/40" },
  responded: { label: "Responded", chip: "bg-emerald-500/12 border-emerald-400/30 text-emerald-200", dot: "bg-emerald-400" },
};

/* ================================================================== */
/*  Small UI pieces                                                    */
/* ================================================================== */
function StatusChip({ status, className = "" }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border text-[10px] font-mono uppercase tracking-[0.12em] whitespace-nowrap ${s.chip} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot} ${status === "unread" ? "animate-pulse" : ""}`} />
      {s.label}
    </span>
  );
}

function Avatar({ inquiry, size = "w-11 h-11 text-[13px]" }) {
  const st = statusOf(inquiry);
  return (
    <div
      className={`${size} shrink-0 rounded-full flex items-center justify-center font-serif ring-1 ${
        st === "unread"
          ? "bg-gradient-to-br from-amber-300/25 to-amber-600/10 text-amber-100 ring-amber-300/40"
          : st === "responded"
          ? "bg-emerald-500/10 text-emerald-200 ring-emerald-400/25"
          : "bg-white/[0.05] text-white/70 ring-white/10"
      }`}
    >
      {initials(inquiry.name, inquiry.email)}
    </div>
  );
}

/** Square icon action used in list rows (desktop) */
function IconAction({ href, onClick, label, tone = "default", children, external, className = "", size = "sm" }) {
  const tones = {
    default: "text-white/55 hover:text-white hover:bg-white/[0.08]",
    green: "text-emerald-300/80 hover:text-emerald-200 hover:bg-emerald-500/12",
    gold: "text-amber-300/85 hover:text-amber-200 hover:bg-amber-400/12",
    red: "text-white/40 hover:text-red-300 hover:bg-red-500/12",
    done: "text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20",
  };
  const cls = `${size === "fill" ? "w-full h-10" : "w-9 h-9 shrink-0"} rounded-xl border border-white/[0.08] flex items-center justify-center transition-colors cursor-pointer ${tones[tone]} ${className}`;
  const stop = (e) => e.stopPropagation();
  return href ? (
    <a href={href} title={label} aria-label={label} onClick={stop} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  ) : (
    <button type="button" title={label} aria-label={label} onClick={(e) => { stop(e); onClick(); }} className={cls}>
      {children}
    </button>
  );
}

function CopyField({ icon: Icon, label, value, display, href }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] min-w-0">
      <div className="w-9 h-9 shrink-0 rounded-xl bg-amber-400/[0.08] border border-amber-300/15 flex items-center justify-center">
        <Icon className="w-4 h-4 text-amber-300/90" />
      </div>
      <div className="min-w-0 flex-1">
        <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-white/35">{label}</span>
        {value ? (
          <a href={href} className="block text-[13px] font-mono text-white/90 hover:text-amber-200 truncate mt-0.5" title={value}>
            {display || value}
          </a>
        ) : (
          <span className="block text-[13px] text-white/35 mt-0.5">Not provided</span>
        )}
      </div>
      {value && (
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value);
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          }}
          className="w-8 h-8 shrink-0 rounded-lg flex items-center justify-center text-white/35 hover:text-white hover:bg-white/[0.06] cursor-pointer transition-colors"
          aria-label={`Copy ${label.toLowerCase()}`}
          title={done ? "Copied" : "Copy"}
        >
          {done ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
        </button>
      )}
    </div>
  );
}

/* ================================================================== */
/*  Detail view (centred two-column modal on laptop, sheet on mobile)  */
/* ================================================================== */
function InquiryDetail({ inquiry, onClose, onStatus, onDelete }) {
  useEffect(() => {
    if (!inquiry) return;
    const onKey = (e) => e.key === "Escape" && !document.querySelector("[data-inquiry-delete]") && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [Boolean(inquiry)]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = inquiry;
  const st = q ? statusOf(q) : "unread";
  const tel = q && telHref(q.phone);
  const wa = q && waHref(q.phone, q.name);
  const mail = q && mailHref(q.email, q.name, q.message);

  const replyButtons = q && (
    <>
      {tel && (
        <a
          href={tel}
          className="h-11 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] hover:bg-emerald-500/[0.16] text-emerald-200 text-[11px] font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
        >
          <PhoneCall className="w-4 h-4" /> Call
        </a>
      )}
      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="h-11 rounded-xl border border-emerald-400/35 bg-emerald-500/[0.14] hover:bg-emerald-500/[0.24] text-emerald-100 text-[11px] font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Send className="w-4 h-4" /> WhatsApp
        </a>
      )}
      {mail && (
        <a
          href={mail}
          className="h-11 rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 text-black text-[11px] font-mono font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-[0_8px_24px_-8px_rgba(251,191,36,0.55)] transition-colors"
        >
          <Mail className="w-4 h-4" /> Email
        </a>
      )}
    </>
  );
  const replyCount = q ? [tel, wa, mail].filter(Boolean).length : 0;

  const statusPicker = q && (
    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/30 border border-white/[0.08]">
      {[
        { id: "unread", label: "New", icon: RotateCcw },
        { id: "read", label: "Read", icon: MailOpen },
        { id: "responded", label: "Responded", icon: CheckCircle2 },
      ].map((s) => (
        <button
          key={s.id}
          type="button"
          onClick={() => onStatus(q, s.id)}
          aria-pressed={st === s.id}
          className={`h-9 px-2 rounded-lg text-[11px] font-mono inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
            st === s.id
              ? s.id === "responded"
                ? "bg-emerald-500/20 text-emerald-100 ring-1 ring-emerald-400/30"
                : s.id === "unread"
                ? "bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/30"
                : "bg-white/12 text-white ring-1 ring-white/15"
              : "text-white/45 hover:text-white hover:bg-white/[0.05]"
          }`}
        >
          <s.icon className="w-3.5 h-3.5 shrink-0" />
          {s.label}
        </button>
      ))}
    </div>
  );

  return createPortal(
    <AnimatePresence>
      {q && (
        <motion.div
          key="inq"
          className="fixed inset-0 z-[9990] flex items-end lg:items-center justify-center lg:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Inquiry from ${q.name || q.email || "client"}`}
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full lg:max-w-[980px] h-[92dvh] lg:h-auto lg:max-h-[min(780px,90vh)] flex flex-col rounded-t-[28px] lg:rounded-[28px] bg-[#16171b] border border-white/10 lg:border-amber-300/15 shadow-[0_30px_90px_rgba(0,0,0,0.8)] overflow-hidden"
          >
            {/* Mobile grabber */}
            <div className="lg:hidden flex justify-center pt-2.5">
              <span className="w-10 h-1 rounded-full bg-white/15" />
            </div>

            {/* Header */}
            <div className="flex items-center gap-3.5 sm:gap-4 px-5 sm:px-7 pt-4 lg:pt-6 pb-4 lg:pb-5 border-b border-white/[0.07]">
              <Avatar inquiry={q} size="w-12 h-12 text-sm" />
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-lg sm:text-xl text-white leading-tight truncate">{q.name || "Anonymous client"}</h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-1.5">
                  <StatusChip status={st} />
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-white/40">
                    <Clock className="w-3 h-3" /> {timeAgo(q.createdAt)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDelete(q)}
                className="hidden lg:inline-flex h-9 px-3.5 rounded-xl border border-red-500/25 bg-red-500/[0.06] hover:bg-red-500/15 text-red-300 text-[11px] font-mono items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-10 h-10 shrink-0 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-white/60 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden overscroll-contain flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_340px]">
              {/* Message */}
              <div className="px-5 sm:px-7 pt-1 lg:pt-6 pb-6 lg:pb-7 lg:min-h-0 lg:overflow-y-auto">
                <span className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300/85 mb-3">
                  <Sparkles className="w-3.5 h-3.5" /> Message & olfactory preferences
                </span>
                <div className="rounded-2xl bg-black/30 border border-white/[0.08] px-5 py-4 sm:px-6 sm:py-5">
                  <p className="text-[14px] sm:text-[15px] text-white/90 leading-[1.75] whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {q.message || <span className="text-white/35">No message.</span>}
                  </p>
                </div>
                <p className="mt-3 text-[11px] font-mono text-white/30">
                  {String(q.message || "").length.toLocaleString("en-IN")} characters
                </p>
                {/* Mobile: delete at the end of the sheet */}
                <button
                  type="button"
                  onClick={() => onDelete(q)}
                  className="lg:hidden mt-6 w-full h-11 rounded-xl border border-red-500/25 bg-red-500/[0.06] hover:bg-red-500/15 text-red-300 text-[11px] font-mono uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> Delete inquiry
                </button>
              </div>

              {/* Sidebar */}
              <aside className="order-first lg:order-none px-5 sm:px-7 lg:px-6 pt-5 lg:pt-6 pb-6 lg:pb-7 space-y-5 lg:border-l border-white/[0.07] lg:bg-white/[0.015] lg:min-h-0 lg:overflow-y-auto">
                <section className="space-y-2.5">
                  <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40">Client</h4>
                  <CopyField icon={Phone} label="Mobile" value={q.phone} display={fmtPhone(q.phone)} href={tel || undefined} />
                  <CopyField icon={Mail} label="Email" value={q.email} href={q.email ? `mailto:${q.email}` : undefined} />
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
                    <div className="w-9 h-9 shrink-0 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center">
                      <CalendarDays className="w-4 h-4 text-white/50" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-white/35">Received</span>
                      <span className="block text-[13px] text-white/85 mt-0.5">{fmtDateTime(q.createdAt)}</span>
                    </div>
                  </div>
                </section>

                <section className="space-y-2.5">
                  <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40">Status</h4>
                  {statusPicker}
                </section>

                {/* Laptop: reply actions live in the sidebar */}
                {replyCount > 0 && (
                  <section className="hidden lg:block space-y-2.5">
                    <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40">Reply</h4>
                    <div className="grid gap-2">{replyButtons}</div>
                    <p className="text-[11px] text-white/30 leading-relaxed">Replying? Set the status to Responded so your team knows.</p>
                  </section>
                )}

              </aside>
            </div>

            {/* Mobile: sticky reply bar */}
            {replyCount > 0 && (
              <div
                className={`lg:hidden grid gap-2 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-white/[0.08] bg-[#121316]/95 ${
                  replyCount === 3 ? "grid-cols-3" : replyCount === 2 ? "grid-cols-2" : "grid-cols-1"
                }`}
              >
                {replyButtons}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ================================================================== */
/*  Delete confirmation                                                */
/* ================================================================== */
function DeleteInquiryDialog({ inquiry, onCancel, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!inquiry) return;
    setBusy(false);
    setError("");
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onCancel();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [inquiry?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err?.message || "Couldn't delete the inquiry.");
      setBusy(false);
    }
  };

  const q = inquiry;
  const preview = q ? String(q.message || "").replace(/\s+/g, " ").trim() : "";

  return createPortal(
    <AnimatePresence>
      {q && (
        <motion.div
          key="del"
          data-inquiry-delete=""
          className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => !busy && onCancel()} />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="del-inq-title"
            aria-describedby="del-inq-desc"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full sm:max-w-[420px] rounded-t-[28px] sm:rounded-[28px] bg-[#17181c] border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.85)] px-6 pt-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6"
          >
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              aria-label="Close"
              className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/[0.06] cursor-pointer disabled:opacity-30"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/10 border border-red-400/25 flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.15)]">
              <Trash2 className="w-6 h-6 text-red-300" />
            </div>
            <h3 id="del-inq-title" className="mt-4 text-center font-serif text-[22px] text-white">
              Delete this inquiry?
            </h3>
            <p id="del-inq-desc" className="mt-1.5 text-center text-[13px] text-white/55 leading-relaxed">
              It will be removed from the inbox for every admin. This can't be undone.
            </p>

            {/* What is being deleted */}
            <div className="mt-5 flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] text-left">
              <Avatar inquiry={q} size="w-10 h-10 text-xs" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] text-white truncate">{q.name || "Anonymous client"}</span>
                  <span className="shrink-0 text-[10px] font-mono text-white/35">{timeAgo(q.createdAt)}</span>
                </div>
                <span className="block text-[11px] font-mono text-white/45 truncate">{q.email || fmtPhone(q.phone)}</span>
                {preview && <p className="mt-1.5 text-[12px] text-white/55 leading-relaxed line-clamp-2 [overflow-wrap:anywhere]">{preview}</p>}
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-4 text-[12px] text-red-300 bg-red-500/[0.07] border border-red-500/20 rounded-xl px-3 py-2.5">
                {error}
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="h-11 rounded-xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.09] text-white text-[11px] font-mono uppercase tracking-[0.14em] cursor-pointer disabled:opacity-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirm}
                disabled={busy}
                autoFocus
                className="h-11 rounded-xl bg-red-500/90 hover:bg-red-500 text-white text-[11px] font-mono font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 outline-none focus-visible:ring-2 focus-visible:ring-red-300/60 transition-colors"
              >
                {busy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                {busy ? "Deleting…" : "Delete"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ================================================================== */
/*  Main screen                                                        */
/* ================================================================== */
const FILTERS = [
  { id: "all", label: "All" },
  { id: "unread", label: "New" },
  { id: "read", label: "Read" },
  { id: "responded", label: "Responded" },
];

export default function InquiriesManager({ notify, requestConfirmation }) {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);

  // Real-time inbox
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "inquiries"),
      (snap) => {
        setInquiries(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoadError("");
        setLoading(false);
      },
      (err) => {
        console.error("Error listening to inquiries:", err);
        setLoadError(
          err?.code === "permission-denied"
            ? "Permission denied — publish the latest firestore.rules (inquiries must be readable by admins)."
            : "Couldn't load inquiries. Check your connection and refresh."
        );
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const say = useCallback((m) => notify?.(m), [notify]);

  const setStatus = useCallback(
    async (inquiry, status, { silent = false } = {}) => {
      if (statusOf(inquiry) === status) return;
      setInquiries((list) => list.map((i) => (i.id === inquiry.id ? { ...i, status } : i))); // instant UI
      try {
        await updateDoc(doc(db, "inquiries", inquiry.id), { status, updatedAt: serverTimestamp() });
        if (!silent) say(status === "responded" ? "Marked as responded." : status === "read" ? "Marked as read." : "Marked as new.");
      } catch (err) {
        console.error("Failed to update status:", err);
        setInquiries((list) => list.map((i) => (i.id === inquiry.id ? { ...i, status: inquiry.status } : i)));
        say("Couldn't update the inquiry status. Try again.");
      }
    },
    [say]
  );

  // Custom delete confirmation (see DeleteInquiryDialog)
  const [deleteTarget, setDeleteTarget] = useState(null);
  const askDelete = (inquiry) => setDeleteTarget(inquiry);
  const confirmDelete = async () => {
    const inquiry = deleteTarget;
    if (!inquiry) return;
    try {
      await deleteDoc(doc(db, "inquiries", inquiry.id));
      setInquiries((list) => list.filter((i) => i.id !== inquiry.id));
      if (openId === inquiry.id) setOpenId(null);
      setDeleteTarget(null);
      say("Inquiry deleted.");
    } catch (err) {
      console.error("Failed to delete inquiry:", err);
      throw new Error(err?.code === "permission-denied" ? "You don't have permission to delete inquiries." : "Couldn't delete the inquiry. Try again.");
    }
  };

  // Opening a new inquiry marks it as read
  const open = (inquiry) => {
    setOpenId(inquiry.id);
    if (statusOf(inquiry) === "unread") setStatus(inquiry, "read", { silent: true });
  };

  const stats = useMemo(() => {
    const c = { total: inquiries.length, unread: 0, read: 0, responded: 0 };
    for (const i of inquiries) c[statusOf(i)]++;
    return c;
  }, [inquiries]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    return inquiries
      .filter((i) => filter === "all" || statusOf(i) === filter)
      .filter(
        (i) =>
          !q ||
          [i.name, i.email, i.message].some((v) => String(v || "").toLowerCase().includes(q)) ||
          (qDigits.length >= 3 && tenDigits(i.phone).includes(qDigits))
      )
      .sort((a, b) => (sort === "oldest" ? ms(a.createdAt) - ms(b.createdAt) : ms(b.createdAt) - ms(a.createdAt)));
  }, [inquiries, filter, search, sort]);

  useEffect(() => setPage(1), [filter, search, sort]);
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const pageItems = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const openInquiry = inquiries.find((i) => i.id === openId) || null;

  const exportCsv = () => {
    const header = ["Name", "Email", "Mobile", "Status", "Received", "Message"];
    const rows = visible.map((i) => [i.name, i.email, tenDigits(i.phone), STATUS[statusOf(i)].label, toDate(i.createdAt)?.toISOString() || "", i.message]);
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `atrab-inquiries-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const tiles = [
    { label: "Total", value: stats.total, icon: Inbox, tone: "text-white" },
    { label: "New", value: stats.unread, icon: Sparkles, tone: stats.unread ? "text-amber-200" : "text-white/40", pulse: stats.unread > 0 },
    { label: "Read", value: stats.read, icon: MailOpen, tone: "text-white/80" },
    { label: "Responded", value: stats.responded, icon: CheckCircle2, tone: "text-emerald-300" },
  ];
  const COLS = "lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_7.5rem_auto]";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-amber-300/80">Concierge</span>
          <h2 className="font-serif text-2xl sm:text-3xl text-white mt-1">Inquiries Inbox</h2>
          <p className="text-xs text-white/45 mt-1.5 max-w-lg leading-relaxed">
            Messages from the Bespoke Fragrance Consultation form, updated live.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!visible.length}
          className="self-start sm:self-auto h-10 px-4 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-white/75 hover:text-white text-[11px] font-mono inline-flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tiles.map((t) => (
          <button
            key={t.label}
            type="button"
            onClick={() => setFilter(t.label === "Total" ? "all" : t.label === "New" ? "unread" : t.label.toLowerCase())}
            className="text-left p-4 rounded-2xl bg-[#191a1e]/80 border border-white/[0.08] hover:border-white/15 flex items-center justify-between cursor-pointer transition-colors"
          >
            <div>
              <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-white/40">{t.label}</span>
              <span className={`flex items-center gap-2 text-2xl font-serif mt-1 ${t.tone}`}>
                {loading ? "–" : t.value}
                {t.pulse && <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_10px_rgba(251,191,36,0.8)]" />}
              </span>
            </div>
            <t.icon className={`w-5 h-5 ${t.tone} opacity-50`} />
          </button>
        ))}
      </div>

      {/* Inbox */}
      <div className="rounded-3xl bg-[#191a1e]/90 border border-white/10">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center gap-3 p-4 sm:p-5 border-b border-white/[0.07]">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search inquiries…"
                aria-label="Search inquiries"
                className="w-full h-10 pl-10 pr-4 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300/80"
              />
            </div>
            <div className="relative shrink-0">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort inquiries"
                className="appearance-none h-10 pl-3.5 pr-9 rounded-xl bg-[#222328] border border-white/10 text-white/85 text-xs font-mono outline-none focus:border-amber-300 cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/40 pointer-events-none" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:flex gap-1 p-1 rounded-xl bg-black/30 border border-white/[0.08] shrink-0">
            {FILTERS.map((f) => {
              const count = f.id === "all" ? stats.total : stats[f.id];
              const on = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={on}
                  className={`h-9 lg:h-8 px-3 min-w-0 rounded-lg text-[11px] font-mono whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    on ? "bg-white/10 text-white" : "text-white/45 hover:text-white"
                  }`}
                >
                  {f.label}
                  {count > 0 && (
                    <span
                      className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] leading-[18px] text-center ${
                        on ? (f.id === "unread" ? "bg-amber-400 text-black" : "bg-white/20 text-white") : "bg-white/[0.07] text-white/55"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Column headings (laptop) */}
        <div className={`hidden lg:grid ${COLS} gap-6 px-6 py-3 text-[10px] font-mono uppercase tracking-[0.18em] text-white/35 border-b border-white/[0.05]`}>
          <span>Client</span>
          <span>Message</span>
          <span>Status</span>
          <span className="w-[204px] text-right">Actions</span>
        </div>

        {loadError ? (
          <p role="alert" className="m-5 text-xs text-red-300 bg-red-500/[0.07] border border-red-500/20 rounded-xl px-4 py-3">
            {loadError}
          </p>
        ) : loading ? (
          <ul className="divide-y divide-white/[0.05]" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <li key={i} className="px-5 sm:px-6 py-5 flex items-center gap-4 animate-pulse">
                <div className="w-11 h-11 rounded-full bg-white/[0.06]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-40 rounded bg-white/[0.06]" />
                  <div className="h-2.5 w-3/4 rounded bg-white/[0.04]" />
                </div>
              </li>
            ))}
          </ul>
        ) : visible.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-white/25" />
            </div>
            <p className="text-sm text-white/70 mt-4 font-serif">{inquiries.length ? "No inquiries match" : "Your inbox is empty"}</p>
            <p className="text-[12px] text-white/35 mt-1.5 max-w-xs mx-auto leading-relaxed">
              {inquiries.length
                ? "Try a different search or filter."
                : "New consultation requests from the storefront appear here instantly."}
            </p>
            {inquiries.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
                className="text-[11px] font-mono text-amber-300 hover:text-amber-200 mt-3 cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {pageItems.map((q) => {
              const st = statusOf(q);
              const unread = st === "unread";
              const tel = telHref(q.phone);
              const wa = waHref(q.phone, q.name);
              const mail = mailHref(q.email, q.name, q.message);
              const preview = String(q.message || "").replace(/\s+/g, " ").trim();
              const actions = [
                tel && { key: "call", icon: PhoneCall, props: { href: tel, label: `Call ${fmtPhone(q.phone)}`, tone: "green" } },
                wa && { key: "wa", icon: Send, props: { href: wa, external: true, label: "Reply on WhatsApp", tone: "green" } },
                mail && { key: "mail", icon: Mail, props: { href: mail, label: "Reply by email", tone: "gold" } },
                {
                  key: "done",
                  icon: CheckCircle2,
                  props: {
                    onClick: () => setStatus(q, st === "responded" ? "read" : "responded"),
                    label: st === "responded" ? "Undo responded" : "Mark as responded",
                    tone: st === "responded" ? "done" : "default",
                  },
                },
                { key: "del", icon: Trash2, props: { onClick: () => askDelete(q), label: "Delete inquiry", tone: "red" } },
              ].filter(Boolean);
              return (
                <li
                  key={q.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => open(q)}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), open(q))}
                  aria-label={`Open inquiry from ${q.name || q.email}`}
                  className={`group relative px-4 sm:px-6 py-4 cursor-pointer outline-none transition-colors focus-visible:bg-white/[0.03] ${
                    unread ? "bg-amber-300/[0.025] hover:bg-amber-300/[0.05]" : "hover:bg-white/[0.02]"
                  }`}
                >
                  {unread && <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-[3px] rounded-r-full bg-amber-400/80" />}

                  {/* ---------- Phone / tablet card ---------- */}
                  <div className="lg:hidden space-y-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <Avatar inquiry={q} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className={`min-w-0 text-[15px] leading-snug truncate ${unread ? "text-white font-medium" : "text-white/85"}`}>
                            {q.name || "Anonymous client"}
                          </span>
                          <StatusChip status={st} className="shrink-0 -mt-0.5" />
                        </div>
                        {q.email && <span className="block text-[12px] font-mono text-white/50 truncate mt-1">{q.email}</span>}
                        <span className="flex items-center gap-1.5 text-[11px] font-mono text-white/35 mt-0.5 min-w-0">
                          {q.phone && <span className="truncate">{fmtPhone(q.phone)}</span>}
                          {q.phone && <span aria-hidden="true">·</span>}
                          <span className="shrink-0">{timeAgo(q.createdAt)}</span>
                        </span>
                      </div>
                    </div>

                    <p className={`text-[13px] leading-relaxed line-clamp-2 [overflow-wrap:anywhere] ${unread ? "text-white/80" : "text-white/60"}`}>
                      {preview || "—"}
                    </p>

                    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${actions.length}, minmax(0, 1fr))` }} onClick={(e) => e.stopPropagation()}>
                      {actions.map((a) => (
                        <IconAction key={a.key} {...a.props} size="fill">
                          <a.icon className="w-4 h-4" />
                        </IconAction>
                      ))}
                    </div>
                  </div>

                  {/* ---------- Laptop row ---------- */}
                  <div className={`hidden lg:grid ${COLS} gap-6 items-center`}>
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Avatar inquiry={q} />
                      <div className="min-w-0 flex-1">
                        <span className={`block text-sm truncate ${unread ? "text-white font-medium" : "text-white/85"}`}>{q.name || "Anonymous client"}</span>
                        <span className="block text-[11px] font-mono text-white/45 truncate mt-0.5">{q.email || fmtPhone(q.phone) || "—"}</span>
                        {q.email && q.phone && <span className="block text-[11px] font-mono text-white/30 truncate">{fmtPhone(q.phone)}</span>}
                      </div>
                    </div>
                    <p className={`text-[13px] leading-relaxed line-clamp-2 [overflow-wrap:anywhere] ${unread ? "text-white/80" : "text-white/55"}`}>
                      {preview || "—"}
                    </p>
                    <span className="flex flex-col items-start gap-1.5">
                      <StatusChip status={st} />
                      <span className="pl-0.5 text-[11px] font-mono text-white/40 whitespace-nowrap" title={fmtDateTime(q.createdAt)}>
                        {timeAgo(q.createdAt)}
                      </span>
                    </span>
                    <div className="flex items-center gap-1.5 w-[204px] justify-end" onClick={(e) => e.stopPropagation()}>
                      {actions.map((a) => (
                        <IconAction key={a.key} {...a.props}>
                          <a.icon className="w-4 h-4" />
                        </IconAction>
                      ))}
                    </div>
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

      <InquiryDetail inquiry={openInquiry} onClose={() => setOpenId(null)} onStatus={setStatus} onDelete={askDelete} />
      <DeleteInquiryDialog inquiry={deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete} />
    </div>
  );
}
