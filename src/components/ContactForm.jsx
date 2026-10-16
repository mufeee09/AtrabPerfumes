import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import emailjs from "@emailjs/browser";
import { Send, CheckCircle2, AlertCircle, Sparkles, Loader2, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null); // { type: "success" | "error" | "info", message: string }

  // Auto-dismiss toast notification after 5 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "phone") {
      // Allow only numbers and limit strictly to 10 digits
      const digitsOnly = value.replace(/\D/g, "").slice(0, 10);
      setFormData((prev) => ({ ...prev, phone: digitsOnly }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const showToast = (type, message) => {
    setToast({ type, message });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    // Validate phone number: exactly 10 digits
    const cleanedPhone = formData.phone.trim();
    if (!/^\d{10}$/.test(cleanedPhone)) {
      showToast(
        "error",
        "Please enter a valid 10-digit contact number (e.g. 9876543210)."
      );
      return;
    }

    // Validate email address: strict format
    const normalizedEmail = formData.email.trim().toLowerCase();
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
    const validTld = /\.[a-zA-Z]{2,}$/.test(normalizedEmail);

    if (!emailRegex.test(normalizedEmail) || !validTld || normalizedEmail.includes("..")) {
      showToast(
        "error",
        "Please enter a valid email address (e.g. alexander@domain.com)."
      );
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const storedRateLimit = JSON.parse(localStorage.getItem("email_sent_data") || "{}");

    // Enforce 1 submission per email per calendar day
    if (storedRateLimit[normalizedEmail] === today) {
      showToast(
        "info",
        "You have already sent an inquiry today. Our bespoke team will respond to your registered email or phone shortly."
      );
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Primary: Save directly to Cloud Firestore inquiries collection
      const inquiryDoc = {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        email: normalizedEmail,
        message: formData.message.trim(),
        status: "unread",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await addDoc(collection(db, "inquiries"), inquiryDoc);

      // 2. Secondary: Attempt EmailJS dispatch for instant inbox copy (best effort)
      try {
        const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
        const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
        const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

        if (serviceId && templateId && publicKey) {
          const templateParams = {
            from_name: formData.name.trim(),
            from_email: normalizedEmail,
            phone_number: formData.phone.trim(),
            message: formData.message.trim(),
            reply_to: normalizedEmail,
            to_email: "mmufeed493@gmail.com",
          };

          await emailjs.send(serviceId, templateId, templateParams, publicKey);
        }
      } catch (emailErr) {
        console.warn("EmailJS alert skipped (inquiry safely stored in database):", emailErr);
      }

      // Record rate limit
      storedRateLimit[normalizedEmail] = today;
      localStorage.setItem("email_sent_data", JSON.stringify(storedRateLimit));

      // Reset form and notify user
      setFormData({ name: "", phone: "", email: "", message: "" });
      showToast(
        "success",
        "Your bespoke fragrance consultation inquiry has been received with distinction. An artisanal concierge advisor will connect with you shortly."
      );
    } catch (err) {
      console.error("Firestore inquiry submission error:", err);
      showToast(
        "error",
        "Unable to transmit inquiry at this moment. Please check your connection or reach out to our atelier directly via WhatsApp or phone."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto mt-10 sm:mt-16">
      {/* Luxury Toast Notification Portal */}
      {typeof document !== "undefined" &&
        createPortal(
          <div className="fixed top-5 sm:top-7 inset-x-0 z-[99999] flex justify-center px-4 pointer-events-none">
            <AnimatePresence>
              {toast && (
                <motion.div
                  key="contact-toast"
                  initial={{ opacity: 0, y: -24, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.95 }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                  className={`pointer-events-auto w-full max-w-md p-4 sm:p-4.5 rounded-2xl backdrop-blur-2xl border shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex items-start gap-3.5 ${
                    toast.type === "success"
                      ? "bg-[#0d1712]/95 border-emerald-500/40 text-emerald-100"
                      : toast.type === "error"
                      ? "bg-[#1f1013]/95 border-red-500/40 text-red-100"
                      : "bg-[#1c1810]/95 border-amber-400/40 text-amber-100"
                  }`}
                  role="alert"
                >
                  <div className="shrink-0 mt-0.5">
                    {toast.type === "success" ? (
                      <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>
                    ) : toast.type === "error" ? (
                      <div className="w-8 h-8 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center">
                        <AlertCircle className="w-4 h-4 text-red-400" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-amber-400/20 border border-amber-400/40 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-amber-300" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 pr-1">
                    <h4 className="text-[11px] sm:text-xs font-cinzel uppercase tracking-[0.14em] font-bold text-atrab-gold mb-1">
                      {toast.type === "success"
                        ? "Consultation Received"
                        : toast.type === "error"
                        ? "Submission Notice"
                        : "Concierge Notice"}
                    </h4>
                    <p className="text-[12.5px] sm:text-[13px] leading-relaxed text-atrab-cream/90 font-sans">
                      {toast.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    className="shrink-0 p-1.5 rounded-lg text-atrab-cream/40 hover:text-atrab-cream hover:bg-white/5 transition-colors cursor-pointer"
                    aria-label="Dismiss message"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>,
          document.body
        )}

      <div className="glass-panel relative rounded-[22px] sm:rounded-3xl px-4 pt-7 pb-5 sm:p-8 md:p-12 border border-atrab-gold/20 shadow-2xl backdrop-blur-md transform-gpu will-change-transform bg-gradient-to-b from-black/80 to-black/50 overflow-hidden">
        {/* Decorative corner glows */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-[radial-gradient(circle,_rgba(198,160,82,0.1)_0%,_transparent_70%)] rounded-full pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-[radial-gradient(circle,_rgba(255,255,255,0.04)_0%,_transparent_70%)] rounded-full pointer-events-none" />

        <div className="relative text-center mb-6 sm:mb-10 px-1 sm:px-0">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] sm:text-xs font-cinzel text-atrab-gold border border-atrab-gold/30 bg-atrab-gold/5 uppercase tracking-widest mb-3">
            <Sparkles className="w-3.5 h-3.5 text-atrab-gold" />
            Concierge Inquiry
          </span>
          <h3 className="text-[22px] sm:text-2xl md:text-3xl leading-[1.25] sm:leading-snug font-serif text-atrab-cream">
            Bespoke Fragrance Consultation
          </h3>
          <p className="text-[13px] sm:text-sm leading-relaxed font-light text-atrab-cream/60 mt-2 max-w-md mx-auto">
            Share your preferences, custom gifting requirements, or showroom appointment requests.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {/* Full Name */}
            <div>
              <label className="block text-[10.5px] sm:text-xs font-sans sm:font-cinzel font-semibold sm:font-normal uppercase tracking-[0.14em] sm:tracking-wider leading-snug text-atrab-gold/90 sm:text-atrab-gold/80 mb-1.5 sm:mb-2 pl-0.5 sm:pl-0">
                Full Name *
              </label>
              <input
                type="text"
                name="name"
                required
                disabled={isSubmitting}
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Lord Alexander"
                className="w-full h-12 sm:h-auto px-4 sm:py-3 rounded-xl bg-atrab-black/60 border border-atrab-gold/20 text-atrab-cream placeholder-atrab-cream/30 focus:border-atrab-gold focus:outline-none focus:ring-1 focus:ring-atrab-gold transition-all text-base sm:text-sm placeholder:text-[14px] sm:placeholder:text-sm disabled:opacity-50"
              />
            </div>

            {/* Phone Number */}
            <div>
              <div className="flex items-center justify-between mb-1.5 sm:mb-2 pl-0.5 sm:pl-0">
                <label className="block text-[10.5px] sm:text-xs font-sans sm:font-cinzel font-semibold sm:font-normal uppercase tracking-[0.14em] sm:tracking-wider leading-snug text-atrab-gold/90 sm:text-atrab-gold/80">
                  Contact Number *
                </label>
                <span className="text-[10px] font-mono text-atrab-gold/60">
                  {formData.phone.length}/10 digits
                </span>
              </div>
              <input
                type="tel"
                name="phone"
                required
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                title="Please enter a 10-digit mobile number"
                disabled={isSubmitting}
                value={formData.phone}
                onChange={handleChange}
                placeholder="e.g. 9876543210"
                className="w-full h-12 sm:h-auto px-4 sm:py-3 rounded-xl bg-atrab-black/60 border border-atrab-gold/20 text-atrab-cream placeholder-atrab-cream/30 focus:border-atrab-gold focus:outline-none focus:ring-1 focus:ring-atrab-gold transition-all text-base sm:text-sm placeholder:text-[14px] sm:placeholder:text-sm disabled:opacity-50"
              />
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-[10.5px] sm:text-xs font-sans sm:font-cinzel font-semibold sm:font-normal uppercase tracking-[0.14em] sm:tracking-wider leading-snug text-atrab-gold/90 sm:text-atrab-gold/80 mb-1.5 sm:mb-2 pl-0.5 sm:pl-0">
              Email Address *
            </label>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              spellCheck={false}
              pattern="[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}"
              title="Please enter a valid email address (e.g. name@domain.com)"
              disabled={isSubmitting}
              value={formData.email}
              onChange={handleChange}
              placeholder="e.g. alexander@domain.com"
              className="w-full h-12 sm:h-auto px-4 sm:py-3 rounded-xl bg-atrab-black/60 border border-atrab-gold/20 text-atrab-cream placeholder-atrab-cream/30 focus:border-atrab-gold focus:outline-none focus:ring-1 focus:ring-atrab-gold transition-all text-base sm:text-sm placeholder:text-[14px] sm:placeholder:text-sm disabled:opacity-50"
            />
          </div>

          {/* Message */}
          <div>
            <label className="block text-[10.5px] sm:text-xs font-sans sm:font-cinzel font-semibold sm:font-normal uppercase tracking-[0.14em] sm:tracking-wider leading-snug text-atrab-gold/90 sm:text-atrab-gold/80 mb-1.5 sm:mb-2 pl-0.5 sm:pl-0">
              <span className="sm:hidden">Your Message *</span>
              <span className="hidden sm:inline">Your Message or Olfactory Preference *</span>
            </label>
            <textarea
              name="message"
              required
              rows={4}
              disabled={isSubmitting}
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell us what accords you adore — oudh, ambery warmth, crisp aldehydes, or custom bottle engraving..."
              className="w-full min-h-[120px] px-4 py-3 rounded-xl bg-atrab-black/60 border border-atrab-gold/20 text-atrab-cream placeholder-atrab-cream/30 focus:border-atrab-gold focus:outline-none focus:ring-1 focus:ring-atrab-gold transition-all text-base sm:text-sm placeholder:text-[14px] sm:placeholder:text-sm leading-relaxed resize-none disabled:opacity-50"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 sm:h-auto sm:py-4 px-4 mt-2 rounded-xl font-sans sm:font-cinzel text-[12px] sm:text-xs tracking-[0.16em] sm:tracking-[0.2em] uppercase font-semibold text-atrab-black bg-gradient-to-r from-atrab-gold via-atrab-lightgold to-atrab-gold shadow-lg shadow-atrab-gold/20 hover:shadow-atrab-gold/40 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 flex items-center justify-center gap-2.5 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:shadow-none cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-atrab-black shrink-0" />
                <span>Transmitting to Atelier...</span>
              </>
            ) : (
              <>
                <span className="sm:hidden">Send Inquiry</span>
                <span className="hidden sm:inline">Transmit To Master Perfumer</span>
                <Send className="w-4 h-4 shrink-0 text-atrab-black" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
