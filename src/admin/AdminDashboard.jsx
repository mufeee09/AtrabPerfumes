import React, { useState, useEffect } from "react";
import {
  Package,
  ShoppingBag,
  MessageSquare,
  ShieldCheck,
  Plus,
  Edit2,
  Trash2,
  LogOut,
  ExternalLink,
  Sparkles,
  Layers,
  Search,
  Check,
  X,
  AlertTriangle,
  User,
} from "lucide-react";
import { PRODUCTS } from "../data/products";
import { auth, db } from "../firebase/config";
import { doc, deleteDoc } from "firebase/firestore";

export default function AdminDashboard({ onLogout, onExitToStore }) {
  const [activeTab, setActiveTab] = useState("products"); // "products" | "orders" | "inquiries" | "security" | "profile"

  // Live products stored in localStorage
  const [productsList, setProductsList] = useState(() => {
    try {
      const saved = localStorage.getItem("atrab_custom_products");
      return saved ? JSON.parse(saved) : PRODUCTS;
    } catch (e) {
      return PRODUCTS;
    }
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  // Form state for creating/editing product
  const [formData, setFormData] = useState({
    id: "",
    name: "",
    tagline: "Extrait de Parfum",
    description: "",
    family: "Floral Amber",
    concentration: "30% Extrait de Parfum",
    longevity: "12+ Hours",
    sillage: "Intense & Magnetic",
    price30: 129,
    price50: 199,
    price100: 349,
    topNotes: "",
    heartNotes: "",
    baseNotes: "",
    badge: "Haute Creation",
    image: "/images/641460.webp",
  });

  // Save changes to localStorage so store reflects updates immediately
  const persistProducts = (updated) => {
    setProductsList(updated);
    try {
      localStorage.setItem("atrab_custom_products", JSON.stringify(updated));
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("atrab_products_updated", { detail: updated }));
    } catch (e) {
      console.error("Could not persist products:", e);
    }
  };

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormData({
      id: `flacon-${Date.now()}`,
      name: "",
      tagline: "Extrait de Parfum",
      description: "",
      family: "Woody Oriental",
      concentration: "30% Extrait de Parfum",
      longevity: "12+ Hours",
      sillage: "Regal & Magnetic",
      price30: 129,
      price50: 199,
      price100: 349,
      topNotes: "Bergamot, Saffron",
      heartNotes: "Damask Rose, Amberwood",
      baseNotes: "Mysore Sandalwood, Oud, Vanilla",
      badge: "New Release",
      image: "/images/641460.webp",
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (p) => {
    setEditingProduct(p);
    setFormData({
      id: p.id,
      name: p.name,
      tagline: p.tagline,
      description: p.description,
      family: p.family,
      concentration: p.concentration,
      longevity: p.longevity,
      sillage: p.sillage,
      price30: p.volumeOptions?.find((v) => v.label === "30ml")?.price || 129,
      price50: p.volumeOptions?.find((v) => v.label === "50ml")?.price || 199,
      price100: p.volumeOptions?.find((v) => v.label === "100ml")?.price || 349,
      topNotes: p.notes?.top?.join(", ") || "",
      heartNotes: p.notes?.heart?.join(", ") || "",
      baseNotes: p.notes?.base?.join(", ") || "",
      badge: p.badge || "",
      image: p.images?.[0] || "/images/641460.webp",
    });
    setIsModalOpen(true);
  };

  const handleDeleteProduct = (id) => {
    if (window.confirm("Are you sure you want to delete this fragrance flacon from the collection?")) {
      const updated = productsList.filter((p) => p.id !== id);
      persistProducts(updated);
    }
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();

    const formattedProduct = {
      id: formData.id || `flacon-${Date.now()}`,
      name: formData.name,
      tagline: formData.tagline,
      description: formData.description,
      family: formData.family,
      concentration: formData.concentration,
      longevity: formData.longevity,
      sillage: formData.sillage,
      badge: formData.badge,
      images: [
        formData.image,
        "/images/pexels-valeriya-965993-transformed.webp",
        "/images/pexels-valeriya-2-transformed.webp",
      ],
      notes: {
        top: formData.topNotes.split(",").map((s) => s.trim()).filter(Boolean),
        heart: formData.heartNotes.split(",").map((s) => s.trim()).filter(Boolean),
        base: formData.baseNotes.split(",").map((s) => s.trim()).filter(Boolean),
      },
      volumeOptions: [
        { label: "30ml", price: Number(formData.price30), popular: false },
        { label: "50ml", price: Number(formData.price50), popular: true },
        { label: "100ml", price: Number(formData.price100), popular: false },
      ],
    };

    if (editingProduct) {
      const updated = productsList.map((p) =>
        p.id === editingProduct.id ? formattedProduct : p
      );
      persistProducts(updated);
    } else {
      persistProducts([formattedProduct, ...productsList]);
    }

    setIsModalOpen(false);
  };

  const filteredProducts = productsList.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.family.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div
      style={{
        background: "linear-gradient(180deg, #2c2d32 0%, #1c1d21 25%, #141416 60%, #0e0e10 100%)",
      }}
      className="min-h-screen text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black flex flex-col text-left"
    >
      {/* Top Administrative Bar */}
      <header className="sticky top-0 z-40 bg-[#121214]/90 backdrop-blur-md border-b border-white/10 px-4 sm:px-8 py-3.5 shadow-lg">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Brand Identity */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-black/60 border border-amber-300/40 p-1 flex items-center justify-center">
              <img
                src="/logos/logo.png"
                alt="Atrab Insignia"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="font-serif text-sm sm:text-base tracking-widest text-white uppercase font-medium block">
                Atrab Aromatics
              </span>
              <span className="text-[9px] tracking-widest uppercase font-mono text-amber-200/80">
                Maison Management Terminal
              </span>
            </div>
          </div>

          {/* Action Links */}
          <div className="flex items-center gap-3">
            <button
              onClick={onExitToStore}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              <span>View Store</span>
              <ExternalLink className="w-3.5 h-3.5 text-white/60" />
            </button>

            {/* Profile Icon: Opens Profile Screen with Sign Out */}
            <button
              onClick={() => setActiveTab("profile")}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                activeTab === "profile"
                  ? "bg-amber-300 text-black shadow-[0_0_15px_rgba(252,211,77,0.4)]"
                  : "border border-white/20 bg-white/5 hover:bg-white/15 text-white/80 hover:text-white"
              }`}
              title="Administrator Profile & Session"
            >
              <User className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 pb-6 border-b border-white/10 overflow-x-auto">
          <button
            onClick={() => setActiveTab("products")}
            className={`px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] font-mono transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === "products"
                ? "bg-white text-black font-semibold shadow-md"
                : "bg-white/[0.04] text-white/70 hover:text-white border border-white/10"
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Fragrance Products ({productsList.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] font-mono transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === "orders"
                ? "bg-white text-black font-semibold shadow-md"
                : "bg-white/[0.04] text-white/70 hover:text-white border border-white/10"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Customer Orders</span>
          </button>

          <button
            onClick={() => setActiveTab("inquiries")}
            className={`px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] font-mono transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === "inquiries"
                ? "bg-white text-black font-semibold shadow-md"
                : "bg-white/[0.04] text-white/70 hover:text-white border border-white/10"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Concierge Inquiries</span>
          </button>

          <button
            onClick={() => setActiveTab("security")}
            className={`px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] font-mono transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
              activeTab === "security"
                ? "bg-white text-black font-semibold shadow-md"
                : "bg-white/[0.04] text-white/70 hover:text-white border border-white/10"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>2FA & Security</span>
          </button>
        </div>

        {/* Tab 1: Products Management */}
        {activeTab === "products" && (
          <div className="pt-8">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
              {/* Search */}
              <div className="relative flex-grow max-w-md">
                <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Filter flacons by title or notes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300/80"
                />
              </div>

              {/* Add New Product Button */}
              <button
                onClick={handleOpenAddModal}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
              >
                <Plus className="w-4 h-4 text-black" />
                <span>Add New Flacon</span>
              </button>
            </div>

            {/* Products Table */}
            <div className="rounded-3xl border border-white/10 bg-[#191a1e]/80 overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-black/40 border-b border-white/10 text-white/60 font-mono uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-4 px-6">Flacon</th>
                      <th className="py-4 px-6">Category / Notes</th>
                      <th className="py-4 px-6">Volume Pricing</th>
                      <th className="py-4 px-6">Badge</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <img
                              src={p.images?.[0] || "/images/641460.webp"}
                              alt={p.name}
                              className="w-12 h-12 rounded-xl object-cover bg-black/40 border border-white/10"
                            />
                            <div>
                              <span className="font-serif text-sm font-medium text-white block">
                                {p.name}
                              </span>
                              <span className="text-[10px] text-amber-200/80 font-mono">
                                {p.tagline}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-6">
                          <span className="text-white/80 block">{p.family}</span>
                          <span className="text-[10px] text-white/40 block truncate max-w-xs">
                            {p.notes?.top?.concat(p.notes?.heart || []).slice(0, 3).join(", ")}
                          </span>
                        </td>

                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2 font-mono text-[11px]">
                            {p.volumeOptions?.map((v) => (
                              <span
                                key={v.label}
                                className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/70"
                              >
                                {v.label}: ₹{v.price}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="py-4 px-6">
                          {p.badge ? (
                            <span className="px-2.5 py-1 rounded-full text-[9px] font-mono uppercase bg-amber-400/10 text-amber-200 border border-amber-300/30">
                              {p.badge}
                            </span>
                          ) : (
                            <span className="text-white/30">—</span>
                          )}
                        </td>

                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => handleOpenEditModal(p)}
                              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition-colors cursor-pointer"
                              title="Edit product"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 transition-colors cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Orders */}
        {activeTab === "orders" && (
          <div className="pt-8">
            <div className="p-12 text-center rounded-3xl bg-[#191a1e]/80 border border-white/10">
              <ShoppingBag className="w-12 h-12 text-amber-300/50 mx-auto mb-3" />
              <h3 className="text-lg font-serif text-white mb-1">Razorpay Live Orders Channel</h3>
              <p className="text-xs text-white/60 max-w-md mx-auto">
                Customer payments processed through Razorpay test keys are tracked via payment IDs and notifications.
              </p>
            </div>
          </div>
        )}

        {/* Tab 3: Inquiries */}
        {activeTab === "inquiries" && (
          <div className="pt-8">
            <div className="p-12 text-center rounded-3xl bg-[#191a1e]/80 border border-white/10">
              <MessageSquare className="w-12 h-12 text-amber-300/50 mx-auto mb-3" />
              <h3 className="text-lg font-serif text-white mb-1">Concierge Consultation Inbox</h3>
              <p className="text-xs text-white/60 max-w-md mx-auto">
                Inquiries submitted via the Bespoke Consultation form are transmitted directly to <strong>mmufeed493@gmail.com</strong> via EmailJS.
              </p>
            </div>
          </div>
        )}

        {/* Tab 4: Security & 2FA */}
        {activeTab === "security" && (
          <div className="pt-8 max-w-xl mx-auto">
            <div className="p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 shadow-xl space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
                <div>
                  <h3 className="text-base font-serif text-white">Two-Factor Authentication Status</h3>
                  <span className="text-xs text-emerald-300 font-mono">Active (Google / Microsoft Authenticator)</span>
                </div>
              </div>

              <p className="text-xs text-white/70 font-light leading-relaxed">
                Your administrative terminal is protected with RFC 6238 Time-based One-Time Passwords (TOTP). If you need to pair a new device or phone, you can reconfigure the authenticator key below.
              </p>

              <button
                onClick={async () => {
                  if (window.confirm("This will erase your current 2FA key and ask you to scan a new QR code on your next login. Continue?")) {
                    const uid = auth.currentUser?.uid;
                    if (uid) {
                      try {
                        await deleteDoc(doc(db, "admin_security", uid));
                      } catch (e) {
                        console.warn(e);
                      }
                      localStorage.removeItem(`atrab_2fa_${uid}`);
                    }
                    localStorage.removeItem("atrab_admin_2fa_secret");
                    alert("2FA secret cleared. You will be prompted to setup a new Authenticator on next sign in.");
                    onLogout();
                  }
                }}
                className="w-full py-3 rounded-xl border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-200 text-xs uppercase tracking-wider font-semibold transition-colors cursor-pointer"
              >
                Reset & Re-Pair Authenticator App
              </button>
            </div>
          </div>
        )}

        {/* Tab 5: Dedicated Profile & Session Management Screen */}
        {activeTab === "profile" && (
          <div className="pt-8 max-w-xl mx-auto">
            <div className="p-8 sm:p-10 rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.8)] backdrop-blur-2xl relative overflow-hidden text-center">
              {/* Decorative background glow */}
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

              {/* Profile Card Header */}
              <div className="mb-8 relative z-10">
                <div className="w-20 h-20 rounded-full bg-gradient-to-b from-amber-400/20 to-black/60 border border-amber-300/40 mx-auto mb-4 flex items-center justify-center text-amber-300 shadow-xl">
                  <User className="w-9 h-9" />
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 mb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Active Administrator
                </span>
                <h2 className="text-xl sm:text-2xl font-serif text-white tracking-wide">
                  Executive Profile
                </h2>
                <p className="text-xs text-white/50 font-mono mt-1 break-all">
                  {auth.currentUser?.email || "admin@atrabaromatics.com"}
                </p>
              </div>

              {/* Account Details Box */}
              <div className="space-y-3 mb-8 relative z-10 text-left">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <span className="text-[11px] font-mono uppercase text-white/50">Session Security</span>
                  <span className="text-xs font-mono text-amber-200">2FA Verified (TOTP)</span>
                </div>
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <span className="text-[11px] font-mono uppercase text-white/50">Admin Identifier</span>
                  <span className="text-xs font-mono text-white/70 truncate max-w-[200px]">
                    {auth.currentUser?.uid || "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <span className="text-[11px] font-mono uppercase text-white/50">Access Scope</span>
                  <span className="text-xs font-mono text-emerald-300">Full Catalog & Operations</span>
                </div>
              </div>

              {/* Sign Out Action */}
              <div className="space-y-3 relative z-10">
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full py-4 rounded-full bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-200 font-mono text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2.5 transition-all shadow-[0_4px_25px_rgba(239,68,68,0.15)] hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-red-400" />
                  <span>Sign Out of Administration</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("products")}
                  className="w-full py-3 rounded-full border border-white/10 hover:bg-white/5 text-white/70 hover:text-white text-xs uppercase tracking-wider font-mono transition-colors cursor-pointer"
                >
                  ← Return to Fragrance Products
                </button>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Product Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl bg-[#1d1e22] border border-white/15 p-6 sm:p-8 shadow-2xl my-8 text-left">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6">
              <h3 className="text-xl font-serif text-white">
                {editingProduct ? `Edit: ${editingProduct.name}` : "Create New Luxury Flacon"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-full text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                    Flacon Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Royal Oud Noir"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={formData.tagline}
                    onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                    placeholder="e.g. Extrait de Parfum"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              <div>
                <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                  Description *
                </label>
                <textarea
                  required
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Artisanal description of the fragrance..."
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                    Fragrance Family
                  </label>
                  <input
                    type="text"
                    value={formData.family}
                    onChange={(e) => setFormData({ ...formData, family: e.target.value })}
                    placeholder="Woody Amber"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                    Concentration
                  </label>
                  <input
                    type="text"
                    value={formData.concentration}
                    onChange={(e) => setFormData({ ...formData, concentration: e.target.value })}
                    placeholder="30% Pure Extrait"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                    Badge Tag
                  </label>
                  <input
                    type="text"
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    placeholder="Bestseller / New"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              {/* Volume Pricing */}
              <div className="p-3 rounded-2xl bg-black/40 border border-white/5 space-y-2">
                <span className="block uppercase tracking-wider text-amber-200 font-mono text-[10px]">
                  Flacon Pricing (INR ₹)
                </span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-white/50 block">30ml Price</label>
                    <input
                      type="number"
                      required
                      value={formData.price30}
                      onChange={(e) => setFormData({ ...formData, price30: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-white/50 block">50ml Price</label>
                    <input
                      type="number"
                      required
                      value={formData.price50}
                      onChange={(e) => setFormData({ ...formData, price50: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-white/50 block">100ml Price</label>
                    <input
                      type="number"
                      required
                      value={formData.price100}
                      onChange={(e) => setFormData({ ...formData, price100: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Olfactory Notes */}
              <div className="space-y-2">
                <div>
                  <label className="block uppercase tracking-wider text-white/60 font-mono text-[10px]">
                    Top Notes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.topNotes}
                    onChange={(e) => setFormData({ ...formData, topNotes: e.target.value })}
                    placeholder="Bergamot, Saffron, Cardamom"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-white/60 font-mono text-[10px]">
                    Heart Notes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.heartNotes}
                    onChange={(e) => setFormData({ ...formData, heartNotes: e.target.value })}
                    placeholder="Turkish Rose, Amber, Incense"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-wider text-white/60 font-mono text-[10px]">
                    Base Notes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.baseNotes}
                    onChange={(e) => setFormData({ ...formData, baseNotes: e.target.value })}
                    placeholder="Sandalwood, Oud, Vanilla, Musk"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-white/15 text-white/70 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-white text-black font-semibold uppercase tracking-wider hover:bg-amber-100 cursor-pointer"
                >
                  Save Flacon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
