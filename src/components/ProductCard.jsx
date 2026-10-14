import React, { useState, useEffect, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Sparkles, Clock, Compass, ChevronLeft, ChevronRight, ChevronDown, Layers, ShieldCheck } from "lucide-react";
import confetti from "canvas-confetti";

export default function ProductCard({ product, onBuyNow }) {
  const [selectedVolume, setSelectedVolume] = useState(product.volumeOptions[1] || product.volumeOptions[0]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef(null);
  const isInView = useInView(cardRef, { amount: 0.3 });

  // Auto-play slideshow while the card is on screen and not hovered.
  // A fresh timeout per slide means a manual change restarts the countdown,
  // so the image never jumps right after the user clicks.
  useEffect(() => {
    if (isHovered || !isInView || product.images.length <= 1) return;

    const timer = setTimeout(() => {
      setCurrentImageIndex((prev) => (prev + 1) % product.images.length);
    }, 3500);

    return () => clearTimeout(timer);
  }, [currentImageIndex, isHovered, isInView, product.images.length]);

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
      ref={cardRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col rounded-3xl bg-[#1d1e22] border border-white/10 hover:border-amber-300/40 shadow-[0_8px_32px_rgba(0,0,0,0.35)] hover:shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-[border-color,box-shadow] duration-500 overflow-hidden"
    >
      {/* Top Badge (Bestseller / Summer Signature) */}
      {product.badge && (
        <div className="absolute top-3.5 left-3.5 z-20">
          <span className="inline-block px-2.5 py-1 rounded-full text-[9px] font-semibold tracking-[0.18em] uppercase whitespace-nowrap bg-black/65 backdrop-blur-md text-amber-200 border border-amber-300/30">
            {product.badge}
          </span>
        </div>
      )}

      {/* Image Showcase Container */}
      <div className="relative w-full aspect-[4/5] xl:aspect-square bg-black/40 overflow-hidden">
        {/* Bottom fade so dots stay legible and image blends into the card */}
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent z-10 pointer-events-none" />
        
        {/* All images stay mounted & preloaded; only opacity changes -> smooth crossfade every time */}
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
          {product.images.map((src, idx) => {
            const isActive = idx === currentImageIndex;
            return (
              <img
                key={src + idx}
                src={src}
                alt={isActive ? `${product.name} - Flacon view` : ""}
                aria-hidden={!isActive}
                className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-[opacity,transform] duration-700 ease-out ${
                  isActive ? "opacity-100 scale-100" : "opacity-0 scale-[1.04]"
                }`}
                loading={idx === 0 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
              />
            );
          })}
        </div>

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
      <div className="p-5 2xl:p-6 flex flex-col flex-grow text-left">

        {/* Tagline (single line, same height on every card) */}
        <span className="block truncate text-[10px] font-serif uppercase tracking-[0.22em] text-amber-200/80">
          {product.tagline}
        </span>

        {/* Name */}
        <h3 className="mt-2 truncate text-[22px] leading-tight font-serif font-medium text-white group-hover:text-amber-100 transition-colors tracking-wide">
          {product.name}
        </h3>

        {/* Concentration */}
        <span className="mt-1.5 block truncate text-[10px] font-mono uppercase tracking-wider text-white/45">
          {product.concentration}
        </span>

        {/* Short Description (always reserves 2 lines) */}
        <p className="mt-3 min-h-[3.25em] text-[13px] text-white/60 font-light leading-relaxed line-clamp-2">
          {product.description}
        </p>

        {/* Yusuf Bhai Inspired Olfactory Pyramid Accordion */}
        <div className="mt-4 pt-3 border-t border-white/10">
          <button
            onClick={() => setShowNotes(!showNotes)}
            aria-expanded={showNotes}
            className="flex items-center justify-between w-full text-left text-[11px] uppercase tracking-[0.16em] whitespace-nowrap text-amber-300 hover:text-amber-200 transition-colors py-1 cursor-pointer focus:outline-none"
          >
            <span className="flex items-center gap-2">
              <Layers className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              {showNotes ? "Hide Notes" : "Fragrance Notes"}
            </span>
            <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-300 ${showNotes ? "rotate-180" : ""}`} />
          </button>

          {/* CSS grid-rows accordion: no JS height measuring, no padding jump */}
          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
              showNotes ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
            }`}
            aria-hidden={!showNotes}
            inert={!showNotes}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="mt-2 p-3 rounded-xl bg-black/20 border border-white/5 text-[11px] text-white/70 space-y-2">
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
              </div>
            </div>
          </div>
        </div>

        {/* Volume Selector Pills */}
        <div className="mt-4">
          <span className="text-[10px] uppercase tracking-widest text-white/40 block mb-2.5 font-mono">
            Select Flacon Size
          </span>
          <div className="grid grid-cols-3 gap-2">
            {product.volumeOptions.map((vol) => {
              const isSelected = selectedVolume.label === vol.label;
              return (
                <button
                  key={vol.label}
                  onClick={() => setSelectedVolume(vol)}
                  className={`h-12 px-1 rounded-xl text-[13px] leading-tight font-medium tracking-wider transition-all duration-300 border flex flex-col items-center justify-center cursor-pointer ${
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
        <div className="mt-auto pt-5">
        <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="flex flex-col shrink-0">
            <span className="text-[10px] uppercase tracking-[0.2em] text-white/40 leading-none">Total</span>
            <span className="mt-1.5 flex items-baseline gap-[3px] leading-none text-white">
              <span className="font-sans text-[15px] font-medium text-amber-200/90">₹</span>
              <span className="font-serif text-[24px] font-semibold tracking-normal tabular-nums">
                {selectedVolume.price}
              </span>
            </span>
          </div>

          <button
            onClick={handleCheckoutClick}
            className="flex-1 max-w-[170px] h-11 px-4 rounded-full bg-white hover:bg-amber-100 text-black font-semibold text-[11px] uppercase tracking-[0.16em] whitespace-nowrap transition-all duration-300 shadow-[0_4px_20px_rgba(255,255,255,0.15)] hover:shadow-[0_6px_25px_rgba(255,255,255,0.3)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-center"
          >
            Order Now
          </button>
        </div>
        </div>

      </div>
    </motion.div>
  );
}
