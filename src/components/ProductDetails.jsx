import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ShoppingBag, Sparkles, Clock, Compass, Layers, ShieldCheck, Plus, Minus, Check } from "lucide-react";
import confetti from "canvas-confetti";
import Footer from "./Footer";
import { useCart } from "../context/CartContext";

export default function ProductDetails({ product, onBack, onOpenCart, onBuyNow }) {
  const { addToCart, cartCount } = useCart();
  const [selectedVolume, setSelectedVolume] = useState(
    product.volumeOptions[1] || product.volumeOptions[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [addedSuccess, setAddedSuccess] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [product]);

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
      <header className="sticky top-0 z-40 bg-[#121214]/85 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-4 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          
          {/* Back Navigation Button */}
          <button
            onClick={onBack}
            className="group inline-flex items-center gap-2.5 px-4 sm:px-5 py-2.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-white text-xs uppercase tracking-[0.18em] font-sans transition-all duration-300 hover:border-amber-300/60 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300 transition-transform duration-300 group-hover:-translate-x-1" />
            <span>Back</span>
          </button>

          {/* Center Brand Identity */}
          <div className="flex items-center gap-3">
            <img
              src="/logos/logo.png"
              alt="Atrab Aromatics Insignia"
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
            />
            <span className="font-serif text-sm sm:text-lg tracking-[0.25em] text-white uppercase font-medium hidden sm:inline-block">
              Atrab Aromatics
            </span>
          </div>

          {/* Cart Icon in Header */}
          <button
            onClick={onOpenCart}
            aria-label="View shopping bag"
            className="relative inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-amber-300/40 bg-amber-400/5 hover:bg-amber-400/15 text-amber-100 hover:text-white text-xs tracking-wider uppercase transition-all duration-300 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline">Bag</span>
            {cartCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-amber-300 text-black text-[11px] font-bold flex items-center justify-center font-mono">
                {cartCount}
              </span>
            )}
          </button>

        </div>
      </header>

      {/* Product Details Main Body */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
          
          {/* Left Column: Image Gallery Showcase */}
          <div className="flex flex-col gap-4">
            {/* Primary High-Resolution Flacon Display */}
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-black/40 border border-white/10 shadow-[0_12px_40px_rgba(0,0,0,0.5)] flex items-center justify-center">
              {product.badge && (
                <div className="absolute top-4 left-4 z-20">
                  <span className="px-3.5 py-1.5 rounded-full text-[10px] font-semibold tracking-[0.16em] uppercase bg-black/70 backdrop-blur-md text-amber-200 border border-amber-300/30">
                    {product.badge}
                  </span>
                </div>
              )}

              <img
                src={product.images[activeImageIndex]}
                alt={`${product.name} - Showcase flacon`}
                className="w-full h-full object-cover"
                decoding="async"
              />
            </div>

            {/* Thumbnails Row */}
            {product.images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {product.images.map((imgSrc, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 transition-all duration-300 cursor-pointer shrink-0 ${
                      activeImageIndex === idx
                        ? "border-amber-300 shadow-[0_0_12px_rgba(212,175,55,0.4)] scale-105"
                        : "border-white/10 hover:border-white/30 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Olfactory Info, Selectors & Actions */}
          <div className="flex flex-col text-left">
            
            {/* Capsule & Category */}
            <div className="flex items-center gap-3 mb-3">
              <span className="px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest text-amber-200 bg-amber-400/10 border border-amber-300/20">
                {product.family}
              </span>
              <span className="text-xs text-white/50 tracking-wider">
                {product.concentration}
              </span>
            </div>

            {/* Name */}
            <h1 className="text-3xl sm:text-5xl font-serif text-white font-normal tracking-tight">
              {product.name}
            </h1>

            {/* Tagline */}
            <p className="mt-2 text-sm sm:text-base font-serif italic text-amber-200/80">
              {product.tagline}
            </p>

            {/* Price Display */}
            <div className="mt-5 pb-6 border-b border-white/10 flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-serif text-amber-200 font-medium">₹</span>
              <span className="text-3xl sm:text-4xl font-serif font-semibold text-white tracking-normal tabular-nums">
                {selectedVolume.price * quantity}
              </span>
              {quantity > 1 && (
                <span className="text-xs text-white/50 font-mono ml-2">
                  (₹{selectedVolume.price} × {quantity})
                </span>
              )}
            </div>

            {/* Description */}
            <p className="mt-6 text-sm sm:text-base text-white/70 font-light leading-relaxed">
              {product.description}
            </p>

            {/* Yusuf Bhai Olfactory Pyramid Details */}
            <div className="mt-8 p-5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
              <div className="flex items-center gap-2 text-xs font-cinzel text-amber-300 uppercase tracking-widest pb-2 border-b border-white/10">
                <Layers className="w-4 h-4 text-amber-300" />
                <span>The Olfactory Pyramid Architecture</span>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm">
                <div>
                  <strong className="text-amber-200 font-serif">Top Notes:</strong>{" "}
                  <span className="text-white/80">{product.notes.top.join(" • ")}</span>
                </div>
                <div>
                  <strong className="text-amber-200 font-serif">Heart Notes:</strong>{" "}
                  <span className="text-white/80">{product.notes.heart.join(" • ")}</span>
                </div>
                <div>
                  <strong className="text-amber-200 font-serif">Base Notes:</strong>{" "}
                  <span className="text-white/80">{product.notes.base.join(" • ")}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 text-xs text-white/60">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-300" />
                  <span>Longevity: <strong className="text-white">{product.longevity}</strong></span>
                </span>
                <span className="flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5 text-amber-300" />
                  <span>Sillage: <strong className="text-white">{product.sillage}</strong></span>
                </span>
              </div>
            </div>

            {/* Flacon Size (ml) Selector */}
            <div className="mt-8">
              <label className="block text-xs uppercase tracking-[0.2em] text-white/60 mb-3 font-mono">
                Select Flacon Size (ml)
              </label>
              <div className="grid grid-cols-3 gap-3">
                {product.volumeOptions.map((vol) => {
                  const isSelected = selectedVolume.label === vol.label;
                  return (
                    <button
                      key={vol.label}
                      onClick={() => setSelectedVolume(vol)}
                      className={`py-3.5 px-3 rounded-2xl border text-center transition-all duration-300 cursor-pointer flex flex-col items-center justify-center gap-1 ${
                        isSelected
                          ? "bg-white text-black border-white shadow-[0_4px_20px_rgba(255,255,255,0.2)] font-semibold scale-102"
                          : "bg-white/[0.04] text-white/80 border-white/15 hover:border-white/40 hover:bg-white/[0.08]"
                      }`}
                    >
                      <span className="text-sm font-medium">{vol.label}</span>
                      <span className={`text-xs ${isSelected ? "text-black/70" : "text-amber-300/90"}`}>
                        ₹{vol.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="mt-6 flex items-center gap-4">
              <label className="text-xs uppercase tracking-[0.2em] text-white/60 font-mono">
                Quantity
              </label>
              <div className="inline-flex items-center rounded-full bg-white/[0.06] border border-white/15 p-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center text-sm font-mono font-medium text-white">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Action Buttons: Add to Cart & Buy Now */}
            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button
                onClick={handleAddToCart}
                className="flex-1 py-4 px-6 rounded-full border border-amber-300/40 bg-amber-400/10 hover:bg-amber-400/20 text-amber-100 hover:text-white font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-300 shadow-md hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                {addedSuccess ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">Added to Flacon Bag!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4 text-amber-300" />
                    <span>Add to Flacon Bag</span>
                  </>
                )}
              </button>

              <button
                onClick={handleDirectOrder}
                className="flex-1 py-4 px-6 rounded-full bg-white hover:bg-amber-100 text-black font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-300 shadow-[0_4px_25px_rgba(255,255,255,0.2)] hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-black" />
                <span>Order Now</span>
              </button>
            </div>

            {/* Assurance Hallmarks */}
            <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 gap-4 text-[11px] text-white/50 font-light">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
                <span>100% Pure Botanical Extracts</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Complimentary Express Delivery</span>
              </div>
            </div>

          </div>

        </div>
      </main>

      {/* Seamless Footer */}
      <Footer fromColor="#0e0e10" />
    </div>
  );
}
