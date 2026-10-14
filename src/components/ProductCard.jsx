import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Clock, Compass, ChevronLeft, ChevronRight, Layers, ShieldCheck } from "lucide-react";
import confetti from "canvas-confetti";

export default function ProductCard({ product, onBuyNow }) {
  const [selectedVolume, setSelectedVolume] = useState(product.volumeOptions[1] || product.volumeOptions[0]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Auto-play slideshow when not hovered
  useEffect(() => {
    if (!isHovered || product.images.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % product.images.length);
    }, 2500);

    return () => clearInterval(interval);
  }, [isHovered, product.images.length]);

  const nextImage = (e) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % product.images.length);
  };

  const prevImage = (e) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + product.images.length) % product.images.length);
  };

  const handleCheckoutClick = () => {
    // Trigger celebratory confetti burst
    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.8 },
      colors: ["#c6a052", "#ffffff", "#dfba73"]
    });

    onBuyNow({
      ...product,
      selectedVolume
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col rounded-3xl bg-white/[0.04] backdrop-blur-md transform-gpu will-change-transform border border-white/10 hover:border-amber-300/40 shadow-[0_8px_32px_rgba(0,0,0,0.35)] hover:shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-all duration-500 overflow-hidden"
    >
      {/* Top Badge (Bestseller / Summer Signature) */}
      {product.badge && (
        <div className="absolute top-4 left-4 z-20">
          <span className="px-3 py-1 rounded-full text-[10px] font-medium tracking-widest uppercase bg-black/60 backdrop-blur-md text-amber-200 border border-amber-300/30">
            {product.badge}
          </span>
        </div>
      )}

      {/* Image Showcase Container */}
      <div className="relative w-full h-72 sm:h-80 bg-gradient-to-b from-black/40 via-white/[0.02] to-transparent overflow-hidden flex items-center justify-center p-4">
        
        {/* Active Product Image with Crossfade */}
        <AnimatePresence mode="wait">
          <motion.img
            key={currentImageIndex}
            src={product.images[currentImageIndex]}
            alt={`${product.name} - Flacon view`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="w-full h-full object-contain max-h-72 drop-shadow-[0_15px_25px_rgba(0,0,0,0.7)] group-hover:scale-105 transition-transform duration-700 pointer-events-none"
            loading="lazy" decoding="async"
          />
        </AnimatePresence>

        {/* Carousel Navigation Arrows */}
        {product.images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              aria-label="Previous perfume photo"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white/80 hover:text-white hover:bg-black/80 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 focus:outline-none cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextImage}
              aria-label="Next perfume photo"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white/80 hover:text-white hover:bg-black/80 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 focus:outline-none cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Dot Indicators */}
        {product.images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
            {product.images.map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentImageIndex(idx);
                }}
                className={`transition-all duration-300 rounded-full h-1.5 cursor-pointer ${
                  currentImageIndex === idx
                    ? "w-5 bg-amber-300 shadow-[0_0_8px_#fde68a]"
                    : "w-1.5 bg-white/40 hover:bg-white/70"
                }`}
                aria-label={`Show photo ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Product Details Section */}
      <div className="p-6 sm:p-7 flex flex-col flex-grow text-left">
        
        {/* Concentration & Subtitle */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-serif uppercase tracking-[0.25em] text-amber-200/80">
            {product.tagline}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-wider text-white/40 border border-white/10 px-2 py-0.5 rounded">
            {product.concentration}
          </span>
        </div>

        {/* Name */}
        <h3 className="text-xl sm:text-2xl font-serif font-medium text-white group-hover:text-amber-100 transition-colors tracking-wide">
          {product.name}
        </h3>

        {/* Short Description */}
        <p className="mt-2 text-xs sm:text-sm text-white/60 font-light leading-relaxed line-clamp-2">
          {product.description}
        </p>

        {/* Yusuf Bhai Inspired Olfactory Pyramid Accordion */}
        <div className="mt-4 pt-3 border-t border-white/10">
          <button
            onClick={() => setShowNotes(!showNotes)}
            className="flex items-center justify-between w-full text-left text-xs uppercase tracking-[0.18em] text-amber-300 hover:text-amber-200 transition-colors py-1 cursor-pointer focus:outline-none"
          >
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-300" />
              {showNotes ? "Hide Olfactory Notes" : "Explore Fragrance Notes"}
            </span>
            <span className="text-xs font-mono">{showNotes ? "▲" : "▼"}</span>
          </button>

          <AnimatePresence>
            {showNotes && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden pt-3 text-[11px] text-white/70 space-y-2 bg-black/20 p-3 rounded-xl mt-2 border border-white/5"
              >
                <div>
                  <strong className="text-amber-200 font-serif">Top Notes:</strong>{" "}
                  {product.notes.top.join(" • ")}
                </div>
                <div>
                  <strong className="text-amber-200 font-serif">Heart Notes:</strong>{" "}
                  {product.notes.heart.join(" • ")}
                </div>
                <div>
                  <strong className="text-amber-200 font-serif">Base Notes:</strong>{" "}
                  {product.notes.base.join(" • ")}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[10px] text-white/50">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-300/80" /> Longevity: {product.longevity}
                  </span>
                  <span>Sillage: {product.sillage}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Volume Selector Pills */}
        <div className="mt-5">
          <span className="text-[10px] uppercase tracking-widest text-white/40 block mb-2 font-mono">
            Select Flacon Size
          </span>
          <div className="grid grid-cols-3 gap-2">
            {product.volumeOptions.map((vol) => {
              const isSelected = selectedVolume.label === vol.label;
              return (
                <button
                  key={vol.label}
                  onClick={() => setSelectedVolume(vol)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium tracking-wider transition-all duration-300 border flex flex-col items-center justify-center cursor-pointer ${
                    isSelected
                      ? "bg-white text-black border-white shadow-md font-semibold"
                      : "bg-white/[0.04] text-white/80 border-white/15 hover:border-white/40 hover:bg-white/[0.08]"
                  }`}
                >
                  <span>{vol.label}</span>
                  <span className={`text-[10px] ${isSelected ? "text-black/70" : "text-amber-300/80"}`}>
                    ₹{vol.price}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Price & Direct Purchase Button */}
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-white/40">Total</span>
            <span className="text-2xl font-serif font-bold text-white tracking-tight">
              ₹{selectedVolume.price}
            </span>
          </div>

          <button
            onClick={handleCheckoutClick}
            className="flex-1 py-3.5 px-6 rounded-full bg-white hover:bg-amber-100 text-black font-semibold text-xs uppercase tracking-[0.18em] transition-all duration-300 shadow-[0_4px_20px_rgba(255,255,255,0.15)] hover:shadow-[0_6px_25px_rgba(255,255,255,0.3)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-center"
          >
            Order Now
          </button>
        </div>

      </div>
    </motion.div>
  );
}
