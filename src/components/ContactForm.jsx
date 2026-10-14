import React, { useState } from "react";
import emailjs from "@emailjs/browser";
import { Send, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: "",
  });
  const [status, setStatus] = useState({ state: "idle", message: "" });

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const normalizedEmail = formData.email.trim().toLowerCase();
    const today = new Date().toISOString().slice(0, 10);
    const storedRateLimit = JSON.parse(localStorage.getItem("email_sent_data") || "{}");

    // Enforce 1 submission per email per calendar day
    if (storedRateLimit[normalizedEmail] === today) {
      setStatus({
        state: "error",
        message: "You have already sent an inquiry today. Our bespoke team will respond to your registered email shortly.",
      });
      return;
    }

    setStatus({ state: "loading", message: "Transmitting your message to our perfumers..." });

    try {
      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID || "service_24s79q8";
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "template_3hm6yqb";
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "Q3GwIc419Yy5t5wGs";

      const templateParams = {
        from_name: formData.name,
        from_email: formData.email,
        phone_number: formData.phone,
        message: formData.message,
        reply_to: formData.email,
        to_email: "mmufeed493@gmail.com",
      };

      await emailjs.send(serviceId, templateId, templateParams, publicKey);

      // Record rate limit
      storedRateLimit[normalizedEmail] = today;
      localStorage.setItem("email_sent_data", JSON.stringify(storedRateLimit));

      setStatus({
        state: "success",
        message: "Your message has been received with distinction. An artisanal advisor will connect with you.",
      });
      setFormData({ name: "", phone: "", email: "", message: "" });
    } catch (err) {
      console.error("EmailJS transmission error:", err);
      setStatus({
        state: "error",
        message: "Unable to transmit inquiry at this moment. Please reach out directly via WhatsApp or phone.",
      });
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto mt-10 sm:mt-16">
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
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Lord Alexander"
                className="w-full h-12 sm:h-auto px-4 sm:py-3 rounded-xl bg-atrab-black/60 border border-atrab-gold/20 text-atrab-cream placeholder-atrab-cream/30 focus:border-atrab-gold focus:outline-none focus:ring-1 focus:ring-atrab-gold transition-all text-base sm:text-sm placeholder:text-[14px] sm:placeholder:text-sm"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-[10.5px] sm:text-xs font-sans sm:font-cinzel font-semibold sm:font-normal uppercase tracking-[0.14em] sm:tracking-wider leading-snug text-atrab-gold/90 sm:text-atrab-gold/80 mb-1.5 sm:mb-2 pl-0.5 sm:pl-0">
                Contact Number *
              </label>
              <input
                type="tel"
                name="phone"
                required
                pattern="[0-9+ ]{10,15}"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className="w-full h-12 sm:h-auto px-4 sm:py-3 rounded-xl bg-atrab-black/60 border border-atrab-gold/20 text-atrab-cream placeholder-atrab-cream/30 focus:border-atrab-gold focus:outline-none focus:ring-1 focus:ring-atrab-gold transition-all text-base sm:text-sm placeholder:text-[14px] sm:placeholder:text-sm"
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
              value={formData.email}
              onChange={handleChange}
              placeholder="alexander@domain.com"
              className="w-full h-12 sm:h-auto px-4 sm:py-3 rounded-xl bg-atrab-black/60 border border-atrab-gold/20 text-atrab-cream placeholder-atrab-cream/30 focus:border-atrab-gold focus:outline-none focus:ring-1 focus:ring-atrab-gold transition-all text-base sm:text-sm placeholder:text-[14px] sm:placeholder:text-sm"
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
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell us what accords you adore — oudh, ambery warmth, crisp aldehydes, or custom bottle engraving..."
              className="w-full min-h-[120px] px-4 py-3 rounded-xl bg-atrab-black/60 border border-atrab-gold/20 text-atrab-cream placeholder-atrab-cream/30 focus:border-atrab-gold focus:outline-none focus:ring-1 focus:ring-atrab-gold transition-all text-base sm:text-sm placeholder:text-[14px] sm:placeholder:text-sm leading-relaxed resize-none"
            />
          </div>

          {/* Status Message */}
          {status.message && (
            <div
              className={`p-3.5 sm:p-4 rounded-xl flex items-start sm:items-center gap-3 text-[13px] sm:text-sm leading-relaxed ${
                status.state === "error"
                  ? "bg-red-950/40 border border-red-500/30 text-red-200"
                  : status.state === "success"
                  ? "bg-emerald-950/40 border border-emerald-500/30 text-emerald-200"
                  : "bg-atrab-gold/10 border border-atrab-gold/30 text-atrab-gold"
              }`}
            >
              {status.state === "error" ? (
                <AlertCircle className="w-5 h-5 shrink-0 text-red-400" />
              ) : status.state === "success" ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-400" />
              ) : (
                <Sparkles className="w-5 h-5 shrink-0 text-atrab-gold animate-spin" />
              )}
              <span>{status.message}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={status.state === "loading"}
            className="w-full h-12 sm:h-auto sm:py-4 px-4 mt-1 sm:mt-0 rounded-xl font-sans sm:font-cinzel text-[12px] sm:text-xs tracking-[0.16em] sm:tracking-[0.2em] uppercase font-semibold text-atrab-black bg-gradient-to-r from-atrab-gold via-atrab-lightgold to-atrab-gold shadow-lg shadow-atrab-gold/20 hover:shadow-atrab-gold/40 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status.state === "loading" ? (
              <span>Transmitting Request...</span>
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
