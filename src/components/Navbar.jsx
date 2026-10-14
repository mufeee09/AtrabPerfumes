import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Sparkles, MessageCircle, Phone, ArrowUpRight, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function Navbar({ onOpenCart }) {
  const { cartCount } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState(null);
  const [activeHref, setActiveHref] = useState("#home");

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

  // Highlight the link of the section currently in the middle of the screen
  useEffect(() => {
    const sections = navLinks
      .map((l) => document.querySelector(l.href))
      .filter(Boolean);
    if (!sections.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveHref(`#${entry.target.id}`);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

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
        className={`fixed top-0 left-0 right-0 z-50 border-b transition-[height,background-color,border-color,box-shadow] duration-300 ${
          scrolled
            ? "h-16 lg:h-[68px] bg-[#121214]/90 backdrop-blur-md border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
            : "h-[72px] lg:h-[84px] bg-gradient-to-b from-black/70 via-black/30 to-transparent border-transparent"
        }`}
      >
        <div className="h-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-3 xl:grid xl:grid-cols-[1fr_auto_1fr] xl:gap-8">
          
          {/* Brand Logo & Title */}
          <a
            href="#home"
            onClick={(e) => handleNavClick(e, "#home")}
            className="flex items-center gap-2.5 sm:gap-3.5 group cursor-pointer focus:outline-none min-w-0 justify-self-start"
          >
            <div className="relative w-9 h-9 sm:w-11 sm:h-11 xl:w-10 xl:h-10 2xl:w-11 2xl:h-11 rounded-full overflow-hidden border border-amber-300/40 p-1 bg-black/40 backdrop-blur-md group-hover:border-amber-300 transition-colors shadow-sm shrink-0">
              <img
                src="/logos/logo.png"
                alt="Atrab Aromatics Insignia"
                className="w-full h-full object-contain filter drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-serif text-[13px] min-[380px]:text-sm sm:text-lg xl:text-[17px] 2xl:text-lg leading-tight tracking-[0.12em] min-[380px]:tracking-[0.16em] sm:tracking-[0.22em] 2xl:tracking-[0.25em] text-white uppercase font-medium group-hover:text-amber-200 transition-colors whitespace-nowrap">
                Atrab Aromatics
              </span>
              <span className="mt-0.5 text-[8px] sm:text-[9px] tracking-[0.24em] sm:tracking-[0.34em] whitespace-nowrap text-amber-200/80 uppercase font-sans font-light">
                Haute Parfumerie
              </span>
            </div>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden xl:flex items-center justify-center gap-7 2xl:gap-9" aria-label="Primary">
            {navLinks.map((link) => {
              const isActive = activeHref === link.href;
              return (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  aria-current={isActive ? "true" : undefined}
                  className={`relative py-2 whitespace-nowrap text-[11px] 2xl:text-xs uppercase tracking-[0.16em] 2xl:tracking-[0.2em] font-sans transition-colors duration-200 group ${
                    isActive ? "text-white font-normal" : "text-white/65 hover:text-white font-light"
                  }`}
                >
                  {link.name}
                  <span
                    className={`absolute left-0 -bottom-0.5 h-[1.5px] rounded-full bg-gradient-to-r from-amber-400 to-amber-200 transition-[width] duration-300 ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </a>
              );
            })}
          </nav>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 justify-self-end">
            
            {/* Shopping Bag / Cart Icon Button */}
            <button
              onClick={onOpenCart}
              aria-label="View shopping bag"
              className="relative w-10 h-10 md:w-auto md:h-10 justify-center md:px-4 rounded-full border border-amber-300/40 bg-amber-400/5 hover:bg-amber-400/15 text-amber-100 hover:text-white text-xs tracking-[0.14em] uppercase whitespace-nowrap transition-[background-color,color,box-shadow] duration-300 hover:shadow-[0_0_15px_rgba(198,160,82,0.25)] flex items-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-300" />
              <span className="hidden md:inline font-sans font-medium">Bag</span>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 md:static min-w-[18px] h-[18px] md:min-w-5 md:h-5 px-1 rounded-full bg-amber-300 text-black text-[10px] md:text-[11px] font-bold flex items-center justify-center font-mono ring-2 ring-[#121214] md:ring-0">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Desktop Concierge Link */}
            <div className="hidden md:flex xl:hidden 2xl:flex items-center">
              <a
                href="#contact"
                onClick={(e) => handleNavClick(e, "#contact")}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full border border-white/20 hover:border-amber-300/60 bg-white/[0.04] hover:bg-white/[0.08] text-white/90 hover:text-white text-xs tracking-[0.18em] uppercase whitespace-nowrap font-sans transition-[background-color,border-color,color] duration-300"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Concierge</span>
              </a>
            </div>

            {/* Mobile Hamburger Button */}
            <div className="flex xl:hidden items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-white hover:text-amber-200 focus:outline-none transition-colors"
                aria-label="Toggle navigation drawer"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>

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
            className="fixed inset-x-0 top-0 pt-24 pb-8 px-6 z-40 bg-[#121214]/95 backdrop-blur-2xl border-b border-white/15 shadow-2xl flex flex-col gap-6 xl:hidden"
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
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCart();
                }}
                className="w-full py-3.5 rounded-xl border border-amber-300/40 bg-amber-400/10 text-amber-100 font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-amber-300" />
                <span>View Bag ({cartCount})</span>
              </button>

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
