import React, { useState, useRef } from "react";
import { motion, useInView } from "framer-motion";
import { ShoppingBag, ChevronLeft, ChevronRight } from "lucide-react";
import confetti from "canvas-confetti";
import { useCart } from "../context/CartContext";
import { getDefaultVolumeOption } from "../context/SiteContentContext";

export default function ProductCard({ product, onSelectProduct }) {
  const { addToCart } = useCart();
  // Size chosen as "Default Size on Storefront" in the admin (falls back to 50ml)
  const defaultVolume = getDefaultVolumeOption(product);
  const images = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : (product.image ? [product.image] : ["/images/641460.webp"]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef(null);

  const nextImage = (e) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e) => {
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleAddToCartClick = (e) => {
    e.stopPropagation();
    confetti({
      particleCount: 35,
      spread: 55,
      origin: { y: 0.8 },
      colors: ["#c6a052", "#ffffff", "#dfba73"],
    });
    addToCart(product, defaultVolume, 1);
  };

  const handleCardClick = () => {
    if (onSelectProduct) {
      onSelectProduct(product);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.6 }}
      ref={cardRef}
      onClick={handleCardClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="group relative flex flex-col min-w-0 rounded-2xl sm:rounded-3xl bg-[#1d1e22] border border-white/10 hover:border-amber-300/50 shadow-[0_8px_32px_rgba(0,0,0,0.35)] hover:shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-[border-color,box-shadow] duration-500 overflow-hidden cursor-pointer"
    >
      {/* Top Badge (Bestseller / Summer Signature) */}
      {product.badge && (
        <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 right-2.5 sm:right-auto z-20 flex">
          <span className="inline-block max-w-full truncate px-2 sm:px-2.5 py-1 rounded-full text-[8px] sm:text-[9px] leading-none font-semibold tracking-[0.06em] sm:tracking-[0.14em] uppercase bg-black/65 backdrop-blur-md text-amber-200 border border-amber-300/30">
            {product.badge}
          </span>
        </div>
      )}

      {/* Image Showcase Container */}
      <div className="relative w-full aspect-[4/5] xl:aspect-square bg-black/40 overflow-hidden">
        {/* Bottom subtle gradient fade */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent z-10 pointer-events-none" />

        {/* Product Image */}
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
          {images.map((src, idx) => {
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
              />
            );
          })}
        </div>

        {/* Carousel Navigation Arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              aria-label="Previous photo"
              className="hidden sm:block absolute left-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white/80 hover:text-white hover:bg-black/80 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 focus:outline-none cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={nextImage}
              aria-label="Next photo"
              className="hidden sm:block absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 text-white/80 hover:text-white hover:bg-black/80 backdrop-blur-md opacity-0 group-hover:opacity-100 transition-all duration-300 z-20 focus:outline-none cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Dot Indicators */}
        {images.length > 1 && (
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
            {images.map((_, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  setCurrentImageIndex(idx);
                }}
                className={`transition-all duration-300 rounded-full h-1 sm:h-1.5 cursor-pointer ${
                  currentImageIndex === idx
                    ? "w-4 sm:w-5 bg-amber-300 shadow-[0_0_8px_#fde68a]"
                    : "w-1.5 bg-white/40 hover:bg-white/70"
                }`}
                aria-label={`Show photo ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Product Details Section: Title, Description, Price, Add to Cart */}
      <div className="p-3 sm:p-5 flex flex-col flex-grow text-left min-w-0">
        
        {/* Name / Title */}
        <h3 className="text-[15px] sm:text-xl leading-snug font-serif font-medium text-white group-hover:text-amber-100 transition-colors tracking-wide truncate">
          {product.name}
        </h3>

        {/* Short Description */}
        <p className="mt-1 sm:mt-2 text-[11.5px] sm:text-[13px] text-white/60 font-light leading-[1.45] sm:leading-relaxed line-clamp-2 min-h-[2.9em] sm:min-h-[2.7em]">
          {product.description}
        </p>

        {/* Price & Add to Cart Action */}
        <div className="mt-auto pt-3 sm:pt-0">
        <div className="sm:mt-4 pt-3 sm:pt-3.5 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          <div className="flex items-baseline sm:flex-col sm:items-start justify-between">
            <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-white/40">From</span>
            <div className="flex items-baseline gap-0.5 text-white">
              <span className="text-[11px] sm:text-xs font-medium text-amber-200">₹</span>
              <span className="font-serif text-[19px] sm:text-2xl leading-none sm:leading-normal font-semibold tracking-normal tabular-nums">
                {defaultVolume.price}
              </span>
            </div>
          </div>

          <button
            onClick={handleAddToCartClick}
            className="group/btn relative w-full sm:w-auto inline-flex items-center justify-center gap-1.5 sm:gap-2 h-9 sm:h-auto px-3 sm:px-4 sm:py-2.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-[10.5px] sm:text-xs uppercase tracking-[0.08em] sm:tracking-wider whitespace-nowrap transition-all duration-300 shadow-[0_4px_15px_rgba(255,255,255,0.12)] hover:shadow-[0_6px_20px_rgba(255,255,255,0.25)] hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0 text-black" />
            <span>Add to Cart</span>
          </button>
        </div>
        </div>

      </div>
    </motion.div>
  );
}
