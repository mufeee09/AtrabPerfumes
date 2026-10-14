import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Sparkles, MessageCircle, Phone, ArrowUpRight } from "lucide-react";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 40);
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    // Disable right click with luxury toast notice
    const handleContextMenu = (e) => {
      e.preventDefault();
      setNotice("Exclusive olfactory creations deserve exclusive care — right-click is gracefully disabled ✨");
      setTimeout(() => setNotice(null), 3500);
      return false;
    };

    window.addEventListener("contextmenu", handleContextMenu);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("contextmenu", handleContextMenu);
    };
  }, []);

  const navLinks = [
    { name: "Home", href: "#home" },
    { name: "Our Story", href: "#about" },
    { name: "The Collection", href: "#products" },
    { name: "Gallery", href: "#gallery" },
    { name: "Bespoke & Contact", href: "#contact" },
  ];

  const handleNavClick = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transform-gpu will-change-transform transition-all duration-300 ${
          scrolled
            ? "py-3 bg-[#121214]/90 backdrop-blur-md border-b border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
            : "py-5 sm:py-6 bg-gradient-to-b from-black/70 via-black/30 to-transparent backdrop-blur-[2px]"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          
          {/* Brand Logo & Title */}
          <a
            href="#home"
            onClick={(e) => handleNavClick(e, "#home")}
            className="flex items-center gap-3 sm:gap-4 group cursor-pointer focus:outline-none"
          >
            <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden border border-amber-300/40 p-1 bg-black/40 backdrop-blur-md group-hover:border-amber-300 transition-colors shadow-sm">
              <img
                src="/logos/logo.png"
                alt="Atrab Aromatics Insignia"
                className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-base sm:text-xl tracking-[0.25em] text-white uppercase font-medium group-hover:text-amber-200 transition-colors">
                Atrab Aromatics
              </span>
              <span className="text-[9px] tracking-[0.35em] text-amber-200/80 uppercase font-sans font-light">
                Haute Parfumerie
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="relative text-xs uppercase tracking-[0.2em] font-sans text-white/80 hover:text-white transition-colors duration-200 py-1 font-light group"
              >
                {link.name}
                <span className="absolute bottom-0 left-0 w-0 h-[1.5px] bg-gradient-to-r from-amber-400 to-amber-200 group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </nav>

          {/* Desktop Right CTA Action */}
          <div className="hidden sm:flex items-center gap-4">
            <a
              href="#contact"
              onClick={(e) => handleNavClick(e, "#contact")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-amber-300/40 hover:border-amber-300 bg-amber-400/5 hover:bg-amber-400/15 text-amber-100 hover:text-white text-xs tracking-[0.18em] uppercase font-sans transition-all duration-300 hover:shadow-[0_0_20px_rgba(198,160,82,0.25)]"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Concierge</span>
            </a>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-full bg-white/5 border border-white/10 text-white hover:text-amber-200 focus:outline-none transition-colors"
              aria-label="Toggle navigation drawer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </header>

      {/* Mobile Drawer Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-x-0 top-0 pt-24 pb-8 px-6 z-40 bg-[#121214]/95 backdrop-blur-2xl border-b border-white/15 shadow-2xl flex flex-col gap-6 lg:hidden"
          >
            <div className="flex flex-col gap-4">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="text-sm uppercase tracking-[0.2em] text-white/90 hover:text-amber-200 font-serif py-2 border-b border-white/5 flex items-center justify-between"
                >
                  <span>{link.name}</span>
                  <ArrowUpRight className="w-4 h-4 text-amber-300/50" />
                </a>
              ))}
            </div>

            <div className="flex flex-col gap-3 pt-4">
              <a
                href="https://wa.me/919967160759?text=Hello%20Atrab%20Aromatics%2C%20I%20would%20like%20to%20inquire%20about%20your%20fragrances"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 shadow-lg"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Atelier</span>
              </a>

              <a
                href="tel:+919967160759"
                className="w-full py-3 rounded-xl bg-white/5 border border-white/15 text-white text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-amber-300" />
                <span>Call Concierge</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Luxury Right-Click Protection Toast */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] max-w-md w-[90%] px-5 py-4 rounded-2xl bg-black/85 backdrop-blur-xl border border-amber-300/40 text-amber-100 text-xs text-center shadow-[0_15px_40px_rgba(0,0,0,0.8)] flex items-center justify-center gap-3"
          >
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0 animate-pulse" />
            <span className="font-sans leading-relaxed tracking-wide">{notice}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
