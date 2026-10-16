import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Search, Sparkles, X, ArrowRight } from "lucide-react";
import ProductCard from "./ProductCard";
import CategoryRail from "./CategoryRail";
import { PRODUCTS } from "../data/products";
import { useSiteContent, getActiveProducts } from "../context/SiteContentContext";

export default function Products({ onOpenCheckout, onViewAll, onSelectProduct }) {
  const { content, productsList: allProducts = PRODUCTS } = useSiteContent();
  // Inactive flacons (switched off in the admin) are hidden from customers
  const productsList = getActiveProducts(allProducts);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("all");

  // Keep the search + filter bar exactly where it is on screen when the results change
  // (the grid gets shorter/taller and the browser would otherwise shift the page).
  const filterBarRef = useRef(null);
  const pinnedTop = useRef(null);
  const pinBar = () => {
    const el = filterBarRef.current;
    pinnedTop.current = el ? el.getBoundingClientRect().top : null;
  };
  const selectFilter = (id) => {
    if (id === selectedFilter) return;
    pinBar();
    setSelectedFilter(id);
  };
  const changeSearch = (value) => {
    pinBar();
    setSearchTerm(value);
  };
  useLayoutEffect(() => {
    const el = filterBarRef.current;
    if (pinnedTop.current == null || !el) return;
    const shift = el.getBoundingClientRect().top - pinnedTop.current;
    pinnedTop.current = null;
    if (Math.abs(shift) > 0.5) window.scrollBy({ top: shift, left: 0, behavior: "instant" });
  }, [selectedFilter, searchTerm]);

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

  // How many flacons each family holds (shown in the "all families" list)
  const inFamily = (item, id) =>
    id === "all" ||
    (item.category && item.category.toLowerCase() === id) ||
    (item.family && item.family.toLowerCase().includes(id));
  const familyCounts = Object.fromEntries(categories.map((c) => [c.id, productsList.filter((i) => inFamily(i, c.id)).length]));

  const filteredProducts = productsList.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.family.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.allNotes || []).some((n) => n.toLowerCase().includes(searchTerm.toLowerCase()));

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

  const activeLabel = categories.find((c) => c.id === selectedFilter)?.label || "this family";

  // Display only first 4 products on the home screen
  const displayedProducts = filteredProducts.slice(0, 4);

  return (
    <section id="products" style={{ overflowAnchor: "none" }} className="relative py-16 sm:py-28 lg:py-36 px-4 sm:px-6 lg:px-8 xl:px-10 overflow-hidden">
      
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
        <div ref={filterBarRef} className="max-w-2xl mx-auto mb-8 sm:mb-16 flex flex-col gap-4 sm:gap-5">
          {/* Search Box with Glassmorphism */}
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-4 sm:pl-5 flex items-center pointer-events-none text-white/40">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => changeSearch(e.target.value)}
              placeholder="Search by name or note…"
              className="w-full pl-11 sm:pl-12 pr-10 py-3 sm:py-4 rounded-full bg-white/[0.06] backdrop-blur-md border border-white/15 focus:border-amber-300/80 text-white placeholder-white/35 text-xs sm:text-sm tracking-wide outline-none transition-all duration-300 focus:shadow-[0_0_25px_rgba(198,160,82,0.25)]"
            />
            {searchTerm && (
              <button
                onClick={() => changeSearch("")}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-white/40 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <CategoryRail categories={categories} counts={familyCounts} selected={selectedFilter} onSelect={selectFilter} />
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
            {filteredProducts.length > 0 && (
              <div className="mt-10 sm:mt-16 text-center flex flex-col items-center">
                <button
                  onClick={() => onViewAll?.(selectedFilter)}
                  className="group relative inline-flex items-center gap-3 px-8 sm:px-10 py-3.5 sm:py-4 rounded-full bg-white text-black font-semibold text-xs sm:text-sm tracking-[0.2em] uppercase overflow-hidden shadow-[0_10px_30px_rgba(255,255,255,0.15)] hover:shadow-[0_15px_40px_rgba(255,255,255,0.3)] transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <span className="relative z-10 flex items-center gap-2.5">
                    <span>More Products</span>
                    <ArrowRight className="w-4 h-4 text-black transition-transform duration-300 group-hover:translate-x-1.5" />
                  </span>
                  <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-amber-200/50 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                </button>
                <p className="text-[11px] uppercase tracking-widest text-white/40 mt-3 font-sans">
                  {selectedFilter === "all"
                    ? `Showing ${displayedProducts.length} of ${productsList.length} curated flacons`
                    : `Showing ${displayedProducts.length} of ${filteredProducts.length} in ${activeLabel}`}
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
                pinBar();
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
