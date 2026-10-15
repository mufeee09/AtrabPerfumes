import React from "react";
import { Sparkles, ArrowUp } from "lucide-react";
import { useSiteContent, getLocationMapUrl, normalizeSocialLinks, getSocialHref } from "../context/SiteContentContext";
import SocialIcon from "./SocialIcon";
import { CLOUDINARY_DEFAULT_LOGO } from "../utils/cloudinary";

export default function Footer({ fromColor = "#121214" }) {
  const currentYear = new Date().getFullYear();
  const { content } = useSiteContent();
  const f = content?.footer || {};

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Admin-managed channels (active only, in admin order)
  const socialLinks = normalizeSocialLinks(f).filter((l) => l.active && l.value);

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
              src={(f.logo && f.logo !== "/logos/logo.png") ? f.logo : CLOUDINARY_DEFAULT_LOGO}
              alt="Atrab Aromatics Insignia"
              className="h-14 sm:h-16 w-auto object-contain drop-shadow-[0_0_15px_rgba(212,175,55,0.3)] mx-auto sm:mx-0"
              onError={(e) => {
                e.target.src = CLOUDINARY_DEFAULT_LOGO;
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
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {socialLinks.map((link) => {
              const href = getSocialHref(link);
              const external = link.type === "url" || link.type === "whatsapp";
              return (
                <a
                  key={link.id}
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  aria-label={link.name}
                  title={link.name}
                  className={`w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full border border-atrab-gold/30 flex items-center justify-center text-atrab-gold hover:text-white hover:border-atrab-gold hover:bg-atrab-gold/10 hover:shadow-[0_0_15px_rgba(212,175,55,0.35)] hover:-translate-y-1 transition-all duration-300 overflow-hidden ${
                    link.icon ? "p-2" : ""
                  }`}
                >
                  <SocialIcon link={link} className={link.icon ? "w-full h-full" : "w-5 h-5"} />
                </a>
              );
            })}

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
                    <li className={idx > 0 ? "pt-2" : ""}>
                      <a
                        href={getLocationMapUrl(loc)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group/floc block hover:text-atrab-gold transition-colors"
                        title={`Open ${loc.name || "this boutique"} in Maps`}
                      >
                        <span className="text-atrab-cream group-hover/floc:text-atrab-gold transition-colors">{loc.name}</span>
                        <span className="block mt-1 text-atrab-cream/50 group-hover/floc:text-atrab-cream/80 underline decoration-atrab-gold/30 underline-offset-2">
                          {loc.address}
                        </span>
                      </a>
                    </li>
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
