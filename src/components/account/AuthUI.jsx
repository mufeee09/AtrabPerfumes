import React, { useId, useState } from "react";
import { ArrowLeft, Eye, EyeOff, AlertCircle, CheckCircle2, Info, Loader2, Check } from "lucide-react";
import { useSiteContent } from "../../context/SiteContentContext";
import { CLOUDINARY_DEFAULT_LOGO } from "../../utils/cloudinary";

/* ------------------------------------------------------------------ */
/*  Validation helpers                                                 */
/* ------------------------------------------------------------------ */
// name@domain.tld — letters, digits and . _ % + - before the @; a real domain with a 2+ letter ending after it
export const EMAIL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9_%+-])?@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/;

export const validateName = (v) => {
  const s = String(v || "").trim();
  if (!s) return "Please enter your full name.";
  if (s.length < 2) return "Name is too short.";
  if (s.length > 80) return "Name is too long.";
  if (!/^[\p{L}][\p{L} .'-]*$/u.test(s)) return "Use letters, spaces, dots, apostrophes or hyphens only.";
  return "";
};

export const validateEmail = (v) => {
  const s = String(v || "").trim();
  if (!s) return "Please enter your email address.";
  if (/\s/.test(s)) return "Email can't contain spaces.";
  if (s.length > 254 || s.includes("..") || !EMAIL_RE.test(s)) return "Please enter a valid email address (e.g. name@gmail.com).";
  return "";
};

/** 10-digit Indian mobile number, no country code */
export const PHONE_RE = /^[6-9][0-9]{9}$/;

/** Keep digits only; drop a leading +91 / 0 so old saved numbers fit the 10-digit format */
export const normalizePhone = (v) => {
  let d = String(v || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
};

export const validatePhone = (v, { required = true } = {}) => {
  const s = String(v || "").trim();
  if (!s) return required ? "Please enter your mobile number." : "";
  if (!/^[0-9]+$/.test(s)) return "Use digits only — no spaces or country code.";
  if (s.length !== 10) return "Mobile number must be exactly 10 digits.";
  if (!PHONE_RE.test(s)) return "Enter a valid mobile number (starts with 6, 7, 8 or 9).";
  return "";
};

export const PASSWORD_RULES = [
  { id: "len", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { id: "case", label: "Upper & lower case letters", test: (p) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { id: "num", label: "At least one number", test: (p) => /\d/.test(p) },
];

export const validatePassword = (p) => {
  if (!p) return "Please choose a password.";
  if (p.length > 128) return "Password is too long.";
  const failed = PASSWORD_RULES.find((r) => !r.test(p));
  return failed ? `Password needs: ${failed.label.toLowerCase()}.` : "";
};

/* ------------------------------------------------------------------ */
/*  Page shell                                                         */
/* ------------------------------------------------------------------ */
export function AuthShell({ onBack, backLabel = "Shop", children, wide = false }) {
  const { content } = useSiteContent();
  const logo =
    content?.header?.logo && content?.header?.logo !== "/logos/logo.png" ? content.header.logo : CLOUDINARY_DEFAULT_LOGO;
  const brandName = content?.header?.brandName || "Atrab Aromatics";

  return (
    <div
      style={{ background: "linear-gradient(180deg, #2c2d32 0%, #1c1d21 30%, #141416 65%, #0e0e10 100%)" }}
      className="min-h-screen text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black flex flex-col"
    >
      <header className="sticky top-0 z-40 bg-[#121214]/85 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-3 sm:py-4">
        <div className="max-w-6xl mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="group justify-self-start inline-flex items-center gap-2 h-10 px-3.5 sm:px-5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] hover:border-amber-300/60 text-white text-[11px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.18em] whitespace-nowrap transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300 transition-transform group-hover:-translate-x-1" />
            <span>{backLabel}</span>
          </button>
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={logo}
              alt={`${brandName} Insignia`}
              onError={(e) => (e.currentTarget.src = CLOUDINARY_DEFAULT_LOGO)}
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
            />
            <span className="hidden sm:inline font-serif text-base tracking-[0.22em] text-white uppercase whitespace-nowrap">{brandName}</span>
          </div>
          <span />
        </div>
      </header>

      <main className={`flex-grow w-full mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-16 ${wide ? "max-w-3xl" : "max-w-[460px]"}`}>{children}</main>
    </div>
  );
}

export function AuthCard({ eyebrow, title, subtitle, children }) {
  return (
    <div className="rounded-[22px] sm:rounded-3xl bg-[#1b1c20]/95 border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.55)] p-5 sm:p-8">
      <div className="text-center mb-6 sm:mb-7">
        {eyebrow && (
          <span className="inline-block px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.24em] text-amber-200 bg-amber-400/10 border border-amber-300/20 mb-3">
            {eyebrow}
          </span>
        )}
        <h1 className="font-serif text-[26px] sm:text-3xl leading-tight text-white">{title}</h1>
        {subtitle && <p className="mt-2 text-[13px] sm:text-sm text-white/55 leading-relaxed">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Fields                                                             */
/* ------------------------------------------------------------------ */
const inputBase =
  "w-full h-12 rounded-xl bg-white/[0.04] border text-white placeholder-white/30 text-sm outline-none transition-colors disabled:opacity-60";

export function Field({ label, icon: Icon, error, hint, className = "", inputClassName = "", right, ...props }) {
  const id = useId();
  const errId = `${id}-err`;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[11px] uppercase tracking-[0.16em] text-white/60 mb-2">
        {label}
      </label>
      <div className="relative">
        {Icon && <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35 pointer-events-none" aria-hidden="true" />}
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errId : undefined}
          className={`${inputBase} ${Icon ? "pl-10" : "pl-4"} ${right ? "pr-12" : "pr-4"} ${
            error ? "border-red-500/60 focus:border-red-400" : "border-white/10 focus:border-amber-300/80 focus:bg-white/[0.06]"
          } ${inputClassName}`}
          {...props}
        />
        {right && <div className="absolute right-1.5 top-1/2 -translate-y-1/2">{right}</div>}
      </div>
      {error ? (
        <p id={errId} className="mt-1.5 text-[12px] text-red-300 flex items-start gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 mt-px shrink-0" /> <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[11px] text-white/40">{hint}</p>
      ) : null}
    </div>
  );
}

export function PasswordField(props) {
  const [show, setShow] = useState(false);
  return (
    <Field
      {...props}
      type={show ? "text" : "password"}
      right={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-white/45 hover:text-white cursor-pointer"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      }
    />
  );
}

export function PasswordChecklist({ password }) {
  const passed = PASSWORD_RULES.filter((r) => r.test(password)).length;
  const colors = ["bg-white/10", "bg-red-400", "bg-amber-400", "bg-emerald-400"];
  return (
    <div className="mt-2.5" aria-live="polite">
      <div className="grid grid-cols-3 gap-1.5">
        {PASSWORD_RULES.map((r, i) => (
          <span key={r.id} className={`h-1 rounded-full transition-colors ${i < passed ? colors[passed] : "bg-white/10"}`} />
        ))}
      </div>
      <ul className="mt-2 grid gap-1">
        {PASSWORD_RULES.map((r) => {
          const ok = r.test(password);
          return (
            <li key={r.id} className={`flex items-center gap-1.5 text-[11px] ${ok ? "text-emerald-300" : "text-white/40"}`}>
              <Check className={`w-3 h-3 ${ok ? "opacity-100" : "opacity-30"}`} /> {r.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Feedback                                                           */
/* ------------------------------------------------------------------ */
export function Alert({ tone = "error", children }) {
  if (!children) return null;
  const styles = {
    error: "bg-red-500/[0.08] border-red-500/30 text-red-200",
    success: "bg-emerald-500/[0.08] border-emerald-400/30 text-emerald-100",
    info: "bg-amber-400/[0.08] border-amber-300/30 text-amber-100",
  }[tone];
  const Icon = tone === "error" ? AlertCircle : tone === "success" ? CheckCircle2 : Info;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-[13px] leading-relaxed ${styles}`}>
      <Icon className="w-4 h-4 mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function PrimaryButton({ loading, children, className = "", ...props }) {
  return (
    <button
      {...props}
      disabled={loading || props.disabled}
      className={`w-full h-12 rounded-full bg-white hover:bg-amber-100 text-black font-semibold text-xs uppercase tracking-[0.18em] whitespace-nowrap flex items-center justify-center gap-2 transition-all shadow-[0_4px_25px_rgba(255,255,255,0.15)] cursor-pointer disabled:opacity-50 disabled:hover:bg-white ${loading ? "disabled:cursor-wait" : "disabled:cursor-not-allowed"} ${className}`}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className = "", ...props }) {
  return (
    <button
      {...props}
      className={`h-11 px-5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] hover:border-amber-300/50 text-white text-[11px] uppercase tracking-[0.16em] whitespace-nowrap flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );
}

export function TextLink({ children, ...props }) {
  return (
    <button type="button" {...props} className="text-amber-300 hover:text-amber-200 underline-offset-4 hover:underline font-medium cursor-pointer">
      {children}
    </button>
  );
}
