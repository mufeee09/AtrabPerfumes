import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Sparkles, MessageCircle, Phone, ArrowUpRight } from "lucide-react";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    window.addEventListener("scroll", handleScroll);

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
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
          scrolled
            ? "py-3 bg-[#121212]/85 backdrop-blur-xl border-b border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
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
            <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full overflow-hidden p-0.5 border border-white/30 group-hover:border-amber-400/80 transition-all duration-500 shadow-[0_4px_20px_rgba(0,0,0,0.6)]">
              <img
                src="/images/1000211810-removebg-preview.webp"
                alt="Atrab Aromatics Logo"
                className="w-full h-full object-cover rounded-full group-hover:scale-110 group-hover:rotate-12 transition-transform duration-700"
              />
            </div>
            <div className="flex flex-col text-left">
              <span className="font-display tracking-[0.25em] text-sm sm:text-base font-medium text-white uppercase group-hover:text-amber-200 transition-colors">
                ATRAB AROMATICS
              </span>
              <span className="text-[9px] uppercase tracking-[0.35em] text-amber-200/60 font-serif -mt-0.5">
                Haute Parfumerie
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 lg:gap-10">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className="relative text-xs uppercase tracking-[0.22em] text-white/80 hover:text-white font-medium py-1 transition-colors group"
              >
                {link.name}
                <span className="absolute left-0 bottom-0 w-0 h-[1.5px] bg-gradient-to-r from-amber-400 via-white to-amber-200 group-hover:w-full transition-all duration-300 ease-out" />
              </a>
            ))}
          </nav>

          {/* Action Concierge Button */}
          <div className="hidden lg:flex items-center gap-4">
            <a
              href="https://wa.me/916360751727?text=Hello%20Atrab%20Aromatics,%20I%20would%20like%20to%20inquire%20about%20your%20bespoke%20fragrances"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-amber-300/40 text-[11px] uppercase tracking-widest text-amber-100 bg-amber-500/10 hover:bg-amber-400/20 hover:border-amber-300 transition-all duration-300 shadow-sm"
            >
              <MessageCircle className="w-3.5 h-3.5 text-amber-300" />
              <span>Concierge</span>
            </a>
          </div>

          {/* Mobile Hamburger Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-white hover:text-amber-300 transition-colors focus:outline-none"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer Sheet */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-40 bg-black/80 backdrop-blur-2xl md:hidden flex flex-col justify-between pt-28 pb-10 px-8"
          >
            {/* Background Decorative Gradient */}
            <div className="absolute top-1/4 -right-20 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

            {/* Menu Links */}
            <div className="flex flex-col gap-6 relative z-10">
              <span className="text-[10px] uppercase tracking-[0.4em] text-amber-300/70 font-mono">
                Navigation
              </span>
              {navLinks.map((link, index) => (
                <motion.a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.08 * (index + 1), duration: 0.4 }}
                  className="text-2xl font-serif text-white hover:text-amber-300 flex items-center justify-between border-b border-white/10 pb-3"
                >
                  <span>{link.name}</span>
                  <ArrowUpRight className="w-5 h-5 text-amber-300/60" />
                </motion.a>
              ))}
            </div>

            {/* Mobile Footer & Quick Concierge */}
            <div className="relative z-10 pt-6 border-t border-white/10 flex flex-col gap-4">
              <div className="flex gap-3">
                <a
                  href="https://wa.me/916360751727?text=Hello%20Atrab%20Aromatics"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500/20 border border-amber-300/30 text-amber-200 text-xs uppercase tracking-wider font-medium"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
                <a
                  href="tel:+916360751727"
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/10 border border-white/20 text-white text-xs uppercase tracking-wider font-medium"
                >
                  <Phone className="w-4 h-4" />
                  Call Us
                </a>
              </div>
              <p className="text-[11px] text-center tracking-widest text-white/50 uppercase font-serif">
                ATRAB AROMATICS • Where Luxury Meets Legacy
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Notice Toast */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[1000] px-5 py-3 rounded-full bg-black/90 border border-amber-400/40 text-amber-100 text-xs sm:text-sm tracking-wide shadow-2xl backdrop-blur-xl flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-amber-300 flex-shrink-0 animate-pulse" />
            <span>{notice}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
