import React, { useEffect } from "react";
import { AlertTriangle, Trash2, LogOut, ExternalLink, Save, Sparkles, X } from "lucide-react";

export default function ConfirmModal({
  isOpen,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  type = "danger", // "danger" | "save" | "exit" | "warning"
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case "danger":
        return <Trash2 className="w-5 h-5 text-red-400" />;
      case "exit":
        return <LogOut className="w-5 h-5 text-amber-300" />;
      case "save":
        return <Save className="w-5 h-5 text-amber-300" />;
      case "warning":
      default:
        return <AlertTriangle className="w-5 h-5 text-amber-400" />;
    }
  };

  const getGlowColor = () => {
    switch (type) {
      case "danger":
        return "bg-red-500/10 border-red-500/30";
      case "exit":
        return "bg-amber-500/10 border-amber-400/30";
      case "save":
        return "bg-amber-400/10 border-amber-300/30";
      case "warning":
      default:
        return "bg-amber-500/10 border-amber-500/30";
    }
  };

  const getConfirmBtnClass = () => {
    switch (type) {
      case "danger":
        return "bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white shadow-lg shadow-red-950/50 border border-red-500/30";
      case "exit":
        return "bg-gradient-to-r from-amber-400 to-amber-300 hover:from-amber-300 hover:to-amber-200 text-black shadow-lg shadow-amber-400/20 font-bold";
      case "save":
        return "bg-white hover:bg-amber-100 text-black shadow-lg shadow-white/10 font-bold";
      case "warning":
      default:
        return "bg-amber-400 hover:bg-amber-300 text-black font-bold";
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[10050] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onCancel}
    >
      <div
        className="relative w-full max-w-md rounded-3xl bg-[#141518] border border-white/15 p-6 sm:p-7 shadow-[0_20px_60px_rgba(0,0,0,0.8)] overflow-hidden animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Cartier subtle radial light */}
        <div
          className={`absolute -top-16 -right-16 w-44 h-44 rounded-full blur-3xl pointer-events-none ${
            type === "danger"
              ? "bg-red-500/15"
              : type === "exit"
              ? "bg-amber-400/15"
              : "bg-amber-300/15"
          }`}
        />

        {/* Close "X" button */}
        <button
          onClick={onCancel}
          aria-label="Close dialogue"
          className="absolute top-5 right-5 p-2 rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header with Icon Badge */}
        <div className="flex items-start gap-4 mb-4">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${getGlowColor()}`}
          >
            {getIcon()}
          </div>
          <div className="pr-6">
            <span className="text-[10px] uppercase tracking-widest text-white/40 font-mono block mb-1">
              Cartier Atelier Protocol
            </span>
            <h3 className="font-serif text-lg text-white font-medium tracking-wide">
              {title}
            </h3>
          </div>
        </div>

        {/* Message body */}
        <p className="text-xs sm:text-sm text-white/70 leading-relaxed font-sans mb-7 pl-1">
          {message}
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-full border border-white/15 text-white/70 hover:text-white hover:bg-white/5 text-xs font-mono uppercase tracking-wider transition-all cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            autoFocus
            onClick={() => {
              onConfirm();
            }}
            className={`px-6 py-2.5 rounded-full text-xs font-mono uppercase tracking-[0.15em] transition-all cursor-pointer active:scale-95 ${getConfirmBtnClass()}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
