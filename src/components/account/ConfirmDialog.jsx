import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Loader2, X } from "lucide-react";
import { useCustomerAuth } from "../../context/CustomerAuthContext";

/**
 * Storefront confirmation dialog (matches the boutique's black & gold style).
 * onConfirm may be async — the confirm button shows a spinner until it settles.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  icon: Icon = LogOut,
  tone = "danger", // "danger" | "default"
  onConfirm,
  onCancel,
}) {
  const [busy, setBusy] = useState(false);
  const confirmRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setBusy(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && !busy && onCancel?.();
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => confirmRef.current?.focus(), 50);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const confirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm?.();
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="confirm"
          className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center p-0 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-black/75" onClick={() => !busy && onCancel?.()} />
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#1b1c20] border border-white/10 sm:border-amber-300/20 shadow-[0_30px_80px_rgba(0,0,0,0.8)] px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 text-center"
          >
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              aria-label="Close"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/5 cursor-pointer disabled:opacity-30"
            >
              <X className="w-4 h-4" />
            </button>
            <div
              className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center border ${
                tone === "danger" ? "bg-red-500/10 border-red-400/30 text-red-300" : "bg-amber-400/10 border-amber-300/30 text-amber-300"
              }`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <h2 id="confirm-title" className="mt-4 font-serif text-[22px] text-white">
              {title}
            </h2>
            <p id="confirm-message" className="mt-2 text-[13px] text-white/60 leading-relaxed">
              {message}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={busy}
                className="h-11 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-white text-[11px] uppercase tracking-[0.16em] cursor-pointer disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                ref={confirmRef}
                type="button"
                onClick={confirm}
                disabled={busy}
                className={`h-11 rounded-full text-[11px] font-semibold uppercase tracking-[0.16em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  tone === "danger" ? "bg-red-500/90 hover:bg-red-500 text-white" : "bg-white hover:bg-amber-100 text-black"
                }`}
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/**
 * Sign-out with confirmation.
 * const { askSignOut, signOutDialog } = useSignOutConfirm(optionalCustomHandler)
 * Render {signOutDialog} once and call askSignOut() from any button.
 */
export function useSignOutConfirm(customSignOut) {
  const { logout } = useCustomerAuth();
  const [open, setOpen] = useState(false);
  const signOutDialog = (
    <ConfirmDialog
      open={open}
      title="Sign out?"
      message="You'll need to sign in again to check out or view your account. Your bag stays saved on this device."
      confirmLabel="Sign out"
      onCancel={() => setOpen(false)}
      onConfirm={async () => {
        await (customSignOut ? customSignOut() : logout());
        setOpen(false);
      }}
    />
  );
  return { askSignOut: () => setOpen(true), signOutDialog };
}
