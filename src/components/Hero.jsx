import React from "react";
import { motion } from "framer-motion";
import { Sparkles, ChevronDown, Award, Compass, ShieldCheck } from "lucide-react";
import { useSiteContent } from "../context/SiteContentContext";

export default function Hero() {
  const { content } = useSiteContent();
  const heroContent = content?.hero || {};

  const pillText = heroContent.pillText || "Where Luxury Meets Legacy";
  const headlinePart1 = heroContent.headlinePart1 || "Discover Your";
  const headlineAccent = heroContent.headlineAccent || "Signature Scent";
  const subtitle =
    heroContent.subtitle ||
    "Artisanal extrait de parfum sculpted with rare botanicals, noble woods, and precious resins. An unforgettable olfactory footprint.";
  const primaryCta = heroContent.primaryCta || "Explore Collection";
  const secondaryCta = heroContent.secondaryCta || "Our Heritage";

  const scrollToCollection = () => {
    const el = document.getElementById("products");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section
      id="home"
      className="relative min-h-[100svh] w-full flex flex-col items-center justify-center pt-28 sm:pt-24 pb-14 sm:pb-16 px-5 sm:px-6 lg:px-8 overflow-hidden"
    >
      {/* Background Ambient Radial Highlights */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-[radial-gradient(circle,_rgba(245,158,11,0.08)_0%,_rgba(255,255,255,0.02)_40%,_transparent_70%)] pointer-events-none" />
      <div className="absolute bottom-10 -left-20 w-[450px] h-[450px] rounded-full bg-[radial-gradient(circle,_rgba(217,119,6,0.05)_0%,_transparent_70%)] pointer-events-none" />

      {/* Main Hero Content */}
      <div className="relative z-10 max-w-5xl w-full mx-auto text-center flex flex-col items-center sm:mt-6">
        
        {/* Prestige Category Capsule */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-300/30 bg-white/[0.04] backdrop-blur-md mb-6 sm:mb-8"
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-300" />
          <span className="text-[10px] sm:text-xs uppercase tracking-[0.22em] sm:tracking-[0.3em] whitespace-nowrap text-amber-100 font-medium">
            {pillText}
          </span>
        </motion.div>

        {/* Cartier-Inspired Editorial Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.15 }}
          className="text-[40px] sm:text-6xl md:text-7xl lg:text-8xl font-light tracking-tight text-white font-serif leading-[1.1] sm:leading-[1.05]"
        >
          {headlinePart1} <br />
          <span className="font-normal italic font-serif bg-gradient-to-r from-amber-200 via-white to-amber-100 bg-clip-text text-transparent">
            {headlineAccent}
          </span>
        </motion.h1>

        {/* Editorial Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mt-5 sm:mt-8 max-w-2xl text-[15px] sm:text-lg md:text-xl text-white/70 font-light leading-relaxed sm:tracking-wide font-sans"
        >
          {subtitle}
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45 }}
          className="mt-8 sm:mt-12 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full max-w-sm sm:max-w-none sm:w-auto"
        >
          <button
            onClick={scrollToCollection}
            className="group relative w-full sm:w-auto px-8 sm:px-10 py-3.5 sm:py-4 rounded-full bg-white text-black font-semibold text-xs sm:text-sm tracking-[0.2em] uppercase overflow-hidden shadow-[0_10px_30px_rgba(255,255,255,0.2)] hover:shadow-[0_15px_40px_rgba(255,255,255,0.35)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
          >
            {/* Shimmer effect */}
            <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-amber-200/50 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <span className="relative z-10 flex items-center justify-center gap-2">
              {primaryCta}
            </span>
          </button>

          <a
            href="#about"
            className="w-full sm:w-auto px-8 py-3.5 sm:py-4 rounded-full border border-white/20 bg-white/[0.03] backdrop-blur-md text-white/90 hover:text-white hover:border-white/40 text-xs sm:text-sm tracking-[0.2em] uppercase transition-all duration-300 hover:bg-white/[0.08]"
          >
            {secondaryCta}
          </a>
        </motion.div>

        {/* Luxury Trust Pillars (Yusuf Bhai & Cartier inspired) */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="mt-12 sm:mt-20 pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-10 max-w-sm sm:max-w-4xl w-full text-center"
        >
          <div className="flex items-start sm:flex-col sm:items-center gap-4 sm:gap-2 text-left sm:text-center">
            <span className="shrink-0 w-10 h-10 sm:w-auto sm:h-auto rounded-full sm:rounded-none border border-amber-300/25 sm:border-0 bg-white/[0.03] sm:bg-transparent flex items-center justify-center">
              <Award className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-amber-300/80 sm:mb-1" />
            </span>
            <div className="flex flex-col gap-1 sm:gap-2 min-w-0">
              <h4 className="text-[11px] sm:text-xs tracking-[0.18em] sm:tracking-[0.2em] uppercase text-white font-medium">Extrait Concentration</h4>
              <p className="text-[12px] text-white/50 leading-relaxed">25% – 32% pure perfume oils for beast-mode projection</p>
            </div>
          </div>
          <div className="flex items-start sm:flex-col sm:items-center gap-4 sm:gap-2 text-left sm:text-center">
            <span className="shrink-0 w-10 h-10 sm:w-auto sm:h-auto rounded-full sm:rounded-none border border-amber-300/25 sm:border-0 bg-white/[0.03] sm:bg-transparent flex items-center justify-center">
              <Compass className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-amber-300/80 sm:mb-1" />
            </span>
            <div className="flex flex-col gap-1 sm:gap-2 min-w-0">
              <h4 className="text-[11px] sm:text-xs tracking-[0.18em] sm:tracking-[0.2em] uppercase text-white font-medium">Rare Botanicals</h4>
              <p className="text-[12px] text-white/50 leading-relaxed">Sourced from Grasse, Mysore, Madagascar & Bulgaria</p>
            </div>
          </div>
          <div className="flex items-start sm:flex-col sm:items-center gap-4 sm:gap-2 text-left sm:text-center">
            <span className="shrink-0 w-10 h-10 sm:w-auto sm:h-auto rounded-full sm:rounded-none border border-amber-300/25 sm:border-0 bg-white/[0.03] sm:bg-transparent flex items-center justify-center">
              <ShieldCheck className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-amber-300/80 sm:mb-1" />
            </span>
            <div className="flex flex-col gap-1 sm:gap-2 min-w-0">
              <h4 className="text-[11px] sm:text-xs tracking-[0.18em] sm:tracking-[0.2em] uppercase text-white font-medium">Bespoke Curing</h4>
              <p className="text-[12px] text-white/50 leading-relaxed">Aged for 90 days in dark glass casks before bottling</p>
            </div>
          </div>
        </motion.div>

      </div>

      {/* Floating Scroll Indicator */}
      <motion.button
        onClick={scrollToCollection}
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
        className="hidden sm:block absolute bottom-6 left-1/2 -translate-x-1/2 p-2 text-white/40 hover:text-white transition-colors focus:outline-none cursor-pointer"
        aria-label="Scroll down"
      >
        <ChevronDown className="w-5 h-5" />
      </motion.button>
    </section>
  );
}
