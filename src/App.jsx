import React, { useState, useEffect, useRef } from "react";
import Loader from "./components/Loader";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Products from "./components/Products";
import ImageCarousel from "./components/ImageCarousel";
import Contact from "./components/Contact";
import ContactForm from "./components/ContactForm";
import Footer from "./components/Footer";
import AllProducts from "./components/AllProducts";
import ProductDetails from "./components/ProductDetails";
import Cart from "./components/Cart";
import { CartProvider, useCart } from "./context/CartContext";
import { triggerRazorpayCheckout } from "./utils/razorpay";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

function AppContent() {
  const { toastMessage, clearCart } = useCart();
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [footerFromColor, setFooterFromColor] = useState("#121214");

  // Navigation state: "home" | "all-products" | "product-details" | "cart"
  const [currentView, setCurrentView] = useState("home");
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [previousView, setPreviousView] = useState("home");
  const mainRef = useRef(null);

  useEffect(() => {
    // Initial hash sync
    const hash = window.location.hash;
    if (hash === "#all-products") {
      setCurrentView("all-products");
    } else if (hash === "#cart") {
      setCurrentView("cart");
    }

    const handlePopState = (e) => {
      const page = e.state?.page;
      if (page === "all-products") {
        setCurrentView("all-products");
      } else if (page === "cart") {
        setCurrentView("cart");
      } else if (page === "product-details" && e.state?.product) {
        setSelectedProduct(e.state.product);
        setCurrentView("product-details");
      } else {
        setCurrentView("home");
        if (window.location.hash === "#products") {
          setTimeout(() => {
            const el = document.getElementById("products");
            if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 80);
        }
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    const criticalImages = [
      "/images/1000211810-removebg-preview.png",
      "/images/pexels-valeriya-2.webp",
      "/images/pexels-valeriya-3.webp",
      "/images/pexels-valeriya-965993.webp",
      "/images/pexels-xanainai-4.webp",
      "/images/pexels-karola-g-5.jpg",
      "/logos/logo.png",
    ];

    let loadedCount = 0;
    const startTime = Date.now();
    const MIN_LOAD_TIME = 2000;

    criticalImages.forEach((src) => {
      const img = new Image();
      img.src = src;
      img.onload = img.onerror = () => {
        loadedCount += 1;
        const currentPct = Math.round((loadedCount / criticalImages.length) * 100);
        setLoadProgress(currentPct);

        if (loadedCount === criticalImages.length) {
          const elapsedTime = Date.now() - startTime;
          const remainingTime = Math.max(0, MIN_LOAD_TIME - elapsedTime);
          setTimeout(() => {
            setLoading(false);
          }, remainingTime);
        }
      };
    });

    const fallbackTimer = setTimeout(() => {
      setLoading(false);
    }, 4000);

    return () => clearTimeout(fallbackTimer);
  }, []);

  // Dynamically calculate footer starting gradient based on total direct sections inside main
  useEffect(() => {
    if (mainRef.current && currentView === "home") {
      const sections = mainRef.current.querySelectorAll(":scope > section");
      const count = sections.length;
      setFooterFromColor(count % 2 === 1 ? "#121214" : "#2c2d32");
    }
  }, [loading, currentView]);

  // Navigation handlers
  const handleViewAllProducts = () => {
    setPreviousView("home");
    window.history.pushState({ page: "all-products" }, "", "#all-products");
    setCurrentView("all-products");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setPreviousView(currentView === "cart" ? previousView : currentView);
    window.history.pushState(
      { page: "product-details", product },
      "",
      `#product-${product.id}`
    );
    setCurrentView("product-details");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleOpenCart = () => {
    setPreviousView(currentView);
    window.history.pushState({ page: "cart" }, "", "#cart");
    setCurrentView("cart");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleBackFromProductDetails = () => {
    if (previousView === "all-products") {
      window.history.pushState({ page: "all-products" }, "", "#all-products");
      setCurrentView("all-products");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      window.history.pushState({ page: "home" }, "", "#products");
      setCurrentView("home");
      setTimeout(() => {
        const el = document.getElementById("products");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  };

  const handleBackFromCart = () => {
    if (previousView === "all-products") {
      window.history.pushState({ page: "all-products" }, "", "#all-products");
      setCurrentView("all-products");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (previousView === "product-details" && selectedProduct) {
      window.history.pushState(
        { page: "product-details", product: selectedProduct },
        "",
        `#product-${selectedProduct.id}`
      );
      setCurrentView("product-details");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      window.history.pushState({ page: "home" }, "", "#products");
      setCurrentView("home");
      setTimeout(() => {
        const el = document.getElementById("products");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  };

  const handleBackToCollection = () => {
    window.history.pushState({ page: "home" }, "", "#products");
    setCurrentView("home");
    setTimeout(() => {
      const el = document.getElementById("products");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  // Universal checkout trigger (single product or full bag)
  const handleCheckout = ({ items, totalAmount, description }) => {
    triggerRazorpayCheckout({
      items,
      totalAmount,
      description,
      onSuccess: () => {
        clearCart();
        handleBackToCollection();
      },
    });
  };

  return (
    <>
      {loading && <Loader progress={loadProgress} />}

      <div
        className={`min-h-screen bg-[#2c2d32] text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black transition-opacity duration-1000 ${
          loading ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {/* Floating Cart Toast Feedback */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -40, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.3 }}
              className="fixed top-24 left-1/2 -translate-x-1/2 z-[9999] px-6 py-3.5 rounded-full bg-black/90 backdrop-blur-xl border border-amber-300/50 text-amber-100 text-xs sm:text-sm font-medium shadow-[0_10px_35px_rgba(0,0,0,0.8)] flex items-center gap-3 cursor-pointer"
              onClick={handleOpenCart}
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{toastMessage}</span>
              <span className="text-[11px] underline text-amber-200 ml-1 font-mono uppercase tracking-wider">
                View Bag →
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {currentView === "home" && (
          <>
            <Navbar onOpenCart={handleOpenCart} />

            <main ref={mainRef}>
              <Hero />
              <About />
              <Products
                onSelectProduct={handleSelectProduct}
                onViewAll={handleViewAllProducts}
              />
              <ImageCarousel />
              <section id="contact" className="py-16 sm:py-24 lg:py-32 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
                <Contact />
                <ContactForm />
              </section>
            </main>

            <Footer fromColor={footerFromColor} />
          </>
        )}

        {currentView === "all-products" && (
          <AllProducts
            onBack={handleBackToCollection}
            onSelectProduct={handleSelectProduct}
            onOpenCart={handleOpenCart}
          />
        )}

        {currentView === "product-details" && selectedProduct && (
          <ProductDetails
            product={selectedProduct}
            onBack={handleBackFromProductDetails}
            onOpenCart={handleOpenCart}
            onBuyNow={handleCheckout}
          />
        )}

        {currentView === "cart" && (
          <Cart
            onBack={handleBackFromCart}
            onCheckout={handleCheckout}
          />
        )}
      </div>
    </>
  );
}

export default function App() {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
}
