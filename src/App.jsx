import React, { useState, useEffect } from "react";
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

  return (
    <>
      {loading && <Loader progress={loadProgress} />}

      <div
        className={`min-h-screen bg-[#2c2d32] text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black transition-opacity duration-1000 ${
          loading ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <Navbar />

        <main>
          <Hero />
          <About />
          <Products />
          <ImageCarousel />
          <section id="contact" className="py-28 sm:py-36 px-4 sm:px-6 lg:px-8 bg-grad-light-dark relative overflow-hidden">
            <Contact />
            <ContactForm />
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
