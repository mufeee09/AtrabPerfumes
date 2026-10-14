import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Search, Sparkles, X, ArrowRight } from "lucide-react";
import ProductCard from "./ProductCard";
import { PRODUCTS } from "../data/products";
import { useSiteContent } from "../context/SiteContentContext";

export default function Products({ onOpenCheckout, onViewAll, onSelectProduct }) {
  const { content } = useSiteContent();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [productsList, setProductsList] = useState(() => {
    try {
      const saved = localStorage.getItem("atrab_custom_products");
      return saved ? JSON.parse(saved) : PRODUCTS;
    } catch {
      return PRODUCTS;
    }
  });

  useEffect(() => {
    const handleUpdate = () => {
      try {
        const saved = localStorage.getItem("atrab_custom_products");
        if (saved) setProductsList(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    };
    window.addEventListener("storage", handleUpdate);
    window.addEventListener("atrab_products_updated", handleUpdate);
    return () => {
      window.removeEventListener("storage", handleUpdate);
      window.removeEventListener("atrab_products_updated", handleUpdate);
    };
  }, []);

  const configuredCategories = content?.categories || [
    "Floral Amber",
    "Fresh Aquatic",
    "Resinous Oud & Woods",
    "Woody Oriental",
    "Extrait de Parfum",
  ];

  const categories = [
    { id: "all", label: "Complete Collection" },
    ...configuredCategories.map((cat) => ({
      id: cat.toLowerCase(),
      label: cat,
    })),
  ];

  const filteredProducts = productsList.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.family.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.notes.top.concat(item.notes.heart, item.notes.base).some((n) => n.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (selectedFilter !== "all") {
      const matchCategory =
        item.category && item.category.toLowerCase() === selectedFilter;
      const matchFamily =
        item.family && item.family.toLowerCase().includes(selectedFilter);
      if (!matchCategory && !matchFamily) return false;
    }

    return true;
  });

  // Display only first 4 products on the home screen
  const displayedProducts = filteredProducts.slice(0, 4);

  return (
    <section id="products" className="relative py-16 sm:py-28 lg:py-36 px-4 sm:px-6 lg:px-8 xl:px-10 overflow-hidden">
      
      {/* Background Lighting Highlight */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(245,158,11,0.05)_0%,_transparent_70%)] pointer-events-none" />

      <div className="relative z-10 max-w-[1360px] mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-16 lg:mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-300/30 bg-white/[0.04] mb-5 sm:mb-6"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.3em] text-amber-100 font-medium">
              Cartier & Grasse Standard
            </span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-[30px] leading-[1.15] sm:leading-tight sm:text-5xl md:text-6xl font-light text-white font-serif tracking-tight"
          >
            The Signature <span className="italic text-amber-200">Collection</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-4 sm:mt-5 text-sm sm:text-base md:text-lg text-white/60 font-light leading-relaxed max-w-xl mx-auto"
          >
            Formulated at maximum perfume concentration (Extrait de Parfum) for unparalleled projection, evolving character, and all-day longevity.
          </motion.p>
        </div>

        {/* Live Search & Filter Bar */}
        <div className="max-w-2xl mx-auto mb-8 sm:mb-16 flex flex-col gap-4 sm:gap-5">
          {/* Search Box with Glassmorphism */}
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-4 sm:pl-5 flex items-center pointer-events-none text-white/40">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or note…"
              className="w-full pl-11 sm:pl-12 pr-10 py-3 sm:py-4 rounded-full bg-white/[0.06] backdrop-blur-md border border-white/15 focus:border-amber-300/80 text-white placeholder-white/35 text-xs sm:text-sm tracking-wide outline-none transition-all duration-300 focus:shadow-[0_0_25px_rgba(198,160,82,0.25)]"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/40 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex items-center sm:justify-center sm:flex-wrap gap-2 pt-1 overflow-x-auto sm:overflow-visible no-scrollbar snap-x scroll-px-4 sm:scroll-px-0">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedFilter(cat.id)}
                className={`shrink-0 snap-start whitespace-nowrap px-4 py-2 rounded-full text-xs tracking-wider transition-all duration-300 border cursor-pointer ${
                  selectedFilter === cat.id
                    ? "bg-white text-black border-white font-medium shadow-md"
                    : "bg-white/[0.03] text-white/70 border-white/10 hover:border-white/30 hover:text-white"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Cards Responsive Grid */}
        {filteredProducts.length > 0 ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-4 sm:gap-6 xl:gap-5 2xl:gap-7">
              {displayedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>

            {/* More Products Button with Arrow */}
            {filteredProducts.length > 4 && (
              <div className="mt-10 sm:mt-16 text-center flex flex-col items-center">
                <button
                  onClick={onViewAll}
                  className="group relative inline-flex items-center gap-3 px-8 sm:px-10 py-3.5 sm:py-4 rounded-full bg-white text-black font-semibold text-xs sm:text-sm tracking-[0.2em] uppercase overflow-hidden shadow-[0_10px_30px_rgba(255,255,255,0.15)] hover:shadow-[0_15px_40px_rgba(255,255,255,0.3)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <span className="relative z-10 flex items-center gap-2.5">
                    <span>More Products</span>
                    <ArrowRight className="w-4 h-4 text-black transition-transform duration-300 group-hover:translate-x-1.5" />
                  </span>
                  <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-amber-200/50 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                </button>
                <p className="text-[11px] uppercase tracking-widest text-white/40 mt-3 font-sans">
                  Showing 4 of {PRODUCTS.length} curated flacons
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="py-14 sm:py-20 px-6 text-center glass-panel rounded-3xl max-w-md mx-auto">
            <p className="text-white/60 text-sm font-light">
              No fragrances matched "{searchTerm}".
            </p>
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedFilter("all");
              }}
              className="mt-4 px-5 py-2 rounded-full text-xs uppercase tracking-wider text-amber-200 border border-amber-300/30 hover:bg-amber-300/10 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>
    </section>
  );
}
