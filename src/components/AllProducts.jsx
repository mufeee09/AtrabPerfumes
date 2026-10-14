import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Search, Sparkles, X, Compass, ShoppingBag } from "lucide-react";
import ProductCard from "./ProductCard";
import Footer from "./Footer";
import { PRODUCTS } from "../data/products";
import { useCart } from "../context/CartContext";
import { useSiteContent } from "../context/SiteContentContext";

export default function AllProducts({ onBack, onSelectProduct, onOpenCart }) {
  const { cartCount } = useCart();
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
    window.scrollTo({ top: 0, behavior: "instant" });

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
    { id: "all", label: "All Creations" },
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

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #2c2d32 0%, #1c1d21 25%, #141416 60%, #0e0e10 100%)",
      }}
      className="min-h-screen text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black flex flex-col"
    >
      {/* Top Floating Luxury Header */}
      <header className="sticky top-0 z-40 bg-[#121214]/85 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-3 sm:py-4 transition-all shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          
          {/* Back to Products Navigation Button */}
          <button
            onClick={onBack}
            className="group shrink-0 inline-flex items-center gap-2 sm:gap-2.5 px-3.5 sm:px-5 py-2.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-white text-[11px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.18em] font-sans transition-all duration-300 hover:border-amber-300/60 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300 transition-transform duration-300 group-hover:-translate-x-1" />
            <span><span className="sm:hidden">Back</span><span className="hidden sm:inline">Back to Collection</span></span>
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

          {/* Right Header: Cart Icon */}
          <button
            onClick={onOpenCart}
            aria-label="View shopping bag"
            className="shrink-0 relative inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full border border-amber-300/40 bg-amber-400/5 hover:bg-amber-400/15 text-amber-100 hover:text-white text-xs tracking-wider uppercase transition-all duration-300 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline font-sans">Bag</span>
            {cartCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-amber-300 text-black text-[11px] font-bold flex items-center justify-center font-mono">
                {cartCount}
              </span>
            )}
          </button>

        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-grow pt-10 sm:pt-12 pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8 xl:px-10 max-w-[1360px] mx-auto w-full">
        
        {/* Editorial Page Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-16">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-300/30 bg-white/[0.04] backdrop-blur-md mb-5 sm:mb-6"
          >
            <Compass className="w-3.5 h-3.5 text-amber-300" />
            <span className="text-[10px] sm:text-xs uppercase tracking-[0.22em] sm:tracking-[0.3em] text-amber-100 font-medium">
              The Full Olfactory Archive
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl md:text-6xl font-light text-white font-serif tracking-tight"
          >
            All Fragrance <span className="italic text-amber-200">Creations</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-3 sm:mt-5 text-xs sm:text-base text-white/70 font-light leading-relaxed max-w-xl mx-auto"
          >
            Every flacon in our maison is distilled from pure botanical extracts and matured using timeless French-Eastern maceration techniques.
          </motion.p>
        </div>

        {/* Live Search & Filter Bar */}
        <div className="max-w-2xl mx-auto mb-8 sm:mb-16 flex flex-col gap-4 sm:gap-5">
          {/* Search Box */}
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-4 sm:pl-5 flex items-center pointer-events-none text-white/40">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by perfume name, note (rose, oud, sandalwood)..."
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

          {/* Filter Pills */}
          <div className="flex items-center justify-center flex-wrap gap-1.5 sm:gap-2 pt-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedFilter(cat.id)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs tracking-wider transition-all duration-300 border cursor-pointer ${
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

        {/* All Products Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-3 gap-y-4 sm:gap-6 xl:gap-5 2xl:gap-7">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
              />
            ))}
          </div>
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

      </main>

      {/* Seamless Footer */}
      <Footer fromColor="#0e0e10" />
    </div>
  );
}
