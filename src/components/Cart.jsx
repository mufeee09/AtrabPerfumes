import React, { useEffect } from "react";
import { ArrowLeft, Trash2, Plus, Minus, ShoppingBag, Sparkles, ShieldCheck, ArrowRight } from "lucide-react";
import Footer from "./Footer";
import { useCart } from "../context/CartContext";

export default function Cart({ onBack, onCheckout }) {
  const {
    cart,
    updateQuantity,
    updateVolume,
    removeFromCart,
    clearCart,
    cartCount,
    cartTotal,
  } = useCart();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const handleCheckoutClick = () => {
    if (cart.length === 0) return;
    onCheckout({
      items: cart,
      totalAmount: cartTotal,
      description: `Purchase of ${cartCount} items from Atrab Aromatics`,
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
            <span>Continue Shopping</span>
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

          {/* Cart Count Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-amber-300/30 bg-amber-400/5 text-amber-200 text-xs font-mono">
            <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
            <span>{cartCount} {cartCount === 1 ? "Flacon" : "Flacons"}</span>
          </div>

        </div>
      </header>

      {/* Main Cart Body */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        
        {/* Header Title */}
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.25em] text-amber-200 bg-amber-400/10 border border-amber-300/20 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Bespoke Bag
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif text-white font-normal tracking-tight">
            Your Selected <span className="italic text-amber-200">Creations</span>
          </h1>
        </div>

        {cart.length === 0 ? (
          /* Empty Bag State */
          <div className="max-w-md mx-auto py-16 px-6 text-center glass-panel rounded-3xl border border-white/10">
            <div className="w-20 h-20 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto mb-6 text-amber-300/50">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-xl sm:text-2xl font-serif text-white mb-2">
              Your Flacon Bag is Empty
            </h2>
            <p className="text-xs sm:text-sm text-white/60 font-light leading-relaxed mb-8">
              You haven't reserved any bespoke extraits yet. Explore our olfactory collection to discover your signature scent.
            </p>
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-white text-black font-semibold text-xs uppercase tracking-[0.2em] hover:bg-amber-100 transition-all shadow-lg hover:scale-102 cursor-pointer"
            >
              <span>Explore Collection</span>
              <ArrowRight className="w-4 h-4 text-black" />
            </button>
          </div>
        ) : (
          /* Active Cart Grid */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-12 items-start">
            
            {/* Items List (Left Column 2/3) */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              {cart.map((item) => {
                const product = item.product;
                const volOptions = product.volumeOptions || [];

                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#1d1e22]/90 border border-white/10 shadow-lg flex flex-col sm:flex-row items-start sm:items-center gap-5 transition-all"
                  >
                    {/* Thumbnail Image */}
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-black/40 border border-white/10 shrink-0">
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Details Column */}
                    <div className="flex-grow min-w-0 text-left">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-200/80 block">
                            {product.concentration}
                          </span>
                          <h3 className="text-base sm:text-lg font-serif text-white font-medium truncate mt-0.5">
                            {product.name}
                          </h3>
                        </div>

                        {/* Delete Button */}
                        <button
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${product.name} from bag`}
                          className="p-2 rounded-full text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Volume (ml) Switcher */}
                      <div className="mt-3 flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] text-white/50 uppercase tracking-wider font-mono mr-1">
                          Size:
                        </span>
                        {volOptions.map((v) => {
                          const isCurrent = item.selectedVolume.label === v.label;
                          return (
                            <button
                              key={v.label}
                              onClick={() => updateVolume(item.id, v)}
                              className={`px-3 py-1 rounded-full text-xs font-mono transition-all cursor-pointer ${
                                isCurrent
                                  ? "bg-white text-black font-semibold shadow-sm"
                                  : "bg-white/[0.04] text-white/70 border border-white/10 hover:border-white/30 hover:text-white"
                              }`}
                            >
                              {v.label} · ₹{v.price}
                            </button>
                          );
                        })}
                      </div>

                      {/* Quantity & Item Subtotal Row */}
                      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                        {/* Quantity Controls */}
                        <div className="inline-flex items-center rounded-full bg-white/[0.05] border border-white/10 p-0.5">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-mono font-medium text-white">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Price Total */}
                        <div className="text-right">
                          <span className="text-sm sm:text-base font-serif font-semibold text-white">
                            ₹{item.selectedVolume.price * item.quantity}
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })}

              {/* Clear Bag Link */}
              <div className="text-right pt-2">
                <button
                  onClick={clearCart}
                  className="text-xs text-white/40 hover:text-red-300 uppercase tracking-widest underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Clear Bag
                </button>
              </div>
            </div>

            {/* Order Summary (Right Column 1/3) */}
            <div className="p-6 sm:p-8 rounded-3xl bg-[#1d1e22]/90 border border-white/10 shadow-2xl text-left sticky top-24">
              <h3 className="text-lg font-serif text-white mb-6 pb-4 border-b border-white/10">
                Order Summary
              </h3>

              <div className="space-y-3.5 text-xs sm:text-sm text-white/70 pb-6 border-b border-white/10">
                <div className="flex justify-between">
                  <span>Subtotal ({cartCount} {cartCount === 1 ? "item" : "items"})</span>
                  <span className="font-mono text-white">₹{cartTotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pan-India Express Delivery</span>
                  <span className="text-emerald-400 font-mono">Complimentary</span>
                </div>
                <div className="flex justify-between">
                  <span>Authenticity Guarantee</span>
                  <span className="text-amber-200/90 font-mono">100% Pure</span>
                </div>
              </div>

              {/* Grand Total */}
              <div className="py-5 flex items-baseline justify-between text-white">
                <span className="text-sm uppercase tracking-wider font-medium">Grand Total</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-amber-200 font-serif text-lg">₹</span>
                  <span className="text-2xl sm:text-3xl font-serif font-semibold tracking-normal tabular-nums">
                    {cartTotal}
                  </span>
                </div>
              </div>

              {/* Proceed to Payment Button */}
              <button
                onClick={handleCheckoutClick}
                className="w-full py-4 rounded-full bg-white hover:bg-amber-100 text-black font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all shadow-[0_4px_25px_rgba(255,255,255,0.2)] hover:scale-102 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-black" />
                <span>Proceed to Checkout</span>
              </button>

              {/* Assurance note */}
              <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-center gap-2 text-[11px] text-white/50 text-center">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-300" />
                <span>Secured 256-Bit Encrypted Payment</span>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Seamless Footer */}
      <Footer fromColor="#0e0e10" />
    </div>
  );
}
