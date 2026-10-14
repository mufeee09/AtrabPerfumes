import React from "react";
import { Sparkles, ArrowUp, Phone, MessageSquare } from "lucide-react";
import { useSiteContent } from "../context/SiteContentContext";

// Crisp inline SVGs for brand logos not in lucide
const InstagramIcon = () => (
  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

const FacebookIcon = () => (
  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
    <path d="M9 8H6v4h3v12h5V12h3.642L18 8h-4V6.333C14 5.374 14.5 5 15.667 5H18V0h-3.808C10.597 0 9 1.583 9 4.615V8z" />
  </svg>
);

export default function Footer({ fromColor = "#121214" }) {
  const currentYear = new Date().getFullYear();
  const { content } = useSiteContent();
  const f = content?.footer || {};

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cleanWhatsappNumber = (f.whatsappNumber || "919967160759").replace(/\D/g, "");
  const cleanPhoneNumber = (f.directPhone || f.whatsappNumber || "919967160759").replace(/\D/g, "");

  const maisonLinks = f.maisonLinks && f.maisonLinks.length > 0 ? f.maisonLinks : [
    { label: "Our History & Craft", href: "#about" },
    { label: "Artisanal Distillation", href: "#about" },
    { label: "Master Perfumer Vision", href: "#about" },
    { label: "The Visual Archive", href: "#gallery" },
  ];

  const creationsLinks = f.creationsLinks && f.creationsLinks.length > 0 ? f.creationsLinks : [
    { label: "Parfum Pure Concentré", href: "#products" },
    { label: "Attar Dehn Al Oudh", href: "#products" },
    { label: "Eau de Parfum", href: "#products" },
    { label: "Bespoke Flacons", href: "#products" },
  ];

  const assuranceItems = f.assuranceItems && f.assuranceItems.length > 0 ? f.assuranceItems : [
    "100% Pure Essential Oils",
    "Non-Alcoholic Formulations",
    "Pan-India Secured Delivery",
    "Authenticity Guaranteed",
  ];

  return (
    <footer
      style={{
        background: `linear-gradient(180deg, ${fromColor} 0%, #0a0a0b 100%)`,
      }}
      className="relative pt-10 sm:pt-12 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:pb-16 overflow-hidden border-0 border-t-0"
    >
      {/* Background ambient radiance - lowered so it never touches the top seam */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 w-3/4 h-28 bg-atrab-gold/[0.03] blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Top brand hero row */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 sm:gap-8 pb-8 sm:pb-12 border-b border-white/5">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 text-center sm:text-left">
            <img
              src={f.logo || "/logos/logo.png"}
              alt="Atrab Aromatics Insignia"
              className="h-14 sm:h-16 w-auto object-contain drop-shadow-[0_0_15px_rgba(212,175,55,0.3)] mx-auto sm:mx-0"
              onError={(e) => {
                e.target.src = "/logos/logo.png";
              }}
            />
            <div>
              <span className="font-cinzel text-lg sm:text-xl tracking-[0.2em] sm:tracking-[0.25em] text-atrab-gold block font-semibold">
                {f.brandName || "ATRAB AROMATICS"}
              </span>
              <p className="font-serif italic text-xs text-atrab-cream/60 mt-0.5">
                {f.motto || "Where Luxury Meets Legacy"}
              </p>
            </div>
          </div>

          {/* Social connections */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Instagram */}
            <a
              href={f.instagramUrl || "https://www.instagram.com/atrab_aromatics"}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-atrab-gold/30 flex items-center justify-center text-atrab-gold hover:text-white hover:border-transparent hover:bg-gradient-to-tr hover:from-[#f09433] hover:via-[#dc2743] hover:to-[#bc1888] hover:shadow-[0_0_15px_rgba(220,39,67,0.5)] hover:-translate-y-1 transition-all duration-300"
            >
              <InstagramIcon />
            </a>

            {/* WhatsApp */}
            <a
              href={`https://wa.me/${cleanWhatsappNumber || "919967160759"}?text=Hello%20Atrab%20Aromatics%2C%20I%20would%20like%20to%20inquire%20about%20your%20fragrances`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-atrab-gold/30 flex items-center justify-center text-atrab-gold hover:text-white hover:border-transparent hover:bg-[#25D366] hover:shadow-[0_0_15px_rgba(37,211,102,0.5)] hover:-translate-y-1 transition-all duration-300"
            >
              <MessageSquare className="w-5 h-5" />
            </a>

            {/* Phone */}
            <a
              href={`tel:+${cleanPhoneNumber || "919967160759"}`}
              aria-label="Direct Phone Line"
              className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-atrab-gold/30 flex items-center justify-center text-atrab-gold hover:text-atrab-black hover:bg-atrab-gold hover:shadow-[0_0_15px_rgba(212,175,55,0.5)] hover:-translate-y-1 transition-all duration-300"
            >
              <Phone className="w-5 h-5" />
            </a>

            {/* Facebook */}
            <a
              href={f.facebookUrl || "https://www.facebook.com"}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-atrab-gold/30 flex items-center justify-center text-atrab-gold hover:text-white hover:border-transparent hover:bg-[#1877F2] hover:shadow-[0_0_15px_rgba(24,119,242,0.5)] hover:-translate-y-1 transition-all duration-300"
            >
              <FacebookIcon />
            </a>

            {/* Back to top */}
            <button
              onClick={scrollToTop}
              aria-label="Scroll to top"
              className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-atrab-gold/30 flex items-center justify-center text-atrab-gold hover:bg-atrab-gold/10 hover:-translate-y-1 transition-all duration-300 ml-1 sm:ml-2"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Column Cartier Editorial Links */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-9 sm:gap-8 py-9 sm:py-12 border-b border-white/5 text-xs">
          <div>
            <h4 className="font-cinzel tracking-widest uppercase text-atrab-gold mb-3 sm:mb-4 font-semibold">
              {f.maisonTitle || "The Maison"}
            </h4>
            <ul className="space-y-2.5 sm:space-y-2 leading-snug text-atrab-cream/70 font-light">
              {maisonLinks.map((item, idx) => (
                <li key={idx}>
                  <a href={item.href || "#about"} className="hover:text-atrab-gold transition-colors">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-cinzel tracking-widest uppercase text-atrab-gold mb-3 sm:mb-4 font-semibold">
              {f.creationsTitle || "Creations"}
            </h4>
            <ul className="space-y-2.5 sm:space-y-2 leading-snug text-atrab-cream/70 font-light">
              {creationsLinks.map((item, idx) => (
                <li key={idx}>
                  <a href={item.href || "#products"} className="hover:text-atrab-gold transition-colors">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-cinzel tracking-widest uppercase text-atrab-gold mb-3 sm:mb-4 font-semibold">
              {f.boutiquesTitle || "Boutiques"}
            </h4>
            <ul className="space-y-2.5 sm:space-y-2 leading-snug text-atrab-cream/70 font-light">
              {(content?.contact?.locations && content.contact.locations.length > 0) ? (
                content.contact.locations.map((loc, idx) => (
                  <React.Fragment key={loc.id || idx}>
                    <li className={idx > 0 ? "pt-2" : ""}><span className="text-atrab-cream">{loc.name}</span></li>
                    <li className="text-atrab-cream/50">{loc.address}</li>
                  </React.Fragment>
                ))
              ) : (
                <>
                  <li><span className="text-atrab-cream">Mumbai Flagship</span></li>
                  <li className="text-atrab-cream/50">Grant Road East, Mumbai 400007</li>
                  <li className="pt-2"><span className="text-atrab-cream">Melvisharam Atelier</span></li>
                  <li className="text-atrab-cream/50">C. Abdul Hakeem College Rd, 632509</li>
                </>
              )}
            </ul>
          </div>

          <div>
            <h4 className="font-cinzel tracking-widest uppercase text-atrab-gold mb-3 sm:mb-4 font-semibold">
              {f.assuranceTitle || "Assurance"}
            </h4>
            <ul className="space-y-2.5 sm:space-y-2 leading-snug text-atrab-cream/70 font-light">
              {assuranceItems.map((point, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <Sparkles className="w-3 h-3 mt-0.5 shrink-0 text-atrab-gold" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Laser divider line */}
        <div className="laser-divider my-6" />

        {/* Copyright notice & tagline */}
        <div className="flex flex-col sm:flex-row items-center justify-between text-center text-xs text-atrab-cream/50 gap-2.5 sm:gap-4">
          <p>© {currentYear} {f.copyright || "Atrab Aromatics. All Rights Reserved. Crafted for Olfactory Royalty."}</p>
          <p className="font-cinzel tracking-wider text-[10px] sm:text-[11px] text-atrab-gold/80">
            {f.bottomTagline || "CRAFTED FOR PERFECTION & ELEGANCE"}
          </p>
        </div>
      </div>
    </footer>
  );
}
