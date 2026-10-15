import React, { useEffect } from "react";
import { ArrowLeft, Trash2, Plus, Minus, ShoppingBag, Sparkles, ShieldCheck, ArrowRight } from "lucide-react";
import Footer from "./Footer";
import { useCart } from "../context/CartContext";
import { useCustomerAuth } from "../context/CustomerAuthContext";
import { useSiteContent } from "../context/SiteContentContext";
import { CLOUDINARY_DEFAULT_LOGO } from "../utils/cloudinary";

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
  const { content, productsList } = useSiteContent();
  const { isSignedIn, emailVerified, status: authStatus } = useCustomerAuth();
  const checkoutLabel =
    authStatus === "loading" ? "Proceed to Checkout" : !isSignedIn ? "Sign in to Checkout" : !emailVerified ? "Verify Email to Checkout" : "Proceed to Checkout";
  const logo = (content?.header?.logo && content?.header?.logo !== "/logos/logo.png")
    ? content.header.logo
    : CLOUDINARY_DEFAULT_LOGO;
  const brandName = content?.header?.brandName || "Atrab Aromatics";

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  // Items whose flacon was switched to Inactive (or removed) in the admin
  const isUnavailable = (item) => {
    const live = productsList.find((p) => p.id === (item.productId || item.product?.id));
    return !live || live.active === false;
  };
  const unavailableCount = cart.filter(isUnavailable).length;

  const handleCheckoutClick = () => {
    if (cart.length === 0 || unavailableCount > 0) return;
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
      <header className="sticky top-0 z-40 bg-[#121214]/85 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-3 sm:py-4 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          
          {/* Back Navigation Button */}
          <button
            onClick={onBack}
            className="group shrink-0 inline-flex items-center gap-2 sm:gap-2.5 h-10 px-3.5 sm:px-5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-white text-[11px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.18em] whitespace-nowrap font-sans transition-all duration-300 hover:border-amber-300/60 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0 text-amber-300 transition-transform duration-300 group-hover:-translate-x-1" />
            <span className="sm:hidden">Shop</span>
            <span className="hidden sm:inline">Continue Shopping</span>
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

          {/* Cart Count Pill */}
          <div className="shrink-0 inline-flex items-center gap-1.5 sm:gap-2 h-10 px-3.5 rounded-full border border-amber-300/30 bg-amber-400/5 text-amber-200 text-[11px] sm:text-xs font-mono whitespace-nowrap">
            <ShoppingBag className="w-3.5 h-3.5 text-amber-300" />
            <span>{cartCount} {cartCount === 1 ? "Flacon" : "Flacons"}</span>
          </div>

        </div>
      </header>

      {/* Main Cart Body */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-8 pb-14 sm:py-16">
        
        {/* Header Title */}
        <div className="text-center max-w-2xl mx-auto mb-7 sm:mb-14">
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.25em] text-amber-200 bg-amber-400/10 border border-amber-300/20 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Bespoke Bag
          </span>
          <h1 className="text-[30px] leading-[1.15] sm:leading-tight sm:text-4xl md:text-5xl font-serif text-white font-normal tracking-tight">
            Your Selected <span className="italic text-amber-200">Creations</span>
          </h1>
        </div>

        {cart.length === 0 ? (
          /* Empty Bag State */
          <div className="max-w-md mx-auto pt-10 pb-8 sm:py-16 px-5 sm:px-8 text-center glass-panel rounded-[22px] sm:rounded-3xl border border-white/10">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center mx-auto mb-5 sm:mb-6 text-amber-300/60">
              <ShoppingBag className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <h2 className="text-[21px] sm:text-2xl leading-snug font-serif text-white mb-2">
              Your Flacon Bag is Empty
            </h2>
            <p className="text-[13px] sm:text-sm text-white/60 font-light leading-relaxed mb-7 sm:mb-8 max-w-[280px] sm:max-w-none mx-auto">
              You haven't reserved any bespoke extraits yet. Explore our olfactory collection to discover your signature scent.
            </p>
            <button
              onClick={onBack}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-12 sm:h-auto px-6 sm:px-8 sm:py-3.5 rounded-full bg-white text-black font-semibold text-[11px] sm:text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] whitespace-nowrap hover:bg-amber-100 transition-all shadow-lg hover:scale-[1.02] cursor-pointer"
            >
              <span>Explore Collection</span>
              <ArrowRight className="w-4 h-4 shrink-0 text-black" />
            </button>
          </div>
        ) : (
          /* Active Cart Grid */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-10 lg:gap-12 items-start">
            
            {/* Items List (Left Column 2/3) */}
            <div className="lg:col-span-2 space-y-3 sm:space-y-6">
              {cart.map((item) => {
                const product = item.product;
                // Offer the sizes the admin currently sells (cart items are snapshots)
                const liveProduct = productsList.find((p) => p.id === (item.productId || product.id));
                const volOptions = liveProduct?.volumeOptions || product.volumeOptions || [];

                return (
                  <div
                    key={item.id}
                    className="p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#1d1e22]/90 border border-white/10 shadow-lg flex flex-row items-start sm:items-center gap-3.5 sm:gap-5 transition-all"
                  >
                    {/* Thumbnail Image */}
                    <div className="relative w-[72px] h-[88px] sm:w-24 sm:h-24 rounded-xl sm:rounded-2xl overflow-hidden bg-black/40 border border-white/10 shrink-0">
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    {/* Details Column */}
                    <div className="flex-grow min-w-0 text-left">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 pt-0.5">
                          <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-wide sm:tracking-wider text-amber-200/80 block truncate">
                            {product.concentration}
                          </span>
                          <h3 className="text-[17px] sm:text-lg leading-snug font-serif text-white font-medium truncate mt-1 sm:mt-0.5">
                            {product.name}
                          </h3>
                          {isUnavailable(item) && (
                            <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-red-500/10 text-red-300 border border-red-500/25">
                              Currently unavailable — please remove
                            </span>
                          )}
                        </div>

                        {/* Delete Button */}
                        <button
                          onClick={() => removeFromCart(item.id)}
                          aria-label={`Remove ${product.name} from bag`}
                          className="shrink-0 -mt-1 -mr-1 w-9 h-9 flex items-center justify-center rounded-full text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Volume (ml) Switcher */}
                      <div
                        className="mt-2.5 sm:mt-3 grid gap-1.5 sm:flex sm:items-center sm:gap-2 sm:flex-wrap"
                        style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(volOptions.length, 1), 3)}, minmax(0, 1fr))` }}
                      >
                        <span className="hidden sm:inline text-[11px] text-white/50 uppercase tracking-wider font-mono mr-1">
                          Size:
                        </span>
                        {volOptions.map((v) => {
                          const isCurrent = item.selectedVolume.label === v.label;
                          return (
                            <button
                              key={v.label}
                              onClick={() => updateVolume(item.id, v)}
                              className={`flex flex-col sm:flex-row items-center justify-center sm:gap-1 py-1.5 sm:py-1 px-1 sm:px-3 rounded-xl sm:rounded-full text-[11px] sm:text-xs leading-tight font-mono transition-all cursor-pointer ${
                                isCurrent
                                  ? "bg-white text-black font-semibold shadow-sm"
                                  : "bg-white/[0.04] text-white/70 border border-white/10 hover:border-white/30 hover:text-white"
                              }`}
                            >
                              <span>{v.label}</span>
                              <span className="hidden sm:inline">·</span>
                              <span className={`text-[10px] sm:text-xs ${isCurrent ? "text-black/60 sm:text-black" : "text-white/45 sm:text-white/70"}`}>₹{v.price}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Quantity & Item Subtotal Row */}
                      <div className="mt-3 sm:mt-4 pt-3 border-t border-white/5 flex items-center justify-between gap-3">
                        {/* Quantity Controls */}
                        <div className="inline-flex items-center rounded-full bg-white/[0.05] border border-white/10 p-0.5">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-8 text-center text-xs font-mono font-medium text-white">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-8 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Price Total */}
                        <div className="text-right">
                          <span className="text-[17px] sm:text-base font-serif font-semibold text-white tabular-nums">
                            ₹{item.selectedVolume.price * item.quantity}
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })}

              {/* Clear Bag Link */}
              <div className="flex justify-end pt-1 sm:pt-2">
                <button
                  onClick={clearCart}
                  className="py-2 text-[11px] sm:text-xs text-white/40 hover:text-red-300 uppercase tracking-widest underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Clear Bag
                </button>
              </div>
            </div>

            {/* Order Summary (Right Column 1/3) */}
            <div className="p-5 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#1d1e22]/90 border border-white/10 shadow-2xl text-left lg:sticky lg:top-24">
              <h3 className="text-lg font-serif text-white mb-4 sm:mb-6 pb-3.5 sm:pb-4 border-b border-white/10">
                Order Summary
              </h3>

              <div className="space-y-3 sm:space-y-3.5 text-[13px] sm:text-sm text-white/70 pb-5 sm:pb-6 border-b border-white/10">
                <div className="flex items-start justify-between gap-4">
                  <span>Subtotal ({cartCount} {cartCount === 1 ? "item" : "items"})</span>
                  <span className="shrink-0 text-right whitespace-nowrap text-[12px] sm:text-sm font-mono text-white">₹{cartTotal}</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span>Pan-India Express Delivery</span>
                  <span className="shrink-0 text-right whitespace-nowrap text-[12px] sm:text-sm text-emerald-400 font-mono">Complimentary</span>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <span>Authenticity Guarantee</span>
                  <span className="shrink-0 text-right whitespace-nowrap text-[12px] sm:text-sm text-amber-200/90 font-mono">100% Pure</span>
                </div>
              </div>

              {/* Grand Total */}
              <div className="py-5 flex items-baseline justify-between text-white">
                <span className="text-[13px] sm:text-sm uppercase tracking-wider font-medium">Grand Total</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-amber-200 font-sans font-medium text-lg">₹</span>
                  <span className="text-2xl sm:text-3xl font-serif font-semibold tracking-normal tabular-nums">
                    {cartTotal}
                  </span>
                </div>
              </div>

              {/* Proceed to Payment Button */}
              {unavailableCount > 0 && (
                <p role="alert" className="mb-3 text-[12px] leading-snug text-red-300 text-center">
                  {unavailableCount === 1 ? "1 item is" : `${unavailableCount} items are`} no longer available. Remove{" "}
                  {unavailableCount === 1 ? "it" : "them"} to continue.
                </p>
              )}
              <button
                onClick={handleCheckoutClick}
                disabled={unavailableCount > 0}
                className="w-full h-[52px] sm:h-auto sm:py-4 rounded-full bg-white hover:bg-amber-100 text-black font-semibold text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] whitespace-nowrap flex items-center justify-center gap-2 transition-all shadow-[0_4px_25px_rgba(255,255,255,0.2)] hover:scale-102 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-white"
              >
                <Sparkles className="w-4 h-4 text-black" />
                <span>{checkoutLabel}</span>
              </button>
              {authStatus !== "loading" && (!isSignedIn || !emailVerified) && unavailableCount === 0 && (
                <p className="mt-3 text-[11.5px] leading-snug text-white/45 text-center">
                  {!isSignedIn
                    ? "An account with a verified email is required to place an order."
                    : "Please verify your email address to place an order."}
                </p>
              )}

              {/* Assurance note */}
              <div className="mt-5 sm:mt-6 pt-4 border-t border-white/5 flex items-center justify-center gap-2 text-[11px] text-white/50 text-center">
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
