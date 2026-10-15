import React, { useState, useEffect, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ShoppingBag, Sparkles, Clock, Compass, Layers, ShieldCheck, Plus, Minus, Check } from "lucide-react";
import confetti from "canvas-confetti";
import Footer from "./Footer";
import { useCart } from "../context/CartContext";
import { normalizeProduct, getDefaultVolumeOption, getVisibleNoteTiers, useSiteContent } from "../context/SiteContentContext";
import { CLOUDINARY_DEFAULT_LOGO } from "../utils/cloudinary";

export default function ProductDetails({ product: rawProduct, onBack, onOpenCart, onBuyNow }) {
  const { addToCart, cartCount } = useCart();
  const { content } = useSiteContent();
  const logo = (content?.header?.logo && content?.header?.logo !== "/logos/logo.png")
    ? content.header.logo
    : CLOUDINARY_DEFAULT_LOGO;
  const brandName = content?.header?.brandName || "Atrab Aromatics";
  // Admin-created flacons (and products restored from browser history) may use
  // the older data shape — normalise so every field below is always present.
  const product = useMemo(() => normalizeProduct(rawProduct), [rawProduct]);
  const [selectedVolume, setSelectedVolume] = useState(() => getDefaultVolumeOption(product));
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [addedSuccess, setAddedSuccess] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setActiveImageIndex(0);
    setSelectedVolume(getDefaultVolumeOption(product));
    setQuantity(1);
  }, [product]);

  const imageCount = product.images.length;
  const showImage = (idx) => setActiveImageIndex((idx + imageCount) % imageCount);

  // Swipe between photos on touch screens
  const touchStart = useRef(null);
  const handleTouchStart = (e) => {
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };
  const handleTouchEnd = (e) => {
    if (!touchStart.current || imageCount <= 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) < 35 || Math.abs(dx) < Math.abs(dy)) return;
    showImage(activeImageIndex + (dx < 0 ? 1 : -1));
  };

  // Only active tiers that have notes (core Top/Heart/Base + any admin extras), in admin order
  const noteRows = getVisibleNoteTiers(product).map((t) => ({ label: t.label, notes: t.notes }));

  const handleAddToCart = () => {
    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.8 },
      colors: ["#c6a052", "#ffffff", "#dfba73"],
    });
    addToCart(product, selectedVolume, quantity);
    setAddedSuccess(true);
    setTimeout(() => setAddedSuccess(false), 2500);
  };

  const handleDirectOrder = () => {
    onBuyNow({
      items: [
        {
          name: product.name,
          selectedVolume,
          quantity,
        },
      ],
      totalAmount: selectedVolume.price * quantity,
      description: `Purchase of ${product.name} (${selectedVolume.label} x${quantity})`,
    });
  };

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #2c2d32 0%, #1c1d21 25%, #141416 60%, #0e0e10 100%)",
      }}
      className="min-h-screen text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black flex flex-col"
    >
      {/* Top Floating Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#121214]/85 backdrop-blur-md border-b border-white/10 py-3 sm:py-4 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          
          {/* Back Navigation Button */}
          <button
            onClick={onBack}
            className="group shrink-0 inline-flex items-center gap-2 sm:gap-2.5 h-10 px-3.5 sm:px-5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-white text-[11px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.18em] whitespace-nowrap font-sans transition-all duration-300 hover:border-amber-300/60 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0 text-amber-300 transition-transform duration-300 group-hover:-translate-x-1" />
            <span>Back</span>
          </button>

          {/* Center Brand Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={logo}
              alt={`${brandName} Insignia`}
              onError={(e) => {
                e.currentTarget.src = CLOUDINARY_DEFAULT_LOGO;
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
            />
            <span className="font-serif text-sm sm:text-lg tracking-[0.25em] text-white uppercase font-medium hidden sm:inline-block">
              {brandName}
            </span>
          </div>

          {/* Cart Icon in Header */}
          <button
            onClick={onOpenCart}
            aria-label="View shopping bag"
            className="shrink-0 relative inline-flex items-center justify-center gap-2 w-10 sm:w-auto h-10 sm:px-4 rounded-full border border-amber-300/40 bg-amber-400/5 hover:bg-amber-400/15 text-amber-100 hover:text-white text-xs tracking-wider uppercase transition-all duration-300 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline">Bag</span>
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 sm:static min-w-[18px] h-[18px] sm:min-w-5 sm:h-5 px-1 rounded-full bg-amber-300 text-black text-[10px] sm:text-[11px] font-bold flex items-center justify-center font-mono ring-2 ring-[#121214] sm:ring-0">
                {cartCount}
              </span>
            )}
          </button>

        </div>
      </header>

      {/* Product Details Main Body */}
      <main className="flex-grow max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-8 lg:pt-12 pb-16 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 sm:gap-10 lg:gap-14 xl:gap-20 items-start">

          {/* ───────── Gallery (sticky on laptop) ───────── */}
          <div className="lg:sticky lg:top-24 flex flex-col gap-3 sm:gap-4">
            <div
              className="relative w-full aspect-square sm:aspect-[4/5] lg:max-h-[calc(100svh-260px)] rounded-2xl sm:rounded-3xl overflow-hidden bg-black/40 ring-1 ring-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.45)] touch-pan-y"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {product.images.map((src, idx) => (
                <img
                  key={src + idx}
                  src={src}
                  alt={idx === activeImageIndex ? `${product.name} flacon` : ""}
                  aria-hidden={idx !== activeImageIndex}
                  onError={(e) => {
                    e.currentTarget.src = CLOUDINARY_FALLBACK_PRODUCT_IMAGE;
                  }}
                  draggable={false}
                  decoding="async"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ease-out ${
                    idx === activeImageIndex ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}

              {product.badge && (
                <span className="absolute top-3 left-3 sm:top-4 sm:left-4 z-10 px-3 py-1.5 rounded-full text-[9px] sm:text-[10px] leading-none font-semibold tracking-[0.16em] uppercase bg-black/60 backdrop-blur-md text-amber-200 border border-amber-300/30">
                  {product.badge}
                </span>
              )}

              {imageCount > 1 && (
                <span className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-10 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[10px] font-mono text-white/80 tabular-nums">
                  {activeImageIndex + 1} / {imageCount}
                </span>
              )}
            </div>

            {imageCount > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar p-1 -m-1">
                {product.images.map((imgSrc, idx) => (
                  <button
                    key={idx}
                    onClick={() => showImage(idx)}
                    aria-label={`Show photo ${idx + 1}`}
                    className={`relative w-16 h-16 lg:w-[72px] lg:h-[72px] shrink-0 rounded-xl overflow-hidden transition-all duration-300 cursor-pointer ring-offset-2 ring-offset-[#1c1d21] ${
                      activeImageIndex === idx
                        ? "ring-2 ring-amber-300 opacity-100"
                        : "ring-1 ring-white/10 opacity-55 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt=""
                      onError={(e) => {
                        e.currentTarget.src = CLOUDINARY_FALLBACK_PRODUCT_IMAGE;
                      }}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ───────── Product information ───────── */}
          <div className="flex flex-col text-left min-w-0 lg:pt-2">

            {/* Eyebrow: fragrance family */}
            <span className="text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.2em] text-amber-200/80 leading-relaxed">
              {product.family || product.category}
            </span>

            {/* Name */}
            <h1 className="mt-2 text-[34px] sm:text-5xl lg:text-[52px] leading-[1.05] font-serif text-white font-normal tracking-tight">
              {product.name}
            </h1>

            {/* Tagline · concentration */}
            {(product.tagline || product.concentration) && (
              <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                {product.tagline && (
                  <span className="text-[15px] sm:text-base font-serif italic text-amber-200/85">{product.tagline}</span>
                )}
                {product.tagline && product.concentration && <span className="text-white/25">·</span>}
                {product.concentration && <span className="text-[13px] text-white/50">{product.concentration}</span>}
              </p>
            )}

            {/* Price */}
            <div className="mt-5 sm:mt-6 flex items-end justify-between gap-4">
              <div className="flex items-baseline gap-1.5 text-white">
                <span className="text-[20px] sm:text-[22px] font-sans font-medium text-amber-200">₹</span>
                <span className="text-[34px] sm:text-[40px] leading-none font-serif font-semibold tabular-nums">
                  {selectedVolume.price * quantity}
                </span>
              </div>
              <span className="pb-1 text-[11px] sm:text-xs font-mono uppercase tracking-wider text-white/45 whitespace-nowrap">
                {selectedVolume.label}
                {quantity > 1 && ` × ${quantity}`}
              </span>
            </div>

            <div className="my-6 h-px bg-white/10" />

            {/* Description */}
            <p className="text-[15px] text-white/70 font-light leading-relaxed">
              {product.description}
            </p>

            {/* Size selector */}
            <div className="mt-7">
              <span className="block mb-3 text-[11px] uppercase tracking-[0.2em] text-white/50 font-medium">Size</span>
              <div
                className="grid gap-2 sm:gap-3"
                style={{ gridTemplateColumns: `repeat(${Math.min(product.volumeOptions.length, 3)}, minmax(0, 1fr))` }}
              >
                {product.volumeOptions.map((vol) => {
                  const isSelected = selectedVolume.label === vol.label;
                  return (
                    <button
                      key={vol.label}
                      onClick={() => setSelectedVolume(vol)}
                      aria-pressed={isSelected}
                      className={`h-[60px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all duration-300 cursor-pointer ${
                        isSelected
                          ? "bg-white text-black border-white shadow-[0_6px_24px_rgba(255,255,255,0.15)]"
                          : "bg-white/[0.03] text-white/85 border-white/12 hover:border-white/35 hover:bg-white/[0.06]"
                      }`}
                    >
                      <span className="text-[15px] font-semibold leading-none">{vol.label}</span>
                      <span className={`text-[12px] leading-none mt-1 ${isSelected ? "text-black/60" : "text-amber-300/85"}`}>
                        ₹{vol.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Add to bag, then Order Now */}
            <div className="mt-6 grid grid-cols-[auto_1fr] gap-3">
              <div className="inline-flex items-center h-[52px] rounded-full bg-white/[0.04] border border-white/15 px-1.5">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-[15px] font-medium text-white tabular-nums">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                className="h-[52px] min-w-0 px-4 rounded-full border border-amber-300/45 bg-amber-400/10 hover:bg-amber-400/20 text-amber-100 hover:text-white font-semibold text-[11px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.18em] whitespace-nowrap flex items-center justify-center gap-2 transition-all duration-300 active:scale-[0.99] cursor-pointer"
              >
                {addedSuccess ? (
                  <>
                    <Check className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span className="text-emerald-300 truncate">Added to Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4 shrink-0 text-amber-300" />
                    <span className="truncate">Add to Bag</span>
                  </>
                )}
              </button>
            </div>

            <button
              onClick={handleDirectOrder}
              className="mt-3 w-full h-[52px] rounded-full bg-white hover:bg-amber-100 text-black font-semibold text-xs uppercase tracking-[0.18em] whitespace-nowrap flex items-center justify-center gap-2 transition-all duration-300 shadow-[0_6px_28px_rgba(255,255,255,0.16)] active:scale-[0.99] cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0 text-black" />
              <span>Order Now</span>
            </button>

            {/* Assurances */}
            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3">
              {[
                { Icon: ShieldCheck, text: "100% pure botanical extracts" },
                { Icon: Sparkles, text: "Complimentary express delivery" },
              ].map(({ Icon, text }) => (
                <div key={text} className="flex items-center gap-2.5 px-3 py-3 rounded-xl bg-white/[0.025] border border-white/[0.07] text-[12px] leading-snug text-white/60">
                  <Icon className="w-4 h-4 shrink-0 text-amber-300" />
                  <span>{text}</span>
                </div>
              ))}
            </div>

            {/* Fragrance notes */}
            <section className="mt-9 sm:mt-10">
              {noteRows.length > 0 && (
                <>
                  <div className="flex items-center gap-2 mb-1">
                    <Layers className="w-4 h-4 text-amber-300" />
                    <h2 className="text-[11px] uppercase tracking-[0.2em] text-white/60 font-medium">Fragrance Notes</h2>
                  </div>
                  <dl className="divide-y divide-white/[0.07] border-b border-white/[0.07]">
                    {noteRows.map(({ label, notes }, i) => (
                      <div key={`${label}-${i}`} className="grid grid-cols-[84px_minmax(0,1fr)] sm:grid-cols-[120px_minmax(0,1fr)] gap-x-4 py-3.5">
                        <dt className="pt-0.5 text-[11px] uppercase tracking-[0.14em] font-semibold text-amber-200/85 leading-snug break-words">{label}</dt>
                        <dd className="text-[14px] text-white/80 leading-relaxed">{notes.join(" · ")}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
                {[
                  { Icon: Clock, label: "Longevity", value: product.longevity },
                  { Icon: Compass, label: "Sillage", value: product.sillage },
                ].filter((s) => s.value).map(({ Icon, label, value }) => (
                  <div key={label} className="px-3.5 py-3 rounded-xl bg-white/[0.025] border border-white/[0.07]">
                    <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-white/45">
                      <Icon className="w-3.5 h-3.5 text-amber-300" />
                      {label}
                    </span>
                    <span className="mt-1.5 block text-[13px] sm:text-sm font-medium text-white leading-snug">{value}</span>
                  </div>
                ))}
              </div>
            </section>

          </div>
        </div>
      </main>

      {/* Seamless Footer */}
      <Footer fromColor="#0e0e10" />
    </div>
  );
}
