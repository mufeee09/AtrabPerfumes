import React, { useState } from "react";
import { motion } from "framer-motion";
import { Search, Sparkles, X, Filter } from "lucide-react";
import ProductCard from "./ProductCard";
import { PRODUCTS } from "../data/products";

export default function Products({ onOpenCheckout }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");

  const categories = [
    { id: "all", label: "Complete Collection" },
    { id: "bestseller", label: "Bestsellers" },
    { id: "floral", label: "Floral Amber" },
    { id: "aquatic", label: "Fresh Aquatic" },
    { id: "woody", label: "Resinous Oud & Woods" }
  ];

  const filteredProducts = PRODUCTS.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.family.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.notes.top.concat(item.notes.heart, item.notes.base).some((n) => n.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (selectedFilter === "bestseller") return item.badge === "Bestseller";
    if (selectedFilter === "floral") return item.family.includes("Floral");
    if (selectedFilter === "aquatic") return item.family.includes("Aquatic");
    if (selectedFilter === "woody") return item.family.includes("Woody") || item.family.includes("Amber");

    return true;
  });

  return (
    <section id="products" className="relative py-28 sm:py-36 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#1e1e1e] via-[#141414] to-[#1a1a1a] overflow-hidden">
      
      {/* Background Lighting Highlight */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full bg-amber-500/5 blur-[160px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 sm:mb-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-amber-300/30 bg-white/[0.04] backdrop-blur-md mb-6"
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
            className="text-3xl sm:text-5xl md:text-6xl font-light text-white font-serif tracking-tight"
          >
            The Signature <span className="italic text-amber-200">Collection</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="mt-5 text-sm sm:text-base md:text-lg text-white/60 font-light leading-relaxed max-w-xl mx-auto"
          >
            Formulated at maximum perfume concentration (Extrait de Parfum) for unparalleled projection, evolving character, and all-day longevity.
          </motion.p>
        </div>

        {/* Live Search & Filter Bar */}
        <div className="max-w-2xl mx-auto mb-12 sm:mb-16 flex flex-col gap-5">
          {/* Search Box with Glassmorphism */}
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-white/40">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by perfume name, note (rose, oud, sea salt)..."
              className="w-full pl-12 pr-10 py-3.5 sm:py-4 rounded-full bg-white/[0.06] backdrop-blur-xl border border-white/15 focus:border-amber-300/80 text-white placeholder-white/35 text-xs sm:text-sm tracking-wide outline-none transition-all duration-300 focus:shadow-[0_0_25px_rgba(198,160,82,0.25)]"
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
          <div className="flex items-center justify-center flex-wrap gap-2 pt-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedFilter(cat.id)}
                className={`px-4 py-2 rounded-full text-xs tracking-wider transition-all duration-300 border cursor-pointer ${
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onBuyNow={onOpenCheckout}
              />
            ))}
          </div>
        ) : (
          <div className="py-20 text-center glass-panel rounded-3xl max-w-md mx-auto">
            <p className="text-white/60 text-sm font-light">
              No fragrances matched "{searchTerm}".
            </p>
            <button
              onClick={() => {
                setSearchTerm("");
                setSelectedFilter("all");
              }}
              className="mt-4 px-5 py-2 rounded-full text-xs uppercase tracking-wider text-amber-200 border border-amber-300/30 hover:bg-amber-300/10 transition-colors"
            >
              Reset Filters
            </button>
          </div>
        )}

      </div>
    </section>
  );
}
