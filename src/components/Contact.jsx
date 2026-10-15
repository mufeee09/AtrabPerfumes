import React from "react";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin, Clock, MessageSquare, Sparkles, ArrowUpRight } from "lucide-react";
import { useSiteContent, getLocationMapUrl } from "../context/SiteContentContext";

export default function Contact() {
  const { content } = useSiteContent();
  const c = content?.contact || {};

  const emailsList = c.emails && c.emails.length > 0
    ? c.emails
    : [c.email || "atrabaromatics00@gmail.com"];

  const phonesList = c.phones && c.phones.length > 0
    ? c.phones
    : [c.phone || "+91 63607 51727"];

  const defaultLocations = [
    {
      id: "loc-1",
      name: "Mumbai Boutique",
      address: "11, Monalisa Building, Nahur Road, Mulund West, Mumbai 400080",
    },
    {
      id: "loc-2",
      name: "Melvisharam Boutique",
      address: "13, Kosa Street, Melvisharam, Ranipet District 632509",
    },
  ];
  const locationsList = c.locations && c.locations.length > 0
    ? c.locations
    : defaultLocations;

  return (
    <div className="relative">
      
      {/* Ambient Lighting Orbs */}
      <div className="absolute top-1/3 -left-32 w-96 h-96 rounded-full bg-[radial-gradient(circle,_rgba(245,158,11,0.08)_0%,_transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-10 -right-32 w-96 h-96 rounded-full bg-[radial-gradient(circle,_rgba(255,255,255,0.04)_0%,_transparent_70%)] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-16 lg:mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/[0.04] mb-5 sm:mb-6"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.3em] text-white/90 font-medium">
              {c.kicker || "Atelier & Concierge"}
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-[30px] leading-[1.15] sm:leading-tight sm:text-5xl md:text-6xl font-light text-white font-serif tracking-tight"
          >
            {c.title || "Connect With Our Fragrance House"}
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg text-white/60 font-light leading-relaxed max-w-xl mx-auto"
          >
            {c.subtitle || "Allow our master fragrance evaluators to guide your personal scent journey or prepare a bespoke flacon for your collection."}
          </motion.p>
        </div>

        {/* Contact Information 3-Column Glass Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8 items-start">
          
          {/* Card 1: Email Us */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            whileHover={{ y: -8 }}
            className="group relative px-6 py-7 sm:p-10 rounded-3xl glass-panel-static border border-white/10 hover:border-amber-300/40 shadow-xl transition-[border-color,box-shadow] duration-500 text-center flex flex-col items-center h-full"
          >
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-white/10 to-white/5 border border-white/15 flex items-center justify-center mb-4 sm:mb-6 group-hover:scale-110 group-hover:border-amber-300/50 transition-all duration-500 shadow-md">
              <Mail className="w-6 h-6 sm:w-7 sm:h-7 text-amber-200" />
            </div>

            <h3 className="text-xl font-serif text-white font-medium mb-2">
              Email Atelier
            </h3>
            <p className="text-xs text-white/50 mb-4 sm:mb-6">
              Inquiries, bulk bespoke orders & private consultations
            </p>

            <div className="space-y-2.5 w-full">
              {emailsList.map((em, idx) => (
                <a
                  key={idx}
                  href={`mailto:${em}`}
                  className="block text-sm font-medium text-amber-200 hover:text-white transition-colors tracking-wide underline underline-offset-4 decoration-amber-300/40 break-all"
                >
                  {em}
                </a>
              ))}
            </div>

            <span className="text-[11px] text-white/40 mt-4 font-mono">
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
            className="group relative px-6 py-7 sm:p-10 rounded-3xl glass-panel-static border border-white/10 hover:border-amber-300/40 shadow-xl transition-[border-color,box-shadow] duration-500 text-center flex flex-col items-center h-full"
          >
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-white/10 to-white/5 border border-white/15 flex items-center justify-center mb-4 sm:mb-6 group-hover:scale-110 group-hover:border-amber-300/50 transition-all duration-500 shadow-md">
              <Phone className="w-6 h-6 sm:w-7 sm:h-7 text-amber-200" />
            </div>

            <h3 className="text-xl font-serif text-white font-medium mb-2">
              Concierge Line
            </h3>
            <p className="text-xs text-white/50 mb-4 sm:mb-6">
              Instant fragrance guidance & order dispatch status
            </p>

            <div className="space-y-2 w-full">
              {phonesList.map((ph, idx) => (
                <a
                  key={idx}
                  href={`tel:${ph.replace(/\s+/g, "")}`}
                  className="block text-base font-serif font-bold text-amber-200 hover:text-white transition-colors tracking-wider sm:tracking-widest whitespace-nowrap"
                >
                  {ph}
                </a>
              ))}
            </div>

            <span className="text-[11px] text-white/40 mt-4 font-mono">
              {c.hours || "Mon – Sat: 10:00 AM – 7:00 PM IST"}
            </span>
          </motion.div>

          {/* Card 3: Physical Showrooms */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            whileHover={{ y: -8 }}
            className="group relative px-6 py-7 sm:p-10 rounded-3xl glass-panel-static border border-white/10 hover:border-amber-300/40 shadow-xl transition-[border-color,box-shadow] duration-500 text-center flex flex-col items-center h-full"
          >
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-white/10 to-white/5 border border-white/15 flex items-center justify-center mb-4 sm:mb-6 group-hover:scale-110 group-hover:border-amber-300/50 transition-all duration-500 shadow-md">
              <MapPin className="w-6 h-6 sm:w-7 sm:h-7 text-amber-200" />
            </div>

            <h3 className="text-xl font-serif text-white font-medium mb-2">
              Haute Boutiques
            </h3>
            <p className="text-xs text-white/50 mb-4">
              Experience the essences firsthand
            </p>

            <div className="w-full space-y-3 sm:space-y-4 text-xs text-left">
              {locationsList.map((loc, idx) => {
                const mapUrl = getLocationMapUrl(loc);
                const name = loc.name || `Boutique Atelier #${idx + 1}`;
                return (
                  <a
                    key={loc.id || idx}
                    href={mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${name} in Maps`}
                    className="group/loc flex items-start gap-3 p-3.5 rounded-xl bg-white/[0.03] border border-white/5 hover:border-amber-300/40 hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-amber-300/80" />
                    <span className="flex-1 min-w-0">
                      <span className="block font-semibold text-amber-100 text-[11px] uppercase tracking-wider mb-1">{name}</span>
                      <span className="block text-white/70 leading-relaxed text-[11px]">{loc.address}</span>
                      <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-amber-300/90 group-hover/loc:text-amber-200">
                        Open in Maps
                        <ArrowUpRight className="w-3 h-3 transition-transform group-hover/loc:translate-x-0.5 group-hover/loc:-translate-y-0.5" />
                      </span>
                    </span>
                  </a>
                );
              })}
            </div>
          </motion.div>

        </div>

      </div>
    </div>
  );
}
