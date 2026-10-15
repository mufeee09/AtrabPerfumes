import React, { useState, useRef, useEffect } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ShoppingBag, ChevronLeft, ChevronRight } from "lucide-react";
import confetti from "canvas-confetti";
import { useCart } from "../context/CartContext";
import { getDefaultVolumeOption } from "../context/SiteContentContext";
import { CLOUDINARY_FALLBACK_PRODUCT_IMAGE } from "../utils/cloudinary";

// Slideshow timing
const SLIDE_INTERVAL = 4000; // ms each photo stays on screen
const FADE_DURATION = 0.9; // s cross-fade between photos
const EASE = [0.22, 1, 0.36, 1];

// Small per-product offset so cards in a row don't all change at the same instant
const staggerFor = (id) => {
  const str = String(id ?? "");
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h % 1600;
};

export default function ProductCard({ product, onSelectProduct }) {
  const { addToCart } = useCart();
  // Size chosen as "Default Size on Storefront" in the admin (falls back to 50ml)
  const defaultVolume = getDefaultVolumeOption(product);
  const rawImages = Array.isArray(product.images) && product.images.length > 0
    ? product.images
    : (product.image ? [product.image] : [CLOUDINARY_FALLBACK_PRODUCT_IMAGE]);
  const images = rawImages.map((img) =>
    typeof img === "string" && (img.startsWith("/images/") || img.startsWith("/logos/"))
      ? CLOUDINARY_FALLBACK_PRODUCT_IMAGE
      : img
  );
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [pageVisible, setPageVisible] = useState(() => typeof document === "undefined" || document.visibilityState !== "hidden");
  const [cycle, setCycle] = useState(0); // bumps on every slide change → restarts timer + progress bar
  const cardRef = useRef(null);
  const swipeRef = useRef(null);
  const swipedRef = useRef(false);
  const reduceMotion = useReducedMotion();
  const inView = useInView(cardRef, { amount: 0.4 });

  const hasMany = images.length > 1;
  // Autoplay while the card is on screen and the tab is visible; pause while the mouse is over it (desktop)
  const playing = hasMany && inView && pageVisible && !isHovered;

  const goTo = (idx) => {
    setCurrentImageIndex(((idx % images.length) + images.length) % images.length);
    setCycle((c) => c + 1);
  };

  // Keep index valid if the admin removes photos
  useEffect(() => {
    if (currentImageIndex >= images.length) setCurrentImageIndex(0);
  }, [images.length, currentImageIndex]);

  useEffect(() => {
    const onVis = () => setPageVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // One timer per slide: a manual change restarts the countdown
  useEffect(() => {
    if (!playing) return;
    const delay = SLIDE_INTERVAL + (cycle === 0 ? staggerFor(product.id) : 0);
    const t = setTimeout(() => {
      setCurrentImageIndex((prev) => (prev + 1) % images.length);
      setCycle((c) => c + 1);
    }, delay);
    return () => clearTimeout(t);
  }, [playing, cycle, images.length, product.id]);

  // Warm the next photo so the cross-fade never shows a blank frame
  useEffect(() => {
    if (!hasMany) return;
    const img = new Image();
    img.src = images[(currentImageIndex + 1) % images.length];
  }, [currentImageIndex, hasMany]); // eslint-disable-line react-hooks/exhaustive-deps

  const nextImage = (e) => {
    e.stopPropagation();
    goTo(currentImageIndex + 1);
  };

  const prevImage = (e) => {
    e.stopPropagation();
    goTo(currentImageIndex - 1);
  };

  // Touch swipe on the photo (phones have no arrows)
  const onSwipeStart = (e) => {
    if (!hasMany || e.pointerType === "mouse") return;
    swipeRef.current = { x: e.clientX, y: e.clientY };
    swipedRef.current = false;
  };
  const onSwipeEnd = (e) => {
    const s = swipeRef.current;
    swipeRef.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      swipedRef.current = true;
      goTo(currentImageIndex + (dx < 0 ? 1 : -1));
    }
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
    if (swipedRef.current) {
      swipedRef.current = false; // a swipe is not a tap
      return;
    }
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
      <div
        className="relative w-full aspect-[4/5] xl:aspect-square bg-black/40 overflow-hidden touch-pan-y"
        onPointerDown={onSwipeStart}
        onPointerUp={onSwipeEnd}
        onPointerCancel={() => (swipeRef.current = null)}
      >
        {/* Bottom subtle gradient fade */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent z-10 pointer-events-none" />

        {/* Product Image */}
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105">
          {images.map((src, idx) => {
            const isActive = idx === currentImageIndex;
            return (
              <motion.img
                key={src + idx}
                src={src}
                alt={isActive ? `${product.name} - Flacon view` : ""}
                aria-hidden={!isActive}
                draggable={false}
                onError={(e) => {
                  e.currentTarget.src = CLOUDINARY_FALLBACK_PRODUCT_IMAGE;
                }}
                initial={false}
                // Cross-fade + slow "Ken Burns" settle: the incoming photo eases from a gentle zoom to rest
                animate={
                  isActive
                    ? { opacity: 1, scale: 1, zIndex: 2 }
                    : { opacity: 0, scale: reduceMotion ? 1 : 1.08, zIndex: 1 }
                }
                transition={{
                  opacity: { duration: reduceMotion ? 0.3 : FADE_DURATION, ease: "easeInOut" },
                  scale: isActive
                    ? { duration: reduceMotion ? 0 : SLIDE_INTERVAL / 1000 + FADE_DURATION, ease: EASE }
                    : { duration: 0, delay: FADE_DURATION }, // reset zoom only after it has faded out
                  zIndex: { duration: 0 },
                }}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none will-change-[opacity,transform]"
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
            {images.map((_, idx) => {
              const isActive = currentImageIndex === idx;
              return (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    goTo(idx);
                  }}
                  className={`relative overflow-hidden transition-all duration-300 rounded-full h-1 sm:h-1.5 cursor-pointer ${
                    isActive ? "w-5 sm:w-6 bg-white/30" : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                  aria-label={`Show photo ${idx + 1}`}
                  aria-current={isActive ? "true" : undefined}
                >
                  {isActive && (
                    <motion.span
                      key={`${cycle}-${playing}`}
                      className="absolute inset-y-0 left-0 rounded-full bg-amber-300 shadow-[0_0_8px_#fde68a]"
                      initial={{ width: playing && !reduceMotion ? "0%" : "100%" }}
                      animate={{ width: "100%" }}
                      transition={{ duration: playing && !reduceMotion ? SLIDE_INTERVAL / 1000 : 0, ease: "linear" }}
                    />
                  )}
                </button>
              );
            })}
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
