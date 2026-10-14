import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Maximize2, X, Sparkles } from "lucide-react";
import { GALLERY_CAROUSEL_IMAGES } from "../data/products";

export default function ImageCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [itemsPerView, setItemsPerView] = useState(3);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) {
        setItemsPerView(1);
      } else if (window.innerWidth < 1024) {
        setItemsPerView(2);
      } else {
        setItemsPerView(3);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const total = GALLERY_CAROUSEL_IMAGES.length;

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  // Auto-play interval
  useEffect(() => {
    const interval = setInterval(nextSlide, 5000);
    return () => clearInterval(interval);
  }, [total]);

  // Compute visible slides
  const visibleIndices = Array.from({ length: itemsPerView }, (_, i) => (currentIndex + i) % total);

  return (
    <section id="gallery" className="relative py-24 sm:py-32 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#1a1a1a] via-[#161616] to-[#121212] overflow-hidden">
      
      <div className="max-w-7xl mx-auto text-center">
        
        {/* Section Header */}
        <div className="max-w-3xl mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/[0.04] backdrop-blur-md mb-6">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.3em] text-white/90 font-medium">
              Editorial Showcase
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-light text-white font-serif tracking-tight">
            Visual Poetry & <span className="italic text-amber-200">Essence Stills</span>
          </h2>

          <p className="mt-4 text-xs sm:text-sm text-white/60 font-light max-w-lg mx-auto">
            A curated gallery exploring the light, shadows, and architectural silhouette of each handcrafted flacon.
          </p>
        </div>

        {/* Carousel Viewport Container */}
        <div className="relative max-w-6xl mx-auto">
          
          {/* Arrow Buttons */}
          <button
            onClick={prevSlide}
            aria-label="Previous image"
            className="absolute -left-3 sm:-left-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/70 hover:bg-black text-white border border-white/20 flex items-center justify-center backdrop-blur-lg transition-all duration-300 hover:scale-110 shadow-lg cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <button
            onClick={nextSlide}
            aria-label="Next image"
            className="absolute -right-3 sm:-right-6 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/70 hover:bg-black text-white border border-white/20 flex items-center justify-center backdrop-blur-lg transition-all duration-300 hover:scale-110 shadow-lg cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Cards Track */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleIndices.map((imgIndex) => {
              const item = GALLERY_CAROUSEL_IMAGES[imgIndex];
              return (
                <motion.div
                  key={`${item.id}-${imgIndex}`}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.5 }}
                  onClick={() => setSelectedPhoto(item)}
                  className="group relative aspect-square rounded-3xl overflow-hidden glass-panel border border-white/10 hover:border-amber-400/50 cursor-pointer shadow-lg hover:shadow-2xl transition-all duration-500"
                >
                  <img
                    src={item.url}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-between p-6">
                    <span className="text-xs font-serif text-white uppercase tracking-widest text-left">
                      {item.title}
                    </span>
                    <div className="p-2 rounded-full bg-white/20 backdrop-blur-md text-white">
                      <Maximize2 className="w-4 h-4" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Indicators Bar */}
          <div className="mt-10 flex items-center justify-center gap-2">
            {GALLERY_CAROUSEL_IMAGES.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === idx ? "w-8 bg-amber-300" : "w-2 bg-white/20 hover:bg-white/40"
                }`}
                aria-label={`Jump to slide ${idx + 1}`}
              />
            ))}
          </div>

        </div>

      </div>

      {/* Lightbox Zoom Modal */}
      <AnimatePresence>
        {selectedPhoto && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPhoto(null)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4 sm:p-10 cursor-zoom-out"
          >
            <button
              onClick={() => setSelectedPhoto(null)}
              className="absolute top-6 right-6 p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-4xl max-h-[85vh] rounded-3xl overflow-hidden glass-panel border border-white/20"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={selectedPhoto.url}
                alt={selectedPhoto.title}
                className="w-full h-auto max-h-[80vh] object-contain"
              />
              <div className="p-4 bg-black/70 backdrop-blur-md text-center">
                <p className="text-sm font-serif tracking-widest uppercase text-white">
                  {selectedPhoto.title}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
