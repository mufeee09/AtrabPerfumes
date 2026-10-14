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

export default function App() {
  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [footerFromColor, setFooterFromColor] = useState("#121214");
  const mainRef = useRef(null);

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
    if (mainRef.current) {
      const sections = mainRef.current.querySelectorAll(":scope > section");
      const count = sections.length;
      // Odd section count ends on #121214 (Dark Grey), even count ends on #2c2d32 (Light Grey)
      setFooterFromColor(count % 2 === 1 ? "#121214" : "#2c2d32");
    }
  }, [loading]);

  return (
    <>
      {loading && <Loader progress={loadProgress} />}

      <div
        className={`min-h-screen bg-[#2c2d32] text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black transition-opacity duration-1000 ${
          loading ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <Navbar />

        <main ref={mainRef}>
          <Hero />
          <About />
          <Products />
          <ImageCarousel />
          <section id="contact" className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
            <Contact />
            <ContactForm />
          </section>
        </main>

        <Footer fromColor={footerFromColor} />
      </div>
    </>
  );
}
