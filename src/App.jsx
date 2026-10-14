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
import { triggerRazorpayCheckout } from "./utils/razorpay";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [footerFromColor, setFooterFromColor] = useState("#121214");
  const [currentView, setCurrentView] = useState("home"); // "home" | "all-products"
  const mainRef = useRef(null);

  useEffect(() => {
    // Check initial URL hash
    if (window.location.hash === "#all-products") {
      setCurrentView("all-products");
    }

    const handlePopState = (e) => {
      if (window.location.hash === "#all-products" || e.state?.page === "all-products") {
        setCurrentView("all-products");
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
    // List of actual imagery in public to preload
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
      // Odd section count ends on #121214 (Dark Grey), even count ends on #2c2d32 (Light Grey)
      setFooterFromColor(count % 2 === 1 ? "#121214" : "#2c2d32");
    }
  }, [loading, currentView]);

  // Navigate to All Products screen
  const handleViewAllProducts = () => {
    window.history.pushState({ page: "all-products" }, "", "#all-products");
    setCurrentView("all-products");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // Navigate back to Home screen and smoothly scroll to the products section
  const handleBackToCollection = () => {
    window.history.pushState({ page: "home" }, "", "#products");
    setCurrentView("home");
    setTimeout(() => {
      const el = document.getElementById("products");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 80);
  };

  // Universal Checkout Trigger
  const handleOpenCheckout = (product) => {
    const selectedVolume = product.selectedVolume?.label || "50ml";
    triggerRazorpayCheckout(product, selectedVolume);
  };

  return (
    <>
      {loading && <Loader progress={loadProgress} />}

      <div
        className={`min-h-screen bg-[#2c2d32] text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black transition-opacity duration-1000 ${
          loading ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {currentView === "home" ? (
          <>
            <Navbar />

            <main ref={mainRef}>
              <Hero />
              <About />
              <Products
                onOpenCheckout={handleOpenCheckout}
                onViewAll={handleViewAllProducts}
              />
              <ImageCarousel />
              <section id="contact" className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
                <Contact />
                <ContactForm />
              </section>
            </main>

            <Footer fromColor={footerFromColor} />
          </>
        ) : (
          <AllProducts
            onBack={handleBackToCollection}
            onOpenCheckout={handleOpenCheckout}
          />
        )}
      </div>
    </>
  );
}
