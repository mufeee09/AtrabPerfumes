import React from "react";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin, Clock, MessageSquare, Sparkles } from "lucide-react";

export default function Contact() {
  return (
    <section id="contact" className="relative py-28 sm:py-36 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#121212] via-[#1a1a1a] to-[#161616] overflow-hidden">
      
      {/* Ambient Lighting Orbs */}
      <div className="absolute top-1/3 -left-32 w-96 h-96 rounded-full bg-amber-500/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-10 -right-32 w-96 h-96 rounded-full bg-white/5 blur-[120px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/[0.04] backdrop-blur-md mb-6"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.3em] text-white/90 font-medium">
              Atelier & Concierge
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl md:text-6xl font-light text-white font-serif tracking-tight"
          >
            Connect With Our <span className="italic text-amber-200">Fragrance House</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-5 text-sm sm:text-base md:text-lg text-white/60 font-light leading-relaxed max-w-xl mx-auto"
          >
            Allow our master fragrance evaluators to guide your personal scent journey or prepare a bespoke flacon for your collection.
          </motion.p>
        </div>

        {/* Contact Information 3-Column Glass Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          
          {/* Card 1: Email Us */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            whileHover={{ y: -8 }}
            className="group relative p-8 sm:p-10 rounded-3xl glass-panel border border-white/10 hover:border-amber-300/40 shadow-xl transition-all duration-500 text-center flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-white/10 to-white/5 border border-white/15 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:border-amber-300/50 transition-all duration-500 shadow-md">
              <Mail className="w-7 h-7 text-amber-200" />
            </div>

            <h3 className="text-xl font-serif text-white font-medium mb-2">
              Email Atelier
            </h3>
            <p className="text-xs text-white/50 mb-6">
              Inquiries, bulk bespoke orders & private consultations
            </p>

            <a
              href="mailto:atrabaromatics00@gmail.com"
              className="text-sm font-medium text-amber-200 hover:text-white transition-colors tracking-wide underline underline-offset-4 decoration-amber-300/40 break-all"
            >
              atrabaromatics00@gmail.com
            </a>
            <span className="text-[11px] text-white/40 mt-3 font-mono">
              Typical response: within 24 hours
            </span>
          </motion.div>

          {/* Card 2: Call Us */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.15 }}
            whileHover={{ y: -8 }}
            className="group relative p-8 sm:p-10 rounded-3xl glass-panel border border-white/10 hover:border-amber-300/40 shadow-xl transition-all duration-500 text-center flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-white/10 to-white/5 border border-white/15 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:border-amber-300/50 transition-all duration-500 shadow-md">
              <Phone className="w-7 h-7 text-amber-200" />
            </div>

            <h3 className="text-xl font-serif text-white font-medium mb-2">
              Concierge Line
            </h3>
            <p className="text-xs text-white/50 mb-6">
              Instant fragrance guidance & order dispatch status
            </p>

            <a
              href="tel:+916360751727"
              className="text-base font-serif font-bold text-amber-200 hover:text-white transition-colors tracking-widest"
            >
              +91 63607 51727
            </a>
            <span className="text-[11px] text-white/40 mt-3 font-mono">
              Mon – Sat: 10:00 AM – 7:00 PM IST
            </span>
          </motion.div>

          {/* Card 3: Physical Showrooms */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            whileHover={{ y: -8 }}
            className="group relative p-8 sm:p-10 rounded-3xl glass-panel border border-white/10 hover:border-amber-300/40 shadow-xl transition-all duration-500 text-center flex flex-col items-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-white/10 to-white/5 border border-white/15 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:border-amber-300/50 transition-all duration-500 shadow-md">
              <MapPin className="w-7 h-7 text-amber-200" />
            </div>

            <h3 className="text-xl font-serif text-white font-medium mb-2">
              Haute Boutiques
            </h3>
            <p className="text-xs text-white/50 mb-4">
              Experience the essences firsthand
            </p>

            <div className="w-full space-y-4 text-xs text-left">
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <p className="font-semibold text-amber-100 text-[11px] uppercase tracking-wider mb-1">
                  Mumbai Boutique
                </p>
                <p className="text-white/60 leading-relaxed text-[11px]">
                  11, Monalisa Building, Nahur Road, Mulund West, Mumbai 400080
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5">
                <p className="font-semibold text-amber-100 text-[11px] uppercase tracking-wider mb-1">
                  Melvisharam Boutique
                </p>
                <p className="text-white/60 leading-relaxed text-[11px]">
                  13, Kosa Street, Melvisharam, Ranipet District 632509
                </p>
              </div>
            </div>
          </motion.div>

        </div>

      </div>
    </section>
  );
}
