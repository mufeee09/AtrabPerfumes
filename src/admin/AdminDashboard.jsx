import React, { useState, useEffect } from "react";
import {
  Layers,
  Sparkles,
  Crown,
  Package,
  Phone,
  Compass,
  ShoppingBag,
  MessageSquare,
  ShieldCheck,
  Cloud,
  User,
  ExternalLink,
  LogOut,
  Plus,
  Trash2,
  Edit2,
  ArrowUp,
  ArrowDown,
  Check,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  Menu,
  X,
  Search,
  Save,
  RotateCcw,
  Mail,
  MapPin,
} from "lucide-react";
import { PRODUCTS } from "../data/products";
import { auth, db } from "../firebase/config";
import { doc, deleteDoc } from "firebase/firestore";
import { useSiteContent, DEFAULT_SITE_CONTENT } from "../context/SiteContentContext";
import { getCloudinaryConfig, saveCloudinaryConfig, uploadToCloudinary } from "../utils/cloudinary";
import ImageUploadField from "./components/ImageUploadField";
import ConfirmModal from "./components/ConfirmModal";

export default function AdminDashboard({ onLogout, onExitToStore }) {
  // Navigation active tab:
  // "header" | "hero" | "about" | "products" | "contact" | "footer" | "cloudinary" | "orders" | "inquiries" | "security" | "profile"
  const [activeTab, setActiveTab] = useState("header");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [saveToast, setSaveToast] = useState("");

  // Universal Custom Confirmation Dialogue State
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    cancelText: "Cancel",
    type: "danger", // "danger" | "save" | "exit" | "warning"
    onConfirm: () => {},
  });

  const requestConfirmation = ({
    title,
    message,
    confirmText = "Confirm",
    cancelText = "Cancel",
    type = "danger",
    onConfirm,
  }) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      confirmText,
      cancelText,
      type,
      onConfirm: () => {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        if (typeof onConfirm === "function") {
          onConfirm();
        }
      },
    });
  };

  const handleViewStoreWithConfirmation = () => {
    requestConfirmation({
      title: "Exit Suite & View Store",
      message:
        "Proceeding to the public boutique will securely sign out your administrative session. Are you sure you wish to exit?",
      confirmText: "Sign Out & View Store",
      cancelText: "Stay in Admin",
      type: "exit",
      onConfirm: async () => {
        try {
          await auth.signOut();
        } catch (e) {
          console.warn("Sign out during view store error:", e);
        }
        if (typeof onLogout === "function") onLogout();
        if (typeof onExitToStore === "function") onExitToStore();
      },
    });
  };

  const handleSignOutWithConfirmation = () => {
    requestConfirmation({
      title: "Confirm Admin Sign Out",
      message:
        "Are you sure you want to conclude your administrative session? You will need to re-authenticate with 2FA to access the suite again.",
      confirmText: "Sign Out",
      cancelText: "Cancel",
      type: "exit",
      onConfirm: async () => {
        try {
          await auth.signOut();
        } catch (e) {
          console.warn("Sign out error:", e);
        }
        if (typeof onLogout === "function") onLogout();
      },
    });
  };

  const { content, updateSection, saveAllToFirebase, productsList, setProductsList } = useSiteContent();

  // Local form states for sections so admin can edit and click "Save Changes"
  const [headerForm, setHeaderForm] = useState(content.header || DEFAULT_SITE_CONTENT.header);
  const [heroForm, setHeroForm] = useState(content.hero || DEFAULT_SITE_CONTENT.hero);
  const [aboutForm, setAboutForm] = useState(content.about || DEFAULT_SITE_CONTENT.about);
  const [contactForm, setContactForm] = useState(content.contact || DEFAULT_SITE_CONTENT.contact);
  const [footerForm, setFooterForm] = useState(content.footer || DEFAULT_SITE_CONTENT.footer);
  const [isSavingToFirebase, setIsSavingToFirebase] = useState(false);

  // Sync with context updates
  useEffect(() => {
    if (content.header) setHeaderForm(content.header);
    if (content.hero) setHeroForm(content.hero);
    if (content.about) setAboutForm(content.about);
    if (content.contact) setContactForm(content.contact);
    if (content.footer) setFooterForm(content.footer);
  }, [content]);

  const [productSearch, setProductSearch] = useState("");
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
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

  // Cloudinary Config Form
  const [cloudinaryForm, setCloudinaryForm] = useState(getCloudinaryConfig());
  const [testingCloudinary, setTestingCloudinary] = useState(false);
  const [cloudinaryStatus, setCloudinaryStatus] = useState("");

  // 2FA Reset Confirmation Modal
  const [show2FAResetModal, setShow2FAResetModal] = useState(false);
  const [isResetting2FA, setIsResetting2FA] = useState(false);

  // Categories State
  const categories = content.categories || DEFAULT_SITE_CONTENT.categories;
  const [newCategoryName, setNewCategoryName] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    const cat = newCategoryName.trim();
    if (categories.includes(cat)) {
      alert("Category already exists!");
      return;
    }
    const updated = [...categories, cat];
    await updateSection("categories", updated);
    setNewCategoryName("");
    notifySave(`Category "${cat}" added`);
  };

  const handleDeleteCategory = (catToDelete) => {
    requestConfirmation({
      title: "Delete Fragrance Category",
      message: `Are you sure you want to delete category "${catToDelete}"? Existing flacons will keep their current family until updated.`,
      confirmText: "Delete Category",
      type: "danger",
      onConfirm: async () => {
        const updated = categories.filter((c) => c !== catToDelete);
        await updateSection("categories", updated);
        notifySave(`Category "${catToDelete}" removed`);
      },
    });
  };

  // Contact repeatable fields handlers
  const handleAddEmail = () => {
    const emails = [...(contactForm.emails || [contactForm.email || ""])];
    emails.push("");
    setContactForm({ ...contactForm, emails });
  };
  const handleUpdateEmail = (index, value) => {
    const emails = [...(contactForm.emails || [contactForm.email || ""])];
    emails[index] = value;
    setContactForm({ ...contactForm, emails, email: emails[0] || "" });
  };
  const handleDeleteEmail = (index) => {
    const emailVal = (contactForm.emails || [contactForm.email || ""])[index];
    requestConfirmation({
      title: "Remove Concierge Email",
      message: `Are you sure you want to remove ${emailVal ? `"${emailVal}"` : "this email address"} from the concierge contact list?`,
      confirmText: "Remove Email",
      type: "danger",
      onConfirm: () => {
        const emails = (contactForm.emails || [contactForm.email || ""]).filter((_, i) => i !== index);
        setContactForm({ ...contactForm, emails, email: emails[0] || "" });
      },
    });
  };

  const handleAddPhone = () => {
    const phones = [...(contactForm.phones || [contactForm.phone || ""])];
    phones.push("");
    setContactForm({ ...contactForm, phones });
  };
  const handleUpdatePhone = (index, value) => {
    const phones = [...(contactForm.phones || [contactForm.phone || ""])];
    phones[index] = value;
    setContactForm({ ...contactForm, phones, phone: phones[0] || "" });
  };
  const handleDeletePhone = (index) => {
    const phoneVal = (contactForm.phones || [contactForm.phone || ""])[index];
    requestConfirmation({
      title: "Remove Phone Line",
      message: `Are you sure you want to remove ${phoneVal ? `"${phoneVal}"` : "this phone number"} from direct contact lines?`,
      confirmText: "Remove Phone",
      type: "danger",
      onConfirm: () => {
        const phones = (contactForm.phones || [contactForm.phone || ""]).filter((_, i) => i !== index);
        setContactForm({ ...contactForm, phones, phone: phones[0] || "" });
      },
    });
  };

  const handleAddLocation = () => {
    const locations = [...(contactForm.locations || DEFAULT_SITE_CONTENT.contact.locations)];
    locations.push({
      id: `loc-${Date.now()}`,
      name: "",
      address: "",
    });
    setContactForm({ ...contactForm, locations });
  };
  const handleUpdateLocation = (index, field, value) => {
    const locations = [...(contactForm.locations || DEFAULT_SITE_CONTENT.contact.locations)];
    locations[index] = { ...locations[index], [field]: value };
    setContactForm({ ...contactForm, locations, location: locations[0]?.address || "" });
  };
  const handleDeleteLocation = (index) => {
    const loc = (contactForm.locations || DEFAULT_SITE_CONTENT.contact.locations)[index];
    requestConfirmation({
      title: "Remove Atelier Location",
      message: `Are you sure you want to remove ${loc?.name ? `"${loc.name}"` : "this location"} from your boutique ateliers?`,
      confirmText: "Remove Location",
      type: "danger",
      onConfirm: () => {
        const locations = (contactForm.locations || DEFAULT_SITE_CONTENT.contact.locations).filter((_, i) => i !== index);
        setContactForm({ ...contactForm, locations, location: locations[0]?.address || "" });
      },
    });
  };

  // Footer Column 1: Maison Links Handlers
  const handleAddMaisonLink = () => {
    const links = [...(footerForm.maisonLinks || DEFAULT_SITE_CONTENT.footer.maisonLinks)];
    links.push({ label: "", href: "#about" });
    setFooterForm({ ...footerForm, maisonLinks: links });
  };
  const handleUpdateMaisonLink = (index, field, value) => {
    const links = [...(footerForm.maisonLinks || DEFAULT_SITE_CONTENT.footer.maisonLinks)];
    links[index] = { ...links[index], [field]: value };
    setFooterForm({ ...footerForm, maisonLinks: links });
  };
  const handleDeleteMaisonLink = (index) => {
    const item = (footerForm.maisonLinks || DEFAULT_SITE_CONTENT.footer.maisonLinks)[index];
    requestConfirmation({
      title: "Remove Maison Link",
      message: `Are you sure you want to remove "${item?.label || "this link"}" from The Maison column?`,
      confirmText: "Remove Link",
      type: "danger",
      onConfirm: () => {
        const links = (footerForm.maisonLinks || DEFAULT_SITE_CONTENT.footer.maisonLinks).filter((_, i) => i !== index);
        setFooterForm({ ...footerForm, maisonLinks: links });
      },
    });
  };

  // Footer Column 2: Creations Links Handlers
  const handleAddCreationsLink = () => {
    const links = [...(footerForm.creationsLinks || DEFAULT_SITE_CONTENT.footer.creationsLinks)];
    links.push({ label: "", href: "#products" });
    setFooterForm({ ...footerForm, creationsLinks: links });
  };
  const handleUpdateCreationsLink = (index, field, value) => {
    const links = [...(footerForm.creationsLinks || DEFAULT_SITE_CONTENT.footer.creationsLinks)];
    links[index] = { ...links[index], [field]: value };
    setFooterForm({ ...footerForm, creationsLinks: links });
  };
  const handleDeleteCreationsLink = (index) => {
    const item = (footerForm.creationsLinks || DEFAULT_SITE_CONTENT.footer.creationsLinks)[index];
    requestConfirmation({
      title: "Remove Creations Link",
      message: `Are you sure you want to remove "${item?.label || "this link"}" from the Creations column?`,
      confirmText: "Remove Link",
      type: "danger",
      onConfirm: () => {
        const links = (footerForm.creationsLinks || DEFAULT_SITE_CONTENT.footer.creationsLinks).filter((_, i) => i !== index);
        setFooterForm({ ...footerForm, creationsLinks: links });
      },
    });
  };

  // Footer Column 4: Assurance Items Handlers
  const handleAddAssuranceItem = () => {
    const items = [...(footerForm.assuranceItems || DEFAULT_SITE_CONTENT.footer.assuranceItems)];
    items.push("");
    setFooterForm({ ...footerForm, assuranceItems: items });
  };
  const handleUpdateAssuranceItem = (index, value) => {
    const items = [...(footerForm.assuranceItems || DEFAULT_SITE_CONTENT.footer.assuranceItems)];
    items[index] = value;
    setFooterForm({ ...footerForm, assuranceItems: items });
  };
  const handleDeleteAssuranceItem = (index) => {
    const item = (footerForm.assuranceItems || DEFAULT_SITE_CONTENT.footer.assuranceItems)[index];
    requestConfirmation({
      title: "Remove Assurance Point",
      message: `Are you sure you want to remove "${item || "this point"}" from the Assurance column?`,
      confirmText: "Remove Point",
      type: "danger",
      onConfirm: () => {
        const items = (footerForm.assuranceItems || DEFAULT_SITE_CONTENT.footer.assuranceItems).filter((_, i) => i !== index);
        setFooterForm({ ...footerForm, assuranceItems: items });
      },
    });
  };

  // New Header Link Form
  const [newLink, setNewLink] = useState({ name: "", href: "#" });

  const notifySave = (sectionName) => {
    setSaveToast(`${sectionName} successfully updated and synced across boutique!`);
    setTimeout(() => setSaveToast(""), 3500);
  };

  const handleSaveAllToFirebase = () => {
    requestConfirmation({
      title: "Publish Entire Boutique to Firebase",
      message:
        "This will push all boutique sections (Header, Hero, About Maison, Fragrance Categories, All Catalog Products, Contact & Ateliers, Footer & Socials) directly to individual Firebase collections. These updates will be immediately live for all customers. Proceed?",
      confirmText: "Save To Firebase",
      cancelText: "Cancel",
      type: "save",
      onConfirm: async () => {
        setIsSavingToFirebase(true);
        try {
          await saveAllToFirebase({
            header: headerForm,
            hero: heroForm,
            about: aboutForm,
            contact: contactForm,
            footer: footerForm,
            categories: categories,
            products: productsList,
          });
          notifySave("All boutique sections & products");
        } catch (err) {
          console.error("Firebase bulk save error:", err);
          alert("Failed to save to Firebase: " + (err.message || err));
        } finally {
          setIsSavingToFirebase(false);
        }
      },
    });
  };

  /* ---------------- Save Handlers with Confirmation ---------------- */

  const handleSaveHeader = (e) => {
    if (e) e.preventDefault();
    requestConfirmation({
      title: "Save Header & Navigation",
      message: "Are you sure you want to publish updated header navigation, logo, and concierge button live to the storefront?",
      confirmText: "Publish Live",
      type: "save",
      onConfirm: async () => {
        await updateSection("header", headerForm);
        notifySave("Header & Navigation");
      },
    });
  };

  const handleSaveHero = (e) => {
    if (e) e.preventDefault();
    requestConfirmation({
      title: "Save Hero Showcase",
      message: "Are you sure you want to publish updated hero editorial headlines, call-to-actions, and 3 trust pillars?",
      confirmText: "Publish Live",
      type: "save",
      onConfirm: async () => {
        await updateSection("hero", heroForm);
        notifySave("Hero Section");
      },
    });
  };

  const handleSaveAbout = (e) => {
    if (e) e.preventDefault();
    requestConfirmation({
      title: "Save About Maison",
      message: "Are you sure you want to publish updated Maison history, pillars, and formulation quote live?",
      confirmText: "Publish Live",
      type: "save",
      onConfirm: async () => {
        await updateSection("about", aboutForm);
        notifySave("About Section");
      },
    });
  };

  const handleSaveContact = (e) => {
    if (e) e.preventDefault();
    requestConfirmation({
      title: "Save Contact Details",
      message: "Are you sure you want to publish updated concierge emails, direct lines, and atelier locations?",
      confirmText: "Publish Live",
      type: "save",
      onConfirm: async () => {
        await updateSection("contact", contactForm);
        notifySave("Contact & Atelier Details");
      },
    });
  };

  const handleSaveFooter = (e) => {
    if (e) e.preventDefault();
    requestConfirmation({
      title: "Save Footer Configuration",
      message: "Are you sure you want to publish updated footer insignia, social handles, 4 editorial columns, and assurance items?",
      confirmText: "Publish Live",
      type: "save",
      onConfirm: async () => {
        await updateSection("footer", footerForm);
        notifySave("Footer Configuration");
      },
    });
  };

  /* Header Links Reordering & Management */
  const moveLink = (index, direction) => {
    const links = [...headerForm.links];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= links.length) return;
    const [moved] = links.splice(index, 1);
    links.splice(targetIndex, 0, moved);
    setHeaderForm({ ...headerForm, links });
  };

  const deleteLink = (index) => {
    const link = headerForm.links[index];
    requestConfirmation({
      title: "Remove Navigation Link",
      message: `Are you sure you want to remove "${link?.name || "this link"}" from the boutique navigation header?`,
      confirmText: "Remove Link",
      type: "danger",
      onConfirm: () => {
        const links = headerForm.links.filter((_, i) => i !== index);
        setHeaderForm({ ...headerForm, links });
      },
    });
  };

  const addLink = () => {
    if (!newLink.name.trim()) return;
    const links = [
      ...headerForm.links,
      {
        id: `link-${Date.now()}`,
        name: newLink.name.trim(),
        href: newLink.href.trim() || "#",
      },
    ];
    setHeaderForm({ ...headerForm, links });
    setNewLink({ name: "", href: "#" });
  };

  /* Product Save Handler */
  const persistProducts = (updated) => {
    setProductsList(updated);
    try {
      localStorage.setItem("atrab_custom_products", JSON.stringify(updated));
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("atrab_products_updated", { detail: updated }));
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    const isEdit = Boolean(editingProduct);
    requestConfirmation({
      title: isEdit ? "Save Flacon Modifications" : "Introduce New Flacon",
      message: isEdit
        ? `Are you sure you want to save modifications to "${productForm.name}"?`
        : `Are you sure you want to introduce "${productForm.name}" to the live boutique?`,
      confirmText: isEdit ? "Save Flacon" : "Create Flacon",
      type: "save",
      onConfirm: () => {
        const formatted = {
          id: productForm.id || `flacon-${Date.now()}`,
          name: productForm.name,
          tagline: productForm.tagline,
          description: productForm.description,
          family: productForm.family,
          category: productForm.category || categories[0] || "Floral Amber",
          concentration: productForm.concentration,
          longevity: productForm.longevity,
          sillage: productForm.sillage,
          badge: productForm.badge,
          image: productForm.image || "/images/641460.webp",
          volumePricing: {
            "30ml": Number(productForm.price30) || 129,
            "50ml": Number(productForm.price50) || 199,
            "100ml": Number(productForm.price100) || 349,
          },
          notes: {
            top: productForm.topNotes.split(",").map((n) => n.trim()).filter(Boolean),
            heart: productForm.heartNotes.split(",").map((n) => n.trim()).filter(Boolean),
            base: productForm.baseNotes.split(",").map((n) => n.trim()).filter(Boolean),
          },
          features: [
            productForm.concentration,
            productForm.longevity,
            productForm.sillage,
          ],
        };

        let updated;
        if (editingProduct) {
          updated = productsList.map((p) => (p.id === editingProduct.id ? formatted : p));
        } else {
          updated = [formatted, ...productsList];
        }

        persistProducts(updated);
        setIsProductModalOpen(false);
        notifySave(`Flacon "${productForm.name}"`);
      },
    });
  };

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      id: `flacon-${Date.now()}`,
      name: "",
      tagline: "Extrait de Parfum",
      description: "",
      family: "Floral Amber",
      category: categories[0] || "Floral Amber",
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
      image: "",
    });
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod) => {
    setEditingProduct(prod);
    setProductForm({
      id: prod.id,
      name: prod.name,
      tagline: prod.tagline || "Extrait de Parfum",
      description: prod.description || "",
      family: prod.family || "Floral Amber",
      category: prod.category || prod.family || categories[0] || "Floral Amber",
      concentration: prod.concentration || "30% Extrait de Parfum",
      longevity: prod.longevity || "12+ Hours",
      sillage: prod.sillage || "Intense & Magnetic",
      price30: prod.volumePricing?.["30ml"] || 129,
      price50: prod.volumePricing?.["50ml"] || 199,
      price100: prod.volumePricing?.["100ml"] || 349,
      topNotes: prod.notes?.top?.join(", ") || "",
      heartNotes: prod.notes?.heart?.join(", ") || "",
      baseNotes: prod.notes?.base?.join(", ") || "",
      badge: prod.badge || "Haute Creation",
      image: prod.image || "",
    });
    setIsProductModalOpen(true);
  };

  const handleDeleteProduct = (id) => {
    const prod = productsList.find((p) => p.id === id);
    requestConfirmation({
      title: "Delete Fragrance Flacon",
      message: `Are you sure you want to permanently remove "${prod?.name || "this fragrance"}" from the boutique collection?`,
      confirmText: "Delete Flacon",
      type: "danger",
      onConfirm: () => {
        const updated = productsList.filter((p) => p.id !== id);
        persistProducts(updated);
        notifySave("Product removed");
      },
    });
  };

  /* Cloudinary Test Connection */
  const handleTestCloudinary = () => {
    requestConfirmation({
      title: "Save Cloudinary Credentials",
      message: "Are you sure you want to save and test these Cloudinary integration credentials?",
      confirmText: "Save & Test",
      type: "save",
      onConfirm: async () => {
        setTestingCloudinary(true);
        setCloudinaryStatus("");
        try {
          saveCloudinaryConfig(cloudinaryForm);
          // Create a tiny 1x1 transparent PNG blob for test upload
          const byteCharacters = atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=");
          const byteNumbers = new Array(byteCharacters.length);
          for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
          }
          const byteArray = new Uint8Array(byteNumbers);
          const testBlob = new Blob([byteArray], { type: "image/png" });

          const res = await uploadToCloudinary(testBlob);
          if (res.url) {
            setCloudinaryStatus("success");
            notifySave("Cloudinary Settings");
          }
        } catch (err) {
          console.error("Cloudinary test error:", err);
          setCloudinaryStatus(err.message || "Connection failed. Please check preset and cloud name.");
        } finally {
          setTestingCloudinary(false);
        }
      },
    });
  };

  /* 2FA Reconfiguration */
  const execute2FAReset = async () => {
    setIsResetting2FA(true);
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
    setIsResetting2FA(false);
    setShow2FAResetModal(false);
    onLogout();
  };

  const filteredProducts = productsList.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.family.toLowerCase().includes(productSearch.toLowerCase()) ||
      p.description.toLowerCase().includes(productSearch.toLowerCase())
  );

  const navMenuItems = [
    { group: "STORE SECTIONS", items: [
      { id: "header", label: "Header & Navigation", icon: Layers },
      { id: "hero", label: "Hero Showcase", icon: Sparkles },
      { id: "about", label: "About Maison", icon: Crown },
      { id: "products", label: "Fragrance Products", icon: Package, badge: productsList.length },
      { id: "contact", label: "Contact & Atelier", icon: Phone },
      { id: "footer", label: "Footer & Socials", icon: Compass },
    ]},
    { group: "OPERATIONS", items: [
      { id: "orders", label: "Customer Orders", icon: ShoppingBag },
      { id: "inquiries", label: "Concierge Inquiries", icon: MessageSquare },
    ]},
    { group: "INTEGRATIONS & SYSTEM", items: [
      { id: "cloudinary", label: "Cloudinary Assets", icon: Cloud, isBadge: "Active" },
      { id: "security", label: "2FA & Security", icon: ShieldCheck },
      { id: "profile", label: "Executive Profile", icon: User },
    ]},
  ];

  return (
    <div className="min-h-screen bg-[#141416] text-atrab-cream font-sans flex flex-col md:flex-row selection:bg-amber-300 selection:text-black">
      
      {/* Toast Notification */}
      {saveToast && (
        <div className="fixed top-6 right-6 z-[9999] px-5 py-3 rounded-2xl bg-emerald-950/90 border border-emerald-400/40 text-emerald-200 text-xs font-mono shadow-[0_10px_35px_rgba(0,0,0,0.8)] flex items-center gap-2.5 backdrop-blur-md animate-in fade-in slide-in-from-top-4">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      {/* Custom 2FA Reset Confirmation Modal */}
      {show2FAResetModal && (
        <div className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm rounded-3xl bg-[#18191d] border border-amber-400/30 p-6 sm:p-7 shadow-[0_25px_60px_rgba(0,0,0,0.9)] text-left">
            <button
              onClick={() => setShow2FAResetModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-white/40 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-400/20 flex items-center justify-center mb-4 text-amber-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-serif text-white tracking-wide mb-1.5">
              Reconfigure 2-Factor Authentication?
            </h3>
            <p className="text-xs text-white/60 leading-relaxed mb-4">
              This will unbind your existing Authenticator key. You will be logged out and asked to scan a new QR code on your next login.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShow2FAResetModal(false)}
                className="px-4 py-2 rounded-full border border-white/10 text-white/70 text-xs font-mono"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={execute2FAReset}
                disabled={isResetting2FA}
                className="px-5 py-2 rounded-full bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 text-xs font-mono flex items-center gap-2"
              >
                {isResetting2FA ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : "Confirm Reset"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirmation Dialogue Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        type={confirmModal.type}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* ---------------- MOBILE TOP BAR ---------------- */}
      <div className="md:hidden flex items-center justify-between p-4 bg-[#191a1e] border-b border-white/10 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <img src="/logos/logo.png" alt="Atrab" className="w-7 h-7 object-contain" />
          <span className="font-serif text-sm tracking-wider text-white">Atrab Admin</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveAllToFirebase}
            disabled={isSavingToFirebase}
            className="px-2.5 py-1.5 rounded-full bg-gradient-to-r from-amber-400 to-amber-300 text-black font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-amber-400/20 cursor-pointer active:scale-95 transition-all disabled:opacity-50"
            title="Save To Firebase"
          >
            {isSavingToFirebase ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span className="hidden xs:inline">Save</span>
          </button>
          <button
            onClick={handleViewStoreWithConfirmation}
            className="p-2 rounded-full bg-white/5 border border-white/10 text-white text-xs cursor-pointer hover:bg-white/10"
            title="View Store"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
          <button
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="p-2 rounded-full bg-white/5 border border-white/10 text-white"
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* ---------------- LUXURY SIDEBAR ---------------- */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 lg:w-80 bg-[#17181c]/95 backdrop-blur-2xl border-r border-white/10 flex flex-col transition-transform duration-300 md:static md:translate-x-0 ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="p-6 border-b border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-black/60 border border-amber-300/40 p-1.5 flex items-center justify-center shrink-0 shadow-lg">
            <img src="/logos/logo.png" alt="Atrab Insignia" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <h1 className="font-serif text-sm tracking-widest text-white uppercase truncate font-medium">
              Atrab Aromatics
            </h1>
            <p className="text-[9px] uppercase tracking-[0.2em] font-mono text-amber-300/80">
              Executive Management Suite
            </p>
          </div>
        </div>

        {/* Navigation Section Groups */}
        <div className="flex-grow overflow-y-auto px-4 py-5 space-y-6">
          {navMenuItems.map((section, idx) => (
            <div key={idx}>
              <h3 className="px-3 text-[10px] uppercase font-mono tracking-[0.2em] text-white/40 mb-2">
                {section.group}
              </h3>
              <nav className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileSidebarOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-mono tracking-wide transition-all cursor-pointer ${
                        isActive
                          ? "bg-amber-300 text-black font-semibold shadow-md shadow-amber-300/10"
                          : "text-white/70 hover:text-white hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className={`w-4 h-4 ${isActive ? "text-black" : "text-amber-300/70"}`} />
                        <span>{item.label}</span>
                      </div>
                      {item.badge !== undefined && (
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full ${
                            isActive ? "bg-black/20 text-black" : "bg-white/10 text-white/70"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {item.isBadge && (
                        <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {item.isBadge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Sidebar Footer with Quick Links */}
        <div className="p-4 border-t border-white/10 space-y-2 bg-black/20">
          <button
            onClick={handleViewStoreWithConfirmation}
            className="w-full py-2.5 px-3.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-white text-xs font-mono flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-amber-300" />
            <span>Preview Boutique</span>
          </button>
          <button
            onClick={() => {
              setActiveTab("profile");
              setMobileSidebarOpen(false);
            }}
            className="w-full py-2 px-3 text-[11px] font-mono text-white/50 hover:text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <User className="w-3.5 h-3.5 text-amber-300/70" />
            <span className="truncate">{auth.currentUser?.email || "Account Profile"}</span>
          </button>
        </div>
      </aside>

      {/* ---------------- MAIN CONTENT WORKSPACE ---------------- */}
      <main className="flex-grow min-w-0 flex flex-col overflow-y-auto">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[#17181c]/90 backdrop-blur-xl border-b border-white/10 px-6 sm:px-8 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-serif text-white tracking-wide capitalize">
              {activeTab === "cloudinary"
                ? "Cloudinary Asset Integration"
                : activeTab === "products"
                ? "Fragrance Flacons & Volume Pricing"
                : activeTab === "profile"
                ? "Executive Profile & Session"
                : `${activeTab} Management`}
            </h2>
            <p className="text-[11px] text-white/40 font-mono">
              Live Content & Section Customizer
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveAllToFirebase}
              disabled={isSavingToFirebase}
              className="px-4 py-2 rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-200 hover:from-amber-300 hover:to-amber-100 text-black font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-amber-400/20 cursor-pointer active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSavingToFirebase ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Save To Firebase</span>
                </>
              )}
            </button>

            <button
              onClick={handleViewStoreWithConfirmation}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 text-white text-xs uppercase tracking-wider font-mono transition-colors cursor-pointer"
            >
              <span>View Store</span>
              <ExternalLink className="w-3.5 h-3.5 text-white/60" />
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                activeTab === "profile"
                  ? "bg-amber-300 text-black shadow-md shadow-amber-300/30"
                  : "border border-white/20 bg-white/5 hover:bg-white/15 text-white/80 hover:text-white"
              }`}
              title="Administrator Profile"
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Section Body */}
        <div className="p-6 sm:p-8 lg:p-10 max-w-5xl w-full mx-auto space-y-8">

          {/* ==================== 1. HEADER SECTION ==================== */}
          {activeTab === "header" && (
            <form onSubmit={handleSaveHeader} className="space-y-6">
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-lg text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-300" />
                  Header Brand Identity & Logo
                </h3>

                {/* Logo Image with Cloudinary */}
                <ImageUploadField
                  label="Maison Brand Logo"
                  value={headerForm.logo}
                  onChange={(url) => setHeaderForm({ ...headerForm, logo: url })}
                  helperText="Upload transparent PNG or SVG logo for the sticky navigation bar."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Brand Name
                    </label>
                    <input
                      type="text"
                      value={headerForm.brandName}
                      onChange={(e) => setHeaderForm({ ...headerForm, brandName: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-cinzel text-xs tracking-widest outline-none focus:border-amber-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Brand Tagline / Subtitle
                    </label>
                    <input
                      type="text"
                      value={headerForm.brandSubtitle}
                      onChange={(e) => setHeaderForm({ ...headerForm, brandSubtitle: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-mono text-xs tracking-widest outline-none focus:border-amber-300"
                    />
                  </div>
                </div>
              </div>

              {/* Navigation Links Order & Add/Delete */}
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <h3 className="font-serif text-lg text-white">Navigation Menu Links</h3>
                  <span className="text-[11px] text-white/40 font-mono">
                    Drag or use arrows to change link order
                  </span>
                </div>

                <div className="space-y-2.5">
                  {headerForm.links.map((link, idx) => (
                    <div
                      key={link.id || idx}
                      className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2 flex-grow min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-black/40 text-amber-200 text-xs font-mono flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={link.name}
                          onChange={(e) => {
                            const links = [...headerForm.links];
                            links[idx].name = e.target.value;
                            setHeaderForm({ ...headerForm, links });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs w-36 sm:w-48 outline-none focus:border-amber-300 font-medium"
                          placeholder="Label"
                        />
                        <input
                          type="text"
                          value={link.href}
                          onChange={(e) => {
                            const links = [...headerForm.links];
                            links[idx].href = e.target.value;
                            setHeaderForm({ ...headerForm, links });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/70 text-xs font-mono flex-grow outline-none focus:border-amber-300"
                          placeholder="Anchor e.g. #products"
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveLink(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveLink(idx, 1)}
                          disabled={idx === headerForm.links.length - 1}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLink(idx)}
                          className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 cursor-pointer"
                          title="Delete link"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add New Link Bar */}
                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="text"
                    value={newLink.name}
                    onChange={(e) => setNewLink({ ...newLink, name: e.target.value })}
                    placeholder="New link name (e.g. Atelier)"
                    className="w-full sm:w-1/2 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                  />
                  <input
                    type="text"
                    value={newLink.href}
                    onChange={(e) => setNewLink({ ...newLink, href: e.target.value })}
                    placeholder="Anchor target (e.g. #atelier)"
                    className="w-full sm:w-1/2 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-mono text-xs outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    onClick={addLink}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Link</span>
                  </button>
                </div>
              </div>

              {/* Header Concierge CTA Button Card */}
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-300" />
                    <h3 className="font-serif text-lg text-white">Header Concierge CTA Button</h3>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={headerForm.conciergeButton?.enabled !== false}
                      onChange={(e) =>
                        setHeaderForm({
                          ...headerForm,
                          conciergeButton: {
                            ...headerForm.conciergeButton,
                            enabled: e.target.checked,
                          },
                        })
                      }
                      className="accent-amber-300 w-4 h-4 rounded cursor-pointer"
                    />
                    <span className="text-xs text-white/70 font-mono">Show Button</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Button Label
                    </label>
                    <input
                      type="text"
                      value={headerForm.conciergeButton?.label || "Concierge"}
                      onChange={(e) =>
                        setHeaderForm({
                          ...headerForm,
                          conciergeButton: {
                            ...headerForm.conciergeButton,
                            label: e.target.value,
                          },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                      placeholder="Concierge"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Button Target Link (Anchor or URL)
                    </label>
                    <input
                      type="text"
                      value={headerForm.conciergeButton?.href || "#contact"}
                      onChange={(e) =>
                        setHeaderForm({
                          ...headerForm,
                          conciergeButton: {
                            ...headerForm.conciergeButton,
                            href: e.target.value,
                          },
                        })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-mono text-xs outline-none focus:border-amber-300"
                      placeholder="#contact"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-xs uppercase tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>Save Header & Navigation</span>
                </button>
              </div>
            </form>
          )}

          {/* ==================== 2. HERO SECTION ==================== */}
          {activeTab === "hero" && (
            <form onSubmit={handleSaveHero} className="space-y-6">
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-lg text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  Hero Showcase Editorial Content
                </h3>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                    Prestige Eyebrow Capsule Text
                  </label>
                  <input
                    type="text"
                    value={heroForm.pillText}
                    onChange={(e) => setHeroForm({ ...heroForm, pillText: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                    placeholder="Where Luxury Meets Legacy"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Main Headline (Line 1)
                    </label>
                    <input
                      type="text"
                      value={heroForm.headlinePart1}
                      onChange={(e) => setHeroForm({ ...heroForm, headlinePart1: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-serif text-sm outline-none focus:border-amber-300"
                      placeholder="Discover Your"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Headline Gradient Accent (Line 2)
                    </label>
                    <input
                      type="text"
                      value={heroForm.headlineAccent}
                      onChange={(e) => setHeroForm({ ...heroForm, headlineAccent: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-amber-200 font-serif text-sm outline-none focus:border-amber-300"
                      placeholder="Signature Scent"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                    Editorial Subtitle Paragraph
                  </label>
                  <textarea
                    rows={3}
                    value={heroForm.subtitle}
                    onChange={(e) => setHeroForm({ ...heroForm, subtitle: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs leading-relaxed outline-none focus:border-amber-300 resize-none"
                    placeholder="Artisanal extrait de parfum sculpted with rare botanicals..."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Primary CTA Button Label
                    </label>
                    <input
                      type="text"
                      value={heroForm.primaryCta}
                      onChange={(e) => setHeroForm({ ...heroForm, primaryCta: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                      placeholder="Explore Collection"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Secondary CTA Button Label
                    </label>
                    <input
                      type="text"
                      value={heroForm.secondaryCta}
                      onChange={(e) => setHeroForm({ ...heroForm, secondaryCta: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                      placeholder="Bespoke Consultation"
                    />
                  </div>
                </div>
              </div>

              {/* Three Hero Trust Pillars Editor */}
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <h3 className="font-serif text-lg text-white">Three Hero Trust Pillars</h3>
                  <span className="text-[11px] text-white/40 font-mono">
                    Shown directly beneath the hero CTA buttons
                  </span>
                </div>

                <div className="space-y-4">
                  {(heroForm.pillars || DEFAULT_SITE_CONTENT.hero.pillars).map((pillar, idx) => (
                    <div key={pillar.id || idx} className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                          Pillar #{idx + 1}
                        </span>
                        <span className="text-[10px] text-white/40 font-mono">
                          Icon: {pillar.icon || "Award"}
                        </span>
                      </div>
                      <input
                        type="text"
                        value={pillar.title}
                        onChange={(e) => {
                          const pillars = [...(heroForm.pillars || DEFAULT_SITE_CONTENT.hero.pillars)];
                          pillars[idx] = { ...pillars[idx], title: e.target.value };
                          setHeroForm({ ...heroForm, pillars });
                        }}
                        placeholder="Pillar Title (e.g. Extrait Concentration)"
                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-serif font-medium"
                      />
                      <textarea
                        rows={2}
                        value={pillar.description}
                        onChange={(e) => {
                          const pillars = [...(heroForm.pillars || DEFAULT_SITE_CONTENT.hero.pillars)];
                          pillars[idx] = { ...pillars[idx], description: e.target.value };
                          setHeroForm({ ...heroForm, pillars });
                        }}
                        placeholder="Pillar Description..."
                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white/70 text-xs leading-relaxed resize-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-xs uppercase tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>Save Hero Section</span>
                </button>
              </div>
            </form>
          )}

          {/* ==================== 3. ABOUT SECTION ==================== */}
          {activeTab === "about" && (
            <form onSubmit={handleSaveAbout} className="space-y-6">
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-lg text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Crown className="w-5 h-5 text-amber-300" />
                  About Maison & Narrative
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Section Kicker
                    </label>
                    <input
                      type="text"
                      value={aboutForm.kicker}
                      onChange={(e) => setAboutForm({ ...aboutForm, kicker: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                      placeholder="Our Story"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Main Section Title
                    </label>
                    <input
                      type="text"
                      value={aboutForm.title}
                      onChange={(e) => setAboutForm({ ...aboutForm, title: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-serif text-sm outline-none focus:border-amber-300"
                      placeholder="The Alchemy of Rare Distillations"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                    Story Paragraph 1
                  </label>
                  <textarea
                    rows={3}
                    value={aboutForm.description1}
                    onChange={(e) => setAboutForm({ ...aboutForm, description1: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs leading-relaxed outline-none focus:border-amber-300 resize-none"
                  />
                </div>

                {/* Master Formulation Philosophy Callout */}
                <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 block">
                    Master Formulation Philosophy Quote Callout
                  </span>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Philosophy Quote
                    </label>
                    <textarea
                      rows={3}
                      value={aboutForm.philosophyQuote?.quote || DEFAULT_SITE_CONTENT.about.philosophyQuote.quote}
                      onChange={(e) =>
                        setAboutForm({
                          ...aboutForm,
                          philosophyQuote: {
                            ...(aboutForm.philosophyQuote || DEFAULT_SITE_CONTENT.about.philosophyQuote),
                            quote: e.target.value,
                          },
                        })
                      }
                      placeholder="“True perfumery is neither chemistry nor fashion. It is the sacred art of bottling an emotion and letting it whisper for hours upon the skin.”"
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs leading-relaxed outline-none focus:border-amber-300 resize-none font-serif italic"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Philosophy Attribution / Subtitle
                    </label>
                    <input
                      type="text"
                      value={aboutForm.philosophyQuote?.author || DEFAULT_SITE_CONTENT.about.philosophyQuote.author}
                      onChange={(e) =>
                        setAboutForm({
                          ...aboutForm,
                          philosophyQuote: {
                            ...(aboutForm.philosophyQuote || DEFAULT_SITE_CONTENT.about.philosophyQuote),
                            author: e.target.value,
                          },
                        })
                      }
                      placeholder="ATRAB AROMATICS • Master Formulation Philosophy"
                      className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white/80 font-mono text-xs outline-none focus:border-amber-300"
                    />
                  </div>
                </div>
              </div>

              {/* 3 Heritage Pillars */}
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-lg text-white pb-3 border-b border-white/10">
                  Three Maison Heritage Pillars
                </h3>

                <div className="space-y-4">
                  {aboutForm.features.map((feat, idx) => (
                    <div key={feat.id || idx} className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                          Pillar #{idx + 1}
                        </span>
                        <input
                          type="text"
                          value={feat.highlight}
                          onChange={(e) => {
                            const features = [...aboutForm.features];
                            features[idx].highlight = e.target.value;
                            setAboutForm({ ...aboutForm, features });
                          }}
                          placeholder="Badge e.g. Pure Botanicals"
                          className="px-3 py-1 rounded-full bg-white/5 border border-white/10 text-amber-200 text-[11px] font-mono text-right"
                        />
                      </div>
                      <input
                        type="text"
                        value={feat.title}
                        onChange={(e) => {
                          const features = [...aboutForm.features];
                          features[idx].title = e.target.value;
                          setAboutForm({ ...aboutForm, features });
                        }}
                        placeholder="Pillar Title"
                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs font-serif font-medium"
                      />
                      <textarea
                        rows={2}
                        value={feat.description}
                        onChange={(e) => {
                          const features = [...aboutForm.features];
                          features[idx].description = e.target.value;
                          setAboutForm({ ...aboutForm, features });
                        }}
                        placeholder="Description of craftsmanship..."
                        className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white/70 text-xs leading-relaxed resize-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-xs uppercase tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>Save About Section</span>
                </button>
              </div>
            </form>
          )}

          {/* ==================== 4. PRODUCTS SECTION ==================== */}
          {activeTab === "products" && (
            <div className="space-y-6">
              {/* Category Management Bar */}
              <div className="p-5 sm:p-6 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-serif text-white font-medium flex items-center gap-2">
                      <Layers className="w-4 h-4 text-amber-300" />
                      Fragrance Collection Categories
                    </h3>
                    <p className="text-[11px] text-white/40 font-mono mt-0.5">
                      Create categories first, then select them when adding flacons
                    </p>
                  </div>

                  {/* Add New Category Input */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder="New Category (e.g. Pure Oud)"
                      className="px-3.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                    />
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="px-4 py-1.5 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 border border-amber-300/30 text-xs font-mono font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Category</span>
                    </button>
                  </div>
                </div>

                {/* Category Badges / Pills */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
                  <span className="text-[10px] uppercase tracking-wider font-mono text-white/40 mr-1">
                    Active Categories:
                  </span>
                  {categories.map((cat, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-white/[0.05] border border-white/10 text-white/90"
                    >
                      <span>{cat}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
                        className="text-white/40 hover:text-red-400 transition-colors cursor-pointer"
                        title={`Delete ${cat}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                <div className="relative flex-grow max-w-md">
                  <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search flacons by name, family, category..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddProduct}
                  className="px-6 py-2.5 rounded-full bg-white text-black hover:bg-amber-100 font-mono text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Flacon</span>
                </button>
              </div>

              {/* Products Table */}
              <div className="rounded-3xl bg-[#191a1e]/90 border border-white/10 overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-white/[0.02] text-white/40 font-mono uppercase tracking-widest text-[10px]">
                        <th className="py-4 px-6">Flacon</th>
                        <th className="py-4 px-6">Category</th>
                        <th className="py-4 px-6">Family & Notes</th>
                        <th className="py-4 px-6">Volume Pricing</th>
                        <th className="py-4 px-6">Badge</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-sans">
                      {filteredProducts.map((p) => (
                        <tr key={p.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-xl bg-black/60 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                                <img
                                  src={p.image || "/images/641460.webp"}
                                  alt={p.name}
                                  className="w-full h-full object-contain"
                                  onError={(e) => {
                                    e.target.src = "/images/641460.webp";
                                  }}
                                />
                              </div>
                              <div>
                                <h4 className="font-serif text-sm text-white font-medium">{p.name}</h4>
                                <span className="text-[10px] text-amber-200/70 font-mono block">
                                  {p.tagline || "Extrait de Parfum"}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-amber-400/10 text-amber-200 border border-amber-300/20">
                              {p.category || p.family || "Classic"}
                            </span>
                          </td>
                          <td className="py-4 px-6 max-w-xs">
                            <p className="text-white/80 font-medium">{p.family}</p>
                            <p className="text-white/40 text-[11px] truncate">
                              {[...(p.notes?.top || []), ...(p.notes?.heart || [])].slice(0, 3).join(", ")}
                            </p>
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap font-mono text-[11px] text-amber-200">
                            30ml: ₹{p.volumePricing?.["30ml"] || 129} • 50ml: ₹{p.volumePricing?.["50ml"] || 199} • 100ml: ₹{p.volumePricing?.["100ml"] || 349}
                          </td>
                          <td className="py-4 px-6 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-full text-[9px] font-mono uppercase tracking-wider bg-amber-400/10 text-amber-300 border border-amber-300/20">
                              {p.badge || "Classic"}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenEditProduct(p)}
                                className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/80 hover:text-white transition-colors cursor-pointer"
                                title="Edit flacon"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(p.id)}
                                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 transition-colors cursor-pointer"
                                title="Delete flacon"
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

          {/* ==================== 5. CONTACT & ATELIER ==================== */}
          {activeTab === "contact" && (
            <form onSubmit={handleSaveContact} className="space-y-6">
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-lg text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Phone className="w-5 h-5 text-amber-300" />
                  Contact & Concierge Studio Details
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Section Kicker
                    </label>
                    <input
                      type="text"
                      value={contactForm.kicker}
                      onChange={(e) => setContactForm({ ...contactForm, kicker: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Main Section Title
                    </label>
                    <input
                      type="text"
                      value={contactForm.title}
                      onChange={(e) => setContactForm({ ...contactForm, title: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-serif text-sm outline-none focus:border-amber-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                    Concierge Subtitle Description
                  </label>
                  <textarea
                    rows={2}
                    value={contactForm.subtitle}
                    onChange={(e) => setContactForm({ ...contactForm, subtitle: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs leading-relaxed outline-none focus:border-amber-300 resize-none"
                  />
                </div>

                {/* Repeatable Concierge Emails */}
                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-[11px] uppercase tracking-wider text-white/90 font-mono flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-amber-300" />
                        Concierge Email Addresses
                      </label>
                      <p className="text-[11px] text-white/40">
                        Add one or more liaisons for VIP inquiries and concierge orders
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddEmail}
                      className="px-3 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Email</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(contactForm.emails && contactForm.emails.length > 0
                      ? contactForm.emails
                      : [contactForm.email || ""]
                    ).map((emailVal, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="email"
                          value={emailVal}
                          placeholder="concierge@atrab-aromatics.com"
                          onChange={(e) => handleUpdateEmail(idx, e.target.value)}
                          className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
                        />
                        {(contactForm.emails?.length > 1 || (!contactForm.emails && idx > 0)) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteEmail(idx)}
                            className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                            title="Remove Email"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Repeatable Direct Phones */}
                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-[11px] uppercase tracking-wider text-white/90 font-mono flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-amber-300" />
                        Direct WhatsApp & Phone Lines
                      </label>
                      <p className="text-[11px] text-white/40">
                        Add international helpline numbers, WhatsApp direct concierge lines
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddPhone}
                      className="px-3 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Phone</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(contactForm.phones && contactForm.phones.length > 0
                      ? contactForm.phones
                      : [contactForm.phone || ""]
                    ).map((phoneVal, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={phoneVal}
                          placeholder="+971 4 312 8900"
                          onChange={(e) => handleUpdatePhone(idx, e.target.value)}
                          className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
                        />
                        {(contactForm.phones?.length > 1 || (!contactForm.phones && idx > 0)) && (
                          <button
                            type="button"
                            onClick={() => handleDeletePhone(idx)}
                            className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                            title="Remove Phone"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Repeatable Maison Atelier Locations */}
                <div className="pt-4 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-[11px] uppercase tracking-wider text-white/90 font-mono flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-amber-300" />
                        Maison Atelier Locations
                      </label>
                      <p className="text-[11px] text-white/40">
                        Physical flagship boutiques, perfume salons, and appointment suites
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddLocation}
                      className="px-3 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Location</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(contactForm.locations && contactForm.locations.length > 0
                      ? contactForm.locations
                      : [
                          {
                            id: "loc-default",
                            name: "Dubai Flagship Atelier",
                            address: contactForm.location || "Avenue Montaigne Suite, Dubai Hills Estate, UAE",
                          },
                        ]
                    ).map((loc, idx) => (
                      <div
                        key={loc.id || idx}
                        className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3 relative group"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[10px] uppercase tracking-widest text-amber-300 font-mono">
                            Location #{idx + 1}
                          </span>
                          {(contactForm.locations?.length > 1 || idx > 0) && (
                            <button
                              type="button"
                              onClick={() => handleDeleteLocation(idx)}
                              className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 font-mono cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-white/60 font-mono mb-1">
                              Boutique / Atelier Name
                            </label>
                            <input
                              type="text"
                              value={loc.name || ""}
                              placeholder="e.g. Dubai Flagship Atelier"
                              onChange={(e) => handleUpdateLocation(idx, "name", e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-white/60 font-mono mb-1">
                              Physical Address
                            </label>
                            <input
                              type="text"
                              value={loc.address || ""}
                              placeholder="e.g. Avenue Montaigne Suite, Dubai Hills Estate, UAE"
                              onChange={(e) => handleUpdateLocation(idx, "address", e.target.value)}
                              className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Operating Hours */}
                <div className="pt-4 border-t border-white/10">
                  <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                    Operating Hours
                  </label>
                  <input
                    type="text"
                    value={contactForm.hours || ""}
                    onChange={(e) => setContactForm({ ...contactForm, hours: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-xs uppercase tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>Save Contact Details</span>
                </button>
              </div>
            </form>
          )}

          {/* ==================== 6. FOOTER SECTION ==================== */}
          {activeTab === "footer" && (
            <form onSubmit={handleSaveFooter} className="space-y-6">
              {/* Card 1: Brand Insignia & Inscription */}
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-lg text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  Footer Brand Insignia & Royal Inscription
                </h3>

                <ImageUploadField
                  label="Footer Insignia Logo"
                  value={footerForm.logo}
                  onChange={(url) => setFooterForm({ ...footerForm, logo: url })}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Brand Name Inscription
                    </label>
                    <input
                      type="text"
                      value={footerForm.brandName || ""}
                      placeholder="ATRAB AROMATICS"
                      onChange={(e) => setFooterForm({ ...footerForm, brandName: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-serif text-xs outline-none focus:border-amber-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Motto / Subtitle
                    </label>
                    <input
                      type="text"
                      value={footerForm.motto || ""}
                      placeholder="Where Luxury Meets Legacy"
                      onChange={(e) => setFooterForm({ ...footerForm, motto: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-serif italic text-xs outline-none focus:border-amber-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Copyright Notice
                    </label>
                    <input
                      type="text"
                      value={footerForm.copyright || ""}
                      placeholder="Atrab Aromatics. All Rights Reserved. Crafted for Olfactory Royalty."
                      onChange={(e) => setFooterForm({ ...footerForm, copyright: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-mono text-xs outline-none focus:border-amber-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Bottom Right Tagline Accent
                    </label>
                    <input
                      type="text"
                      value={footerForm.bottomTagline || ""}
                      placeholder="CRAFTED FOR PERFECTION & ELEGANCE"
                      onChange={(e) => setFooterForm({ ...footerForm, bottomTagline: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-amber-200 font-mono text-xs outline-none focus:border-amber-300"
                    />
                  </div>
                </div>
              </div>

              {/* Card 2: Social Channels & Direct Helpline */}
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-lg text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Phone className="w-5 h-5 text-amber-300" />
                  Social Channels & Direct Helpline
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Instagram Profile URL
                    </label>
                    <input
                      type="url"
                      value={footerForm.instagramUrl || ""}
                      placeholder="https://www.instagram.com/atrab_aromatics"
                      onChange={(e) => setFooterForm({ ...footerForm, instagramUrl: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      WhatsApp Direct Number
                    </label>
                    <input
                      type="text"
                      value={footerForm.whatsappNumber || ""}
                      placeholder="+916360751727"
                      onChange={(e) => setFooterForm({ ...footerForm, whatsappNumber: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Direct Phone Helpline (Phone Icon)
                    </label>
                    <input
                      type="text"
                      value={footerForm.directPhone || ""}
                      placeholder="+91 63607 51727"
                      onChange={(e) => setFooterForm({ ...footerForm, directPhone: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Facebook URL
                    </label>
                    <input
                      type="url"
                      value={footerForm.facebookUrl || ""}
                      placeholder="https://facebook.com"
                      onChange={(e) => setFooterForm({ ...footerForm, facebookUrl: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: 4 Cartier Editorial Columns */}
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-lg text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-300" />
                  Four Cartier Editorial Columns
                </h3>

                {/* Column 1: The Maison */}
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/5">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                        Column 1
                      </span>
                      <h4 className="font-serif text-sm text-white">The Maison Links</h4>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddMaisonLink}
                      className="px-3 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Link</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-white/60 font-mono mb-1">
                        Column Title
                      </label>
                      <input
                        type="text"
                        value={footerForm.maisonTitle || "The Maison"}
                        onChange={(e) => setFooterForm({ ...footerForm, maisonTitle: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    {(footerForm.maisonLinks || DEFAULT_SITE_CONTENT.footer.maisonLinks).map((link, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={link.label || ""}
                          placeholder="Link Label (e.g. Our History & Craft)"
                          onChange={(e) => handleUpdateMaisonLink(idx, "label", e.target.value)}
                          className="flex-1 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                        />
                        <input
                          type="text"
                          value={link.href || ""}
                          placeholder="#about"
                          onChange={(e) => handleUpdateMaisonLink(idx, "href", e.target.value)}
                          className="w-28 sm:w-36 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
                        />
                        {(footerForm.maisonLinks?.length > 1 || idx > 0) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMaisonLink(idx)}
                            className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                            title="Remove Link"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Column 2: Creations */}
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/5">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                        Column 2
                      </span>
                      <h4 className="font-serif text-sm text-white">Creations Links</h4>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCreationsLink}
                      className="px-3 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Link</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-white/60 font-mono mb-1">
                        Column Title
                      </label>
                      <input
                        type="text"
                        value={footerForm.creationsTitle || "Creations"}
                        onChange={(e) => setFooterForm({ ...footerForm, creationsTitle: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    {(footerForm.creationsLinks || DEFAULT_SITE_CONTENT.footer.creationsLinks).map((link, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={link.label || ""}
                          placeholder="Link Label (e.g. Parfum Pure Concentré)"
                          onChange={(e) => handleUpdateCreationsLink(idx, "label", e.target.value)}
                          className="flex-1 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                        />
                        <input
                          type="text"
                          value={link.href || ""}
                          placeholder="#products"
                          onChange={(e) => handleUpdateCreationsLink(idx, "href", e.target.value)}
                          className="w-28 sm:w-36 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
                        />
                        {(footerForm.creationsLinks?.length > 1 || idx > 0) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCreationsLink(idx)}
                            className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                            title="Remove Link"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Column 3: Boutiques */}
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/5">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                        Column 3
                      </span>
                      <h4 className="font-serif text-sm text-white">Boutiques Column</h4>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                      Auto-Synced from Contact Ateliers
                    </span>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-white/60 font-mono mb-1">
                      Column Title
                    </label>
                    <input
                      type="text"
                      value={footerForm.boutiquesTitle || "Boutiques"}
                      onChange={(e) => setFooterForm({ ...footerForm, boutiquesTitle: e.target.value })}
                      className="w-full sm:w-1/2 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                    />
                  </div>

                  <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-white/60">
                    <p>
                      The boutiques listed in the footer are automatically synchronized with the Maison Atelier Locations configured in your Contact tab.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("contact")}
                      className="shrink-0 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white font-mono text-xs flex items-center gap-1.5 transition-all cursor-pointer self-start sm:self-auto"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-300" />
                      <span>Manage Ateliers</span>
                    </button>
                  </div>
                </div>

                {/* Column 4: Assurance */}
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/5">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                        Column 4
                      </span>
                      <h4 className="font-serif text-sm text-white">Assurance Points</h4>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddAssuranceItem}
                      className="px-3 py-1.5 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Point</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-white/60 font-mono mb-1">
                        Column Title
                      </label>
                      <input
                        type="text"
                        value={footerForm.assuranceTitle || "Assurance"}
                        onChange={(e) => setFooterForm({ ...footerForm, assuranceTitle: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    {(footerForm.assuranceItems || DEFAULT_SITE_CONTENT.footer.assuranceItems).map((point, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <div className="p-2 text-amber-300">
                          <Sparkles className="w-3.5 h-3.5" />
                        </div>
                        <input
                          type="text"
                          value={point}
                          placeholder="e.g. 100% Pure Essential Oils"
                          onChange={(e) => handleUpdateAssuranceItem(idx, e.target.value)}
                          className="flex-1 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                        />
                        {(footerForm.assuranceItems?.length > 1 || idx > 0) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAssuranceItem(idx)}
                            className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                            title="Remove Point"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-xs uppercase tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>Save Footer Configuration</span>
                </button>
              </div>
            </form>
          )}

          {/* ==================== 7. CLOUDINARY CONFIGURATION ==================== */}
          {activeTab === "cloudinary" && (
            <div className="space-y-6">
              <div className="p-6 sm:p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-white/10">
                  <h3 className="font-serif text-lg text-white flex items-center gap-2">
                    <Cloud className="w-5 h-5 text-amber-300" />
                    Cloudinary CDN & Asset Integration
                  </h3>
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    Active Preset Configured
                  </span>
                </div>

                <p className="text-xs text-white/60 leading-relaxed font-light">
                  Images uploaded for fragrance flacons, boutique logos, and banner media are optimized, delivered via global CDN, and stored safely in your Cloudinary account.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Cloud Name
                    </label>
                    <input
                      type="text"
                      value={cloudinaryForm.cloudName}
                      onChange={(e) => setCloudinaryForm({ ...cloudinaryForm, cloudName: e.target.value.trim() })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-mono text-xs outline-none focus:border-amber-300"
                      placeholder="za3g9rhe"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                      Unsigned Upload Preset
                    </label>
                    <input
                      type="text"
                      value={cloudinaryForm.uploadPreset}
                      onChange={(e) => setCloudinaryForm({ ...cloudinaryForm, uploadPreset: e.target.value.trim() })}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-mono text-xs outline-none focus:border-amber-300"
                      placeholder="Atrab_Aromatics"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                    Target Cloudinary Folder
                  </label>
                  <input
                    type="text"
                    value={cloudinaryForm.folder}
                    onChange={(e) => setCloudinaryForm({ ...cloudinaryForm, folder: e.target.value.trim() })}
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white font-mono text-xs outline-none focus:border-amber-300"
                    placeholder="atrab_aromatics/products"
                  />
                </div>

                {cloudinaryStatus === "success" && (
                  <div className="p-3.5 rounded-2xl bg-emerald-950/40 border border-emerald-400/40 text-emerald-200 text-xs font-mono flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span>Cloudinary connection verified! Unsigned uploads are operating perfectly.</span>
                  </div>
                )}

                {cloudinaryStatus && cloudinaryStatus !== "success" && (
                  <div className="p-3.5 rounded-2xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs font-mono flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400" />
                    <span>{cloudinaryStatus}</span>
                  </div>
                )}

                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <button
                    type="button"
                    onClick={handleTestCloudinary}
                    disabled={testingCloudinary}
                    className="w-full sm:w-auto px-6 py-3 rounded-full bg-white text-black hover:bg-amber-100 font-mono text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    {testingCloudinary ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-black" />
                        <span>Verifying with Cloudinary...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 text-black" />
                        <span>Save & Test Cloudinary Connection</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ==================== 8. ORDERS ==================== */}
          {activeTab === "orders" && (
            <div className="p-12 text-center rounded-3xl bg-[#191a1e]/80 border border-white/10">
              <ShoppingBag className="w-12 h-12 text-amber-300/40 mx-auto mb-3" />
              <h3 className="text-lg font-serif text-white mb-1">Customer Orders Console</h3>
              <p className="text-xs text-white/50 max-w-md mx-auto leading-relaxed">
                Orders created via online checkout (Razorpay) and Cash on Delivery are synchronized here. No pending customer orders at this moment.
              </p>
            </div>
          )}

          {/* ==================== 9. INQUIRIES ==================== */}
          {activeTab === "inquiries" && (
            <div className="p-12 text-center rounded-3xl bg-[#191a1e]/80 border border-white/10">
              <MessageSquare className="w-12 h-12 text-amber-300/40 mx-auto mb-3" />
              <h3 className="text-lg font-serif text-white mb-1">Bespoke Concierge Inbox</h3>
              <p className="text-xs text-white/50 max-w-md mx-auto leading-relaxed">
                Customer inquiries submitted from the Bespoke Consultation form are routed to <strong>mmufeed493@gmail.com</strong> via EmailJS.
              </p>
            </div>
          )}

          {/* ==================== 10. 2FA & SECURITY ==================== */}
          {activeTab === "security" && (
            <div className="max-w-xl mx-auto p-8 rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-white/10">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
                <div>
                  <h3 className="text-base font-serif text-white">Two-Factor Authentication Status</h3>
                  <span className="text-xs text-emerald-300 font-mono">Protected by TOTP RFC 6238</span>
                </div>
              </div>

              <p className="text-xs text-white/60 leading-relaxed font-light">
                Your administrative terminal is protected with per-admin isolated TOTP secrets in Cloud Firestore. If you switch phones or need to re-pair with Google or Microsoft Authenticator, click below.
              </p>

              <button
                type="button"
                onClick={() => setShow2FAResetModal(true)}
                className="w-full py-3.5 rounded-full border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-200 text-xs uppercase tracking-wider font-mono font-semibold transition-colors cursor-pointer"
              >
                Reconfigure 2FA Authenticator Key
              </button>
            </div>
          )}

          {/* ==================== 11. EXECUTIVE PROFILE ==================== */}
          {activeTab === "profile" && (
            <div className="max-w-xl mx-auto p-8 sm:p-10 rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-2xl text-center relative overflow-hidden">
              <div className="mb-6">
                <div className="w-20 h-20 rounded-full bg-gradient-to-b from-amber-400/20 to-black/60 border border-amber-300/40 mx-auto mb-4 flex items-center justify-center text-amber-300 shadow-xl">
                  <User className="w-9 h-9" />
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 mb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Authenticated Administrator
                </span>
                <h3 className="text-xl font-serif text-white">Executive Profile</h3>
                <p className="text-xs text-white/50 font-mono mt-1 break-all">
                  {auth.currentUser?.email || "admin@atrabaromatics.com"}
                </p>
              </div>

              <div className="space-y-3 mb-8 text-left">
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <span className="text-[11px] font-mono uppercase text-white/50">Session Security</span>
                  <span className="text-xs font-mono text-amber-200">2FA Verified</span>
                </div>
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                  <span className="text-[11px] font-mono uppercase text-white/50">Admin UID</span>
                  <span className="text-xs font-mono text-white/70 truncate max-w-[200px]">
                    {auth.currentUser?.uid || "N/A"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSignOutWithConfirmation}
                className="w-full py-4 rounded-full bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-200 font-mono text-xs uppercase tracking-[0.2em] font-semibold flex items-center justify-center gap-2.5 transition-all shadow-lg hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-red-400" />
                <span>Sign Out of Administration</span>
              </button>
            </div>
          )}

        </div>
      </main>

      {/* ==================== PRODUCT ADD / EDIT MODAL ==================== */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-3xl bg-[#1d1e22] border border-white/15 p-6 sm:p-8 shadow-2xl my-8 text-left max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-6 sticky top-0 bg-[#1d1e22] z-10">
              <h3 className="text-xl font-serif text-white">
                {editingProduct ? `Edit: ${editingProduct.name}` : "Create New Luxury Flacon"}
              </h3>
              <button
                onClick={() => setIsProductModalOpen(false)}
                className="p-1 rounded-full text-white/50 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              {/* Flacon Image with Cloudinary */}
              <ImageUploadField
                label="Flacon Bottle Image Asset"
                value={productForm.image}
                onChange={(url) => setProductForm({ ...productForm, image: url })}
                helperText="Upload transparent PNG flacon shot or high-res luxury photograph."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                    Flacon Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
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
                    value={productForm.tagline}
                    onChange={(e) => setProductForm({ ...productForm, tagline: e.target.value })}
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
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  placeholder="Artisanal description of the fragrance..."
                  className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                    Category *
                  </label>
                  <select
                    value={productForm.category || categories[0] || "Floral Amber"}
                    onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#25262b] border border-white/10 text-white outline-none focus:border-amber-300 cursor-pointer"
                  >
                    {categories.map((cat, idx) => (
                      <option key={idx} value={cat} className="bg-[#25262b] text-white">
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block uppercase tracking-wider text-white/60 mb-1 font-mono text-[10px]">
                    Fragrance Family
                  </label>
                  <input
                    type="text"
                    value={productForm.family}
                    onChange={(e) => setProductForm({ ...productForm, family: e.target.value })}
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
                    value={productForm.concentration}
                    onChange={(e) => setProductForm({ ...productForm, concentration: e.target.value })}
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
                    value={productForm.badge}
                    onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                    placeholder="Bestseller / Haute Creation"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              {/* Volume Pricing */}
              <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10">
                <span className="text-[10px] uppercase font-mono tracking-wider text-amber-200 block mb-2">
                  Volume Pricing (₹ INR)
                </span>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-white/50 block mb-1">30ml Price</label>
                    <input
                      type="number"
                      required
                      value={productForm.price30}
                      onChange={(e) => setProductForm({ ...productForm, price30: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white outline-none focus:border-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-white/50 block mb-1">50ml Price</label>
                    <input
                      type="number"
                      required
                      value={productForm.price50}
                      onChange={(e) => setProductForm({ ...productForm, price50: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white outline-none focus:border-amber-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-white/50 block mb-1">100ml Price</label>
                    <input
                      type="number"
                      required
                      value={productForm.price100}
                      onChange={(e) => setProductForm({ ...productForm, price100: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white outline-none focus:border-amber-300 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Olfactory Notes Pyramid */}
              <div className="space-y-2">
                <div>
                  <label className="block uppercase tracking-wider text-white/60 font-mono text-[10px]">
                    Top Notes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={productForm.topNotes}
                    onChange={(e) => setProductForm({ ...productForm, topNotes: e.target.value })}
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
                    value={productForm.heartNotes}
                    onChange={(e) => setProductForm({ ...productForm, heartNotes: e.target.value })}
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
                    value={productForm.baseNotes}
                    onChange={(e) => setProductForm({ ...productForm, baseNotes: e.target.value })}
                    placeholder="Sandalwood, Oud, Vanilla, Musk"
                    className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-white outline-none focus:border-amber-300"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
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
