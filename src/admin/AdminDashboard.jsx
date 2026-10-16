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
  Eye,
  ArrowLeft,
  Users,
  Crown as CrownIcon,
  ChevronDown,
  UserRound,
} from "lucide-react";
import AdminsManager from "./components/AdminsManager";
import CustomersManager from "./components/CustomersManager";
import InquiriesManager from "./components/InquiriesManager";
import { ROLES, savePanelLogo, DEFAULT_PANEL_LOGO } from "./adminAccess";
import { PRODUCTS } from "../data/products";
import { auth, db } from "../firebase/config";
import { doc, deleteDoc, collection, onSnapshot } from "firebase/firestore";
import {
  useSiteContent,
  DEFAULT_SITE_CONTENT,
  normalizeProduct,
  VOLUME_LABELS,
  MAX_VOLUMES,
  CORE_NOTE_TIERS,
  parseMl,
  mlLabel,
  UNCATEGORIZED_LABEL,
  isValidMapUrl,
  mapSearchUrl,
  normalizeSocialLinks,
  validateSocialLink,
  getSocialHref,
  SOCIAL_LINK_TYPES,
  MAX_SOCIAL_LINKS,
} from "../context/SiteContentContext";
import SocialIcon from "../components/SocialIcon";

/* ---------- Product form helpers (sizes + note tiers are editable lists) ---------- */
const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Normalised product → editable form rows */
const toFormVolumes = (norm) =>
  norm.volumeOptions.map((o) => ({ key: uid("vol"), ml: String(parseMl(o.label)), price: o.price }));
const toFormTiers = (norm) =>
  norm.noteTiers.map((t) => ({
    id: t.id,
    core: t.core,
    label: t.label,
    title: t.title,
    time: t.time || "",
    notesText: t.notes.join(", "),
    active: t.active,
  }));

const STARTER_PRICES = { "30ml": 129, "50ml": 199, "100ml": 349 };
const starterVolumes = () =>
  VOLUME_LABELS.map((l) => ({ key: uid("vol"), ml: String(parseMl(l)), price: STARTER_PRICES[l] }));
const starterTiers = () =>
  CORE_NOTE_TIERS.map((t) => ({ ...t, core: true, notesText: "", active: true }));

/** Returns an error message, or "" when the sizes are valid */
const validateVolumes = (rows) => {
  if (!rows.length) return "Add at least one flacon size.";
  const seen = new Set();
  for (const r of rows) {
    const ml = parseMl(r.ml);
    if (!Number.isFinite(ml)) return "Every size needs a volume in ml (e.g. 50).";
    if (seen.has(ml)) return `Size ${mlLabel(ml)} is listed twice — each size must be unique.`;
    seen.add(ml);
    if (!(Number(r.price) > 0)) return `Enter a price for the ${mlLabel(ml)} size.`;
  }
  return "";
};
import ImageUploadField from "./components/ImageUploadField";
import ConfirmModal from "./components/ConfirmModal";

export default function AdminDashboard({
  onLogout,
  onExitToStore,
  adminRecord = null,
  panelLogo = DEFAULT_PANEL_LOGO,
  onPanelLogoChange = () => {},
}) {
  const isSuperAdmin = adminRecord?.role === ROLES.SUPER;
  // Navigation active tab:
  // "header" | "hero" | "about" | "products" | "contact" | "footer" | "customers" | "orders" | "inquiries" | "security" | "profile"
  const [activeTab, setActiveTab] = useState("header");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  // Mobile drawer: lock page scroll while open, close on Escape
  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && setMobileSidebarOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileSidebarOpen]);
  // If this admin loses SuperAdmin while on the Admins screen, move them off it
  useEffect(() => {
    if (activeTab === "admins" && !isSuperAdmin) setActiveTab("profile");
  }, [activeTab, isSuperAdmin]);

  // Real-time unread inquiries counter for sidebar badge
  const [unreadInquiriesCount, setUnreadInquiriesCount] = useState(0);
  useEffect(() => {
    const colRef = collection(db, "inquiries");
    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        let count = 0;
        snapshot.docs.forEach((d) => {
          const data = d.data();
          if ((data.status || "unread") === "unread") count++;
        });
        setUnreadInquiriesCount(count);
      },
      (err) => {
        console.warn("Could not listen to unread inquiries count:", err);
      }
    );
    return () => unsubscribe();
  }, []);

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

  const { content, updateSection, productsList, setProductsList, syncProductsToCloud } = useSiteContent();

  // Local form states for sections so admin can edit and click "Save Changes"
  const [headerForm, setHeaderForm] = useState(content.header || DEFAULT_SITE_CONTENT.header);
  const [heroForm, setHeroForm] = useState(content.hero || DEFAULT_SITE_CONTENT.hero);
  const [aboutForm, setAboutForm] = useState(content.about || DEFAULT_SITE_CONTENT.about);
  const [contactForm, setContactForm] = useState(content.contact || DEFAULT_SITE_CONTENT.contact);
  const [footerForm, setFooterForm] = useState(content.footer || DEFAULT_SITE_CONTENT.footer);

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
  const [selectedProductDetail, setSelectedProductDetail] = useState(null);
  const [detailActiveImgIdx, setDetailActiveImgIdx] = useState(0);
  const [productForm, setProductForm] = useState({
    id: "",
    name: "",
    tagline: "Extrait de Parfum",
    description: "",
    family: "Floral Amber",
    concentration: "30% Extrait de Parfum",
    longevity: "12+ Hours",
    sillage: "Intense & Magnetic",
    volumes: starterVolumes(),
    defaultVolume: "50ml",
    noteTiers: starterTiers(),
    badge: "Haute Creation",
    image: "/images/641460.webp",
    images: ["/images/641460.webp"],
  });
  const [productFormError, setProductFormError] = useState("");

  // 2FA Reset Confirmation Modal
  const [show2FAResetModal, setShow2FAResetModal] = useState(false);
  const [isResetting2FA, setIsResetting2FA] = useState(false);

  // Categories State
  const categories = content.categories || DEFAULT_SITE_CONTENT.categories;
  const [newCategoryName, setNewCategoryName] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("all");
  const [productStatusFilter, setProductStatusFilter] = useState("all"); // all | active | inactive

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
    const affected = productsList.filter((p) => p.category === catToDelete);
    const affectedNote = affected.length
      ? ` ${affected.length} ${affected.length === 1 ? "flacon" : "flacons"} in this category will be moved to "${UNCATEGORIZED_LABEL}".`
      : " No flacons use this category.";
    requestConfirmation({
      title: "Delete Fragrance Category",
      message: `Are you sure you want to delete category "${catToDelete}"?${affectedNote}`,
      confirmText: "Delete Category",
      type: "danger",
      onConfirm: async () => {
        const updated = categories.filter((c) => c !== catToDelete);
        await updateSection("categories", updated);
        if (affected.length) {
          // Clear the category on every flacon that used it (published to the store too)
          const reassigned = productsList.map((p) => (p.category === catToDelete ? { ...p, category: "" } : p));
          setSelectedProductDetail((prev) => (prev && prev.category === catToDelete ? { ...prev, category: "" } : prev));
          const ok = await persistProducts(reassigned);
          if (!ok) return;
        }
        notifyMessage(
          affected.length
            ? `Category "${catToDelete}" removed — ${affected.length} ${affected.length === 1 ? "flacon" : "flacons"} moved to ${UNCATEGORIZED_LABEL}.`
            : `Category "${catToDelete}" removed.`
        );
      },
    });
  };

  // Active / Inactive switch for a flacon (inactive = hidden from the storefront)
  const handleToggleProductActive = (prod) => {
    const nextActive = prod.active === false;
    const updated = productsList.map((p) => (p.id === prod.id ? { ...p, active: nextActive } : p));
    setSelectedProductDetail((prev) => (prev && prev.id === prod.id ? { ...prev, active: nextActive } : prev));
    persistProducts(updated).then(
      (ok) => ok && notifyMessage(`"${prod.name}" is now ${nextActive ? "active and visible on the storefront" : "inactive and hidden from the storefront"}.`)
    );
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

  const [locationErrorIdx, setLocationErrorIdx] = useState(-1);

  const handleAddLocation = () => {
    const locations = [...(contactForm.locations || DEFAULT_SITE_CONTENT.contact.locations)];
    locations.push({
      id: `loc-${Date.now()}`,
      name: "",
      address: "",
      mapUrl: "",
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

  const handleSavePanelLogo = async (url) => {
    const previous = panelLogo;
    onPanelLogoChange(url || DEFAULT_PANEL_LOGO); // instant preview
    try {
      await savePanelLogo(url);
      notifyMessage(url && url !== DEFAULT_PANEL_LOGO ? "Admin panel logo updated." : "Admin panel logo restored to default.");
    } catch (err) {
      console.error("Panel logo save failed:", err);
      onPanelLogoChange(previous);
      notifyMessage("Could not save the panel logo. Check your connection and try again.");
    }
  };

  const notifyMessage = (message) => {
    setSaveToast(message);
    setTimeout(() => setSaveToast(""), 3500);
  };

  const notifySave = (sectionName) => {
    setSaveToast(`${sectionName} successfully updated and synced across boutique!`);
    setTimeout(() => setSaveToast(""), 3500);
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
    // Normalize and auto-format location map URLs
    const rawLocs = contactForm.locations || [];
    const normalizedLocs = rawLocs.map((l) => {
      let mapUrl = (l.mapUrl || "").trim();
      if (mapUrl && !/^https?:\/\//i.test(mapUrl)) {
        mapUrl = "https://" + mapUrl;
      }
      // If no custom mapUrl was specified, auto-generate the direct address query
      if (!mapUrl && l.address?.trim()) {
        mapUrl = mapSearchUrl(l.address.trim());
      }
      return { ...l, mapUrl };
    });

    const badIdx = normalizedLocs.findIndex((l) => l.mapUrl && !isValidMapUrl(l.mapUrl));
    if (badIdx !== -1) {
      setLocationErrorIdx(badIdx);
      setSaveToast(
        `Location #${badIdx + 1}${normalizedLocs[badIdx].name ? ` (${normalizedLocs[badIdx].name})` : ""} needs a valid Google Maps link.`
      );
      setTimeout(() => setSaveToast(""), 5000);
      document.getElementById(`loc-map-${badIdx}`)?.focus();
      return;
    }
    setLocationErrorIdx(-1);
    requestConfirmation({
      title: "Save Contact Details",
      message: "Are you sure you want to publish updated concierge emails, direct lines, and atelier locations?",
      confirmText: "Publish Live",
      type: "save",
      onConfirm: async () => {
        await updateSection("contact", { ...contactForm, locations: normalizedLocs });
        setContactForm((prev) => ({ ...prev, locations: normalizedLocs }));
        notifySave("Contact & Atelier Details");
      },
    });
  };

  const [socialSaveAttempted, setSocialSaveAttempted] = useState(false);

  const handleSaveFooter = (e) => {
    if (e) e.preventDefault();
    const socials = normalizeSocialLinks(footerForm);
    const badIdx = socials.findIndex((l) => validateSocialLink(l));
    if (badIdx !== -1) {
      setSocialSaveAttempted(true);
      setSaveToast(`Social channel #${badIdx + 1}${socials[badIdx].name ? ` (${socials[badIdx].name})` : ""}: ${validateSocialLink(socials[badIdx])}`);
      setTimeout(() => setSaveToast(""), 5000);
      document.getElementById(`social-value-${badIdx}`)?.focus();
      return;
    }
    setSocialSaveAttempted(false);
    // Keep the legacy single fields in sync for any code that still reads them
    const firstOf = (type) => socials.find((l) => l.active && l.type === type)?.value || "";
    const footerToSave = {
      ...footerForm,
      socialLinks: socials,
      whatsappNumber: firstOf("whatsapp"),
      directPhone: firstOf("phone"),
      instagramUrl: socials.find((l) => l.builtinIcon === "instagram")?.value || footerForm.instagramUrl || "",
      facebookUrl: socials.find((l) => l.builtinIcon === "facebook")?.value || footerForm.facebookUrl || "",
    };
    requestConfirmation({
      title: "Save Footer Configuration",
      message: "Are you sure you want to publish updated footer insignia, social handles, 4 editorial columns, and assurance items?",
      confirmText: "Publish Live",
      type: "save",
      onConfirm: async () => {
        await updateSection("footer", footerToSave);
        setFooterForm(footerToSave);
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
  /**
   * Save the catalogue locally (instant admin + same-browser storefront update)
   * AND publish it to Firestore so every customer device sees the change.
   * Resolves to true when the cloud publish succeeded.
   */
  const persistProducts = async (updated, removedIds = []) => {
    const normalized = updated.map(normalizeProduct);
    setProductsList(normalized);
    try {
      localStorage.setItem("atrab_custom_products", JSON.stringify(normalized));
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("atrab_products_updated", { detail: normalized }));
    } catch (e) {
      console.error(e);
    }
    try {
      await syncProductsToCloud(normalized, removedIds);
      return true;
    } catch (err) {
      console.error("Could not publish products to Firestore:", err);
      setSaveToast("Saved on this device, but publishing to the live store failed. Check your connection and save again.");
      setTimeout(() => setSaveToast(""), 6000);
      return false;
    }
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    const volumeError = validateVolumes(productForm.volumes);
    const unnamedTier = productForm.noteTiers.find((t) => !t.core && !String(t.label).trim());
    const hasPhoto = (productForm.images && productForm.images.length > 0) || Boolean(productForm.image);
    if (volumeError || unnamedTier || !hasPhoto) {
      setProductFormError(volumeError || (unnamedTier ? "Every extra note tier needs a name." : "Add at least one flacon photo."));
      return;
    }
    setProductFormError("");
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
          category: categories.includes(productForm.category) ? productForm.category : "",
          active: productForm.active !== false,
          concentration: productForm.concentration,
          longevity: productForm.longevity,
          sillage: productForm.sillage,
          badge: productForm.badge,
          image: (productForm.images && productForm.images[0]) || productForm.image || "/images/641460.webp",
          images: productForm.images && productForm.images.length > 0
            ? productForm.images
            : (productForm.image ? [productForm.image] : ["/images/641460.webp"]),
          // Sizes: editable list → [{label, price, popular}] (volumePricing is derived by normalizeProduct)
          volumeOptions: productForm.volumes.map((v) => ({
            label: mlLabel(parseMl(v.ml)),
            price: Number(v.price),
            popular: mlLabel(parseMl(v.ml)) === productForm.defaultVolume,
          })),
          defaultVolume: productForm.defaultVolume,
          // Note tiers: core (top/heart/base) can only change status; extras are fully editable
          noteTiers: productForm.noteTiers.map((t) => ({
            id: t.id,
            core: Boolean(t.core),
            label: String(t.label).trim(),
            title: String(t.title || t.label).trim(),
            time: String(t.time || "").trim(),
            notes: String(t.notesText || "").split(",").map((n) => n.trim()).filter(Boolean),
            active: Boolean(t.active),
          })),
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

        const saved = normalizeProduct(formatted);
        setIsProductModalOpen(false);
        setSelectedProductDetail((prev) => (prev && (prev.id === saved.id || editingProduct?.id === prev.id) ? saved : prev));
        persistProducts(updated).then((ok) => ok && notifySave(`Flacon "${productForm.name}"`));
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
      category: categories[0] || "",
      active: true,
      concentration: "30% Extrait de Parfum",
      longevity: "12+ Hours",
      sillage: "Intense & Magnetic",
      volumes: starterVolumes(),
      defaultVolume: "50ml",
      noteTiers: starterTiers(),
      badge: "Haute Creation",
      image: "",
      images: [],
    });
    setProductFormError("");
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod) => {
    setEditingProduct(prod);
    const norm = normalizeProduct(prod);
    // Pre-select a real category: saved one → one contained in the family → first
    // Keep the saved category if it still exists; otherwise the flacon is Uncategorized ("")
    const matchedCategory = prod.category && categories.includes(prod.category) ? prod.category : "";
    const prodImages = Array.isArray(prod.images) && prod.images.length > 0
      ? prod.images
      : (prod.image ? [prod.image] : []);
    setProductForm({
      id: prod.id,
      name: prod.name,
      tagline: prod.tagline || "Extrait de Parfum",
      description: prod.description || "",
      family: prod.family || "Floral Amber",
      category: matchedCategory,
      active: prod.active !== false,
      concentration: prod.concentration || "30% Extrait de Parfum",
      longevity: prod.longevity || "12+ Hours",
      sillage: prod.sillage || "Intense & Magnetic",
      volumes: toFormVolumes(norm),
      defaultVolume: norm.defaultVolume,
      noteTiers: toFormTiers(norm),
      badge: prod.badge || "Haute Creation",
      image: prodImages[0] || prod.image || "",
      images: prodImages,
    });
    setProductFormError("");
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
        setSelectedProductDetail((prev) => (prev && prev.id === id ? null : prev));
        persistProducts(updated, [id]).then((ok) => ok && notifySave("Product removed"));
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

  const productCategoryLabel = (p) => (p.category && categories.includes(p.category) ? p.category : UNCATEGORIZED_LABEL);
  const activeProductCount = productsList.filter((p) => p.active !== false).length;
  const filteredProducts = productsList.filter((p) => {
    const q = productSearch.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(q) ||
      p.family.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      productCategoryLabel(p).toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (productStatusFilter === "active") return p.active !== false;
    if (productStatusFilter === "inactive") return p.active === false;
    return true;
  });

  // Scroll back to the top when switching sections (mobile scrolls the window)
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeTab]);

  // Opening / closing a flacon dossier starts at the top of the page
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [selectedProductDetail?.id]);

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
      { id: "customers", label: "Customers", icon: UserRound },
      { id: "orders", label: "Customer Orders", icon: ShoppingBag },
      {
        id: "inquiries",
        label: "Concierge Inquiries",
        icon: MessageSquare,
        badge: unreadInquiriesCount > 0 ? unreadInquiriesCount : undefined,
      },
    ]},
    { group: "INTEGRATIONS & SYSTEM", items: [
      { id: "security", label: "2FA & Security", icon: ShieldCheck },
      ...(isSuperAdmin ? [{ id: "admins", label: "Admins", icon: Users }] : []),
      { id: "profile", label: "Executive Profile", icon: User },
    ]},
  ];
  const activeNavLabel =
    navMenuItems.flatMap((g) => g.items).find((it) => it.id === activeTab)?.label || "Admin Panel";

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

      {/* ---------------- MOBILE TOP BAR (replaces the desktop header below md) ---------------- */}
      <div className="md:hidden sticky top-0 z-40 flex items-center gap-3 h-14 px-4 bg-[#17181c]/95 backdrop-blur-xl border-b border-white/10">
        <div className="w-8 h-8 shrink-0 rounded-full bg-black/60 border border-amber-300/30 p-1 flex items-center justify-center">
          <img src={panelLogo} onError={(e) => (e.currentTarget.src = DEFAULT_PANEL_LOGO)} alt="Atrab" className="w-full h-full object-contain" />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <span className="block text-[9px] uppercase tracking-[0.2em] font-mono text-amber-300/80">Atrab Admin</span>
          <span className="block font-serif text-[15px] text-white truncate">{activeNavLabel}</span>
        </div>
        <button
          type="button"
          onClick={handleViewStoreWithConfirmation}
          className="w-9 h-9 shrink-0 rounded-full bg-white/5 border border-white/10 text-white/80 flex items-center justify-center cursor-pointer hover:bg-white/10"
          title="View Store"
          aria-label="View store"
        >
          <ExternalLink className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="w-9 h-9 shrink-0 rounded-full bg-white/5 border border-white/10 text-white flex items-center justify-center cursor-pointer"
          aria-label={mobileSidebarOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileSidebarOpen}
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setMobileSidebarOpen(false)}
        className={`md:hidden fixed inset-0 z-[45] bg-black/60 transition-opacity duration-300 ${mobileSidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      />

      {/* ---------------- LUXURY SIDEBAR ---------------- */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 shrink-0 w-[min(18rem,86vw)] md:w-72 lg:w-80 bg-[#17181c] md:bg-[#17181c]/95 md:backdrop-blur-2xl border-r border-white/10 flex flex-col transition-transform duration-300 md:static md:translate-x-0 ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="px-5 py-4 md:p-6 border-b border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-black/60 border border-amber-300/40 p-1.5 flex items-center justify-center shrink-0 shadow-lg">
            <img src={panelLogo} onError={(e) => (e.currentTarget.src = DEFAULT_PANEL_LOGO)} alt="Atrab Insignia" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <h1 className="font-serif text-sm tracking-widest text-white uppercase truncate font-medium">
              Atrab Aromatics
            </h1>
            <p className="text-[9px] uppercase tracking-[0.14em] md:tracking-[0.2em] font-mono text-amber-300/80 whitespace-nowrap">
              Executive Management Suite
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden ml-auto w-8 h-8 shrink-0 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/5 cursor-pointer"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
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
                      className={`w-full flex items-center justify-between px-3.5 py-3 md:py-2.5 rounded-xl text-xs font-mono tracking-wide transition-all cursor-pointer ${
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
      <main className="flex-grow min-w-0 flex flex-col overflow-x-clip md:overflow-y-auto">
        {/* Top Header */}
        <header className="hidden md:flex sticky top-0 z-30 bg-[#17181c]/90 backdrop-blur-xl border-b border-white/10 px-6 sm:px-8 py-4 items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-serif text-white tracking-wide capitalize">
              {activeTab === "products"
                ? "Fragrance Flacons & Volume Pricing"
                : activeTab === "profile"
                ? "Executive Profile & Session"
                : activeTab === "admins"
                ? "Administrators & Roles"
                : activeTab === "customers"
                ? "Customers & Accounts"
                : `${activeTab} Management`}
            </h2>
            <p className="text-[11px] text-white/40 font-mono">
              Live Content & Section Customizer
            </p>
          </div>

          <div className="flex items-center gap-3">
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
        <div className={`px-4 pt-5 pb-6 sm:p-8 lg:p-10 w-full mx-auto space-y-5 sm:space-y-8 ${activeTab === "products" ? "max-w-[1320px]" : "max-w-5xl"}`}>

          {/* ==================== 1. HEADER SECTION ==================== */}
          {activeTab === "header" && (
            <form onSubmit={handleSaveHeader} className="space-y-6">
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-300" />
                  Header Brand Identity & Logo
                </h3>

                {/* Logo Image with Cloudinary */}
                <ImageUploadField
                  label="Maison Brand Logo"
                  value={headerForm.logo}
                  onChange={(url) => setHeaderForm({ ...headerForm, logo: url })}
                  aspectRatio="1:1"
                  recommendedSize="512 × 512 px (1:1 Square)"
                  targetWidth={512}
                  targetHeight={512}
                  helperText="Upload transparent PNG or SVG logo for pristine circular navigation display."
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
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 pb-3 border-b border-white/10">
                  <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white">Navigation Menu Links</h3>
                  <span className="text-[11px] text-white/40 font-mono">
                    Drag or use arrows to change link order
                  </span>
                </div>

                <div className="space-y-2.5">
                  {headerForm.links.map((link, idx) => (
                    <div
                      key={link.id || idx}
                      className="p-3 rounded-2xl bg-white/[0.02] border border-white/10 grid grid-cols-[auto_minmax(0,1fr)_auto] sm:flex sm:items-center gap-2 sm:gap-3"
                    >
                      <div className="contents sm:flex sm:items-center sm:gap-2 sm:flex-grow sm:min-w-0">
                        <span className="w-6 h-6 self-center rounded-lg bg-black/40 text-amber-200 text-xs font-mono flex items-center justify-center shrink-0">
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
                          className="px-3 py-2 sm:py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs w-full min-w-0 sm:w-48 sm:shrink-0 outline-none focus:border-amber-300 font-medium"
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
                          className="col-span-3 order-last sm:order-none px-3 py-2 sm:py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/70 text-xs font-mono w-full min-w-0 sm:flex-grow outline-none focus:border-amber-300"
                          placeholder="Anchor e.g. #products"
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0 justify-self-end sm:ml-auto">
                        <button
                          type="button"
                          onClick={() => moveLink(idx, -1)}
                          disabled={idx === 0}
                          className="w-8 h-8 sm:w-auto sm:h-auto sm:p-1.5 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/15 text-white/70 disabled:opacity-30 cursor-pointer"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveLink(idx, 1)}
                          disabled={idx === headerForm.links.length - 1}
                          className="w-8 h-8 sm:w-auto sm:h-auto sm:p-1.5 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/15 text-white/70 disabled:opacity-30 cursor-pointer"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLink(idx)}
                          className="w-8 h-8 sm:w-auto sm:h-auto sm:p-1.5 flex items-center justify-center rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 cursor-pointer"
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
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-300" />
                    <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white">Header Concierge CTA Button</h3>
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

              <div className="sticky bottom-0 z-20 -mx-4 px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#141416] from-55% to-transparent pointer-events-none sm:static sm:mx-0 sm:p-0 sm:bg-none flex justify-end">
                <button
                  type="submit"
                  className="pointer-events-auto w-full sm:w-auto justify-center px-6 sm:px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-[11px] sm:text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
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
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white pb-3 border-b border-white/10 flex items-center gap-2">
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
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 pb-3 border-b border-white/10">
                  <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white">Three Hero Trust Pillars</h3>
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

              <div className="sticky bottom-0 z-20 -mx-4 px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#141416] from-55% to-transparent pointer-events-none sm:static sm:mx-0 sm:p-0 sm:bg-none flex justify-end">
                <button
                  type="submit"
                  className="pointer-events-auto w-full sm:w-auto justify-center px-6 sm:px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-[11px] sm:text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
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
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white pb-3 border-b border-white/10 flex items-center gap-2">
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
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white pb-3 border-b border-white/10">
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

              <div className="sticky bottom-0 z-20 -mx-4 px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#141416] from-55% to-transparent pointer-events-none sm:static sm:mx-0 sm:p-0 sm:bg-none flex justify-end">
                <button
                  type="submit"
                  className="pointer-events-auto w-full sm:w-auto justify-center px-6 sm:px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-[11px] sm:text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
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
              {selectedProductDetail ? (
                /* ==================== PRODUCT DETAILS SCREEN ==================== */
                <div className="space-y-6 animate-fadeIn">
                  {/* Top Bar with Back Navigation & Action Icons */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-xl">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedProductDetail(null)}
                        className="shrink-0 w-10 h-10 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 rounded-xl bg-white/[0.04] hover:bg-white/10 text-white/80 hover:text-white border border-white/10 transition-all cursor-pointer flex items-center justify-center gap-2 text-xs font-mono group"
                        aria-label="Back to all flacons"
                      >
                        <ArrowLeft className="w-4 h-4 text-amber-300 group-hover:-translate-x-0.5 transition-transform" />
                        <span className="hidden sm:inline">Back to All Flacons</span>
                      </button>
                      <div className="h-6 w-px bg-white/10 hidden sm:block" />
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase font-mono tracking-widest text-amber-300/80 block truncate">
                          <span className="sm:hidden">Flacon Dossier</span>
                          <span className="hidden sm:inline">Fragrance Flacon Dossier</span>
                        </span>
                        <h2 className="text-[17px] sm:text-base leading-snug font-serif text-white font-medium truncate sm:max-w-md">
                          {selectedProductDetail.name}
                        </h2>
                      </div>
                    </div>

                    {/* Status, Edit & Delete Action Buttons */}
                    <div className="grid grid-cols-[1fr_1fr_auto] sm:flex items-center gap-2 sm:gap-2.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={selectedProductDetail.active !== false}
                        aria-label="Flacon visible on storefront"
                        onClick={() => handleToggleProductActive(selectedProductDetail)}
                        className={`h-10 sm:h-auto px-3 sm:px-3.5 sm:py-2 rounded-xl border text-xs font-mono flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer transition-colors ${
                          selectedProductDetail.active !== false
                            ? "bg-emerald-500/10 border-emerald-400/25 text-emerald-200 hover:bg-emerald-500/15"
                            : "bg-white/[0.04] border-white/10 text-white/60 hover:bg-white/10"
                        }`}
                        title={selectedProductDetail.active !== false ? "Visible on storefront — click to hide" : "Hidden from storefront — click to show"}
                      >
                        <span className={`relative w-8 h-[18px] rounded-full transition-colors ${selectedProductDetail.active !== false ? "bg-emerald-400/80" : "bg-white/15"}`}>
                          <span className={`absolute top-[2px] left-[2px] w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${selectedProductDetail.active !== false ? "translate-x-[14px]" : ""}`} />
                        </span>
                        <span>{selectedProductDetail.active !== false ? "Active" : "Inactive"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEditProduct(selectedProductDetail)}
                        className="h-10 sm:h-auto px-3 sm:px-4 sm:py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-mono font-medium border border-white/15 flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all shadow-sm hover:scale-[1.01] active:scale-[0.99]"
                        title="Edit this flacon"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span className="sm:hidden">Edit</span>
                        <span className="hidden sm:inline">Edit Flacon</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(selectedProductDetail.id)}
                        className="w-10 h-10 sm:w-auto sm:h-auto sm:px-4 sm:py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-200 border border-red-500/30 text-xs font-mono font-medium flex items-center justify-center gap-2 cursor-pointer transition-all shadow-sm hover:scale-[1.01] active:scale-[0.99]"
                        title="Delete this flacon"
                        aria-label="Delete this flacon"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        <span className="hidden sm:inline">Delete Flacon</span>
                      </button>
                    </div>
                  </div>

                  {/* Dossier Content Grid */}
                  {(() => {
                    const d = selectedProductDetail;
                    const gallery =
                      Array.isArray(d.images) && d.images.length > 0 ? d.images : [d.image || "/images/641460.webp"];
                    const activeImg = gallery[detailActiveImgIdx] || gallery[0];
                    // Category and family are often the same string — show each distinct value once
                    const chips = [...new Set([productCategoryLabel(d), d.family].filter(Boolean))];
                    const nd = normalizeProduct(d);
                    const pricing = nd.volumeOptions.map((o) => ({
                      label: o.label,
                      price: o.price,
                      highlight: o.label === nd.defaultVolume,
                    }));
                    const specs = [
                      { label: "Concentration", value: d.concentration || "30% Pure Extrait" },
                      { label: "Longevity", value: d.longevity || "—" },
                      { label: "Sillage", value: d.sillage || "—" },
                    ];
                    const pyramid = nd.noteTiers;

                    return (
                      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 xl:gap-8 items-start">
                        {/* ───── Left: gallery + pricing (sticks while the right column scrolls) ───── */}
                        <div className="lg:sticky lg:top-24 rounded-2xl sm:rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-xl p-3 sm:p-5 xl:p-6">
                          <div className="relative w-full aspect-[4/5] lg:max-h-[calc(100vh-330px)] lg:min-h-[300px] rounded-xl sm:rounded-2xl overflow-hidden bg-black/50 ring-1 ring-white/10">
                            <img
                              src={activeImg}
                              alt={d.name}
                              className="absolute inset-0 w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = "/images/641460.webp";
                              }}
                            />
                            {d.badge && (
                              <span className="absolute top-3 left-3 px-3 py-1.5 rounded-full text-[10px] leading-none font-mono uppercase tracking-wider bg-black/65 text-amber-200 border border-amber-300/30 backdrop-blur-md">
                                {d.badge}
                              </span>
                            )}
                            {gallery.length > 1 && (
                              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-mono bg-black/60 text-white/80 tabular-nums">
                                {Math.min(detailActiveImgIdx, gallery.length - 1) + 1} / {gallery.length}
                              </span>
                            )}
                          </div>

                          {gallery.length > 1 && (
                            <div className="mt-3 sm:mt-4 flex items-center gap-2 sm:gap-2.5 overflow-x-auto p-1 -m-1 [scrollbar-width:none]">
                              {gallery.map((imgUrl, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setDetailActiveImgIdx(idx)}
                                  className={`w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-xl overflow-hidden bg-black/50 transition-all cursor-pointer ring-offset-2 ring-offset-[#191a1e] ${
                                    detailActiveImgIdx === idx
                                      ? "ring-2 ring-amber-300"
                                      : "ring-1 ring-white/10 opacity-60 hover:opacity-100"
                                  }`}
                                  title={`View image ${idx + 1}`}
                                >
                                  <img src={imgUrl} alt={`View ${idx + 1}`} className="w-full h-full object-cover" />
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Volume Tier Pricing */}
                          <div className="mt-4 sm:mt-5 pt-4 sm:pt-5 px-1 sm:px-0 border-t border-white/[0.07]">
                            <h4 className="text-[10px] uppercase tracking-[0.18em] text-white/45 font-mono mb-3">
                              Volume Tier Pricing (INR)
                            </h4>
                            <div className={`grid gap-2 sm:gap-2.5 pt-2 ${pricing.length <= 3 ? "grid-cols-3" : "grid-cols-3 xl:grid-cols-4"}`}>
                              {pricing.map((t) => (
                                <div
                                  key={t.label}
                                  className={`relative py-3 rounded-xl text-center border ${
                                    t.highlight ? "bg-amber-400/10 border-amber-300/30" : "bg-white/[0.03] border-white/[0.07]"
                                  }`}
                                >
                                  {t.highlight && (
                                    <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-px rounded-full bg-amber-300 text-black text-[8px] leading-[12px] font-mono font-bold uppercase tracking-wider whitespace-nowrap">
                                      Default
                                    </span>
                                  )}
                                  <span className={`block text-[10px] font-mono uppercase ${t.highlight ? "text-amber-300/75" : "text-white/45"}`}>
                                    {t.label}
                                  </span>
                                  <span className={`block mt-1 text-[15px] font-semibold tabular-nums ${t.highlight ? "text-amber-200" : "text-white"}`}>
                                    ₹{t.price}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* ───── Right: identity, specs, description, pyramid ───── */}
                        <div className="space-y-5 sm:space-y-6 min-w-0">
                          <div className="rounded-2xl sm:rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-xl p-4 sm:p-6 xl:p-8">
                            {(chips.length > 0 || d.badge) && (
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                {chips.map((c, i) => (
                                  <span
                                    key={c}
                                    className={`px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-mono border max-w-full truncate ${
                                      i === 0 ? "bg-amber-400/10 text-amber-200 border-amber-300/25" : "bg-white/[0.04] text-white/70 border-white/10"
                                    }`}
                                  >
                                    {c}
                                  </span>
                                ))}
                                {d.badge && (
                                  <span className="px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-mono uppercase tracking-wider bg-white/[0.04] text-amber-300 border border-white/10">
                                    {d.badge}
                                  </span>
                                )}
                              </div>
                            )}

                            <h1 className="mt-3.5 sm:mt-4 text-2xl sm:text-3xl xl:text-[34px] leading-tight font-serif text-white font-medium">
                              {d.name}
                            </h1>
                            <p className="mt-1.5 text-xs text-amber-200/80 font-mono tracking-wide">
                              {d.tagline || "Extrait de Parfum"}
                            </p>

                            {/* Key specs */}
                            <div className="mt-5 sm:mt-6 grid grid-cols-1 sm:grid-cols-3 sm:gap-3 rounded-xl sm:rounded-none bg-white/[0.025] sm:bg-transparent border sm:border-0 border-white/[0.07] divide-y sm:divide-y-0 divide-white/[0.06]">
                              {specs.map((sp) => (
                                <div key={sp.label} className="flex sm:block items-center justify-between gap-4 px-3.5 sm:px-4 py-3 sm:rounded-2xl sm:bg-white/[0.025] sm:border sm:border-white/[0.07] min-w-0">
                                  <span className="shrink-0 block text-[10px] uppercase tracking-[0.14em] font-mono text-white/40">{sp.label}</span>
                                  <span className="block sm:mt-1 min-w-0 text-[13px] text-white/90 font-medium leading-snug text-right sm:text-left">{sp.value}</span>
                                </div>
                              ))}
                            </div>

                            {/* Description */}
                            <div className="mt-6 pt-6 border-t border-white/[0.07]">
                              <span className="block text-[10px] uppercase tracking-[0.18em] font-mono text-white/40 mb-2">
                                Artisanal Description
                              </span>
                              <p className="text-sm text-white/80 leading-relaxed font-light whitespace-pre-line">
                                {d.description || "No description provided for this flacon."}
                              </p>
                            </div>
                          </div>

                          {/* Olfactory Pyramid */}
                          <div className="rounded-2xl sm:rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-xl p-4 sm:p-6 xl:p-8">
                            <div className="flex items-center gap-2 mb-2">
                              <Layers className="w-4 h-4 text-amber-300" />
                              <h4 className="text-xs uppercase tracking-wider text-amber-200 font-mono font-medium">
                                Olfactory Pyramid Architecture
                              </h4>
                            </div>

                            <div className="divide-y divide-white/[0.07]">
                              {pyramid.map((row) => (
                                <div
                                  key={row.id}
                                  className={`grid grid-cols-1 sm:grid-cols-[150px_minmax(0,1fr)] gap-2.5 sm:gap-5 py-4 ${row.active ? "" : "opacity-45"}`}
                                >
                                  <div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="inline-block px-2 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-300/20 text-[9px] font-mono font-semibold uppercase tracking-wider">
                                        {row.label}
                                      </span>
                                      {!row.active && (
                                        <span className="inline-block px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/10 text-white/50 text-[9px] font-mono uppercase">
                                          Inactive
                                        </span>
                                      )}
                                    </div>
                                    <span className="block mt-2 text-[11px] uppercase tracking-wider font-mono text-white/80">{row.title}</span>
                                    {row.time && <span className="block mt-0.5 text-[10px] font-mono text-white/35">{row.time}</span>}
                                  </div>
                                  <div className="flex flex-wrap content-start gap-2">
                                    {row.notes.length > 0 ? (
                                      row.notes.map((n, i) => (
                                        <span key={i} className="px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-white/90 text-xs font-mono">
                                          {n}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-xs text-white/40 font-mono pt-1">Not specified</span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              ) : (
                /* ==================== PRODUCTS LIST & TABLE ==================== */
                <div className="space-y-6">
                  {/* Category Management Bar */}
                  <div className="p-4 sm:p-7 rounded-2xl sm:rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-xl space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 shrink-0 rounded-lg bg-amber-400/10 border border-amber-300/20 flex items-center justify-center">
                            <Layers className="w-4 h-4 text-amber-300" />
                          </div>
                          <h3 className="text-[15px] sm:text-base font-serif text-white font-medium truncate">
                            <span className="sm:hidden">Collection Categories</span>
                            <span className="hidden sm:inline">Fragrance Collection Categories</span>
                          </h3>
                          <span className="ml-auto sm:ml-0 shrink-0 px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/[0.05] border border-white/10 text-white/60 whitespace-nowrap">
                            {categories.length} {categories.length === 1 ? "category" : "categories"}
                          </span>
                        </div>
                        <p className="text-[11px] sm:text-xs text-white/40 font-mono mt-1.5 sm:mt-1 leading-relaxed">
                          <span className="sm:hidden">Group flacons for the storefront filters.</span>
                          <span className="hidden sm:inline">Manage boutique categories to classify flacons across the storefront and atelier filters</span>
                        </p>
                      </div>

                      {/* Add New Category Input */}
                      <div className="flex items-center gap-2 sm:gap-2.5">
                        <input
                          type="text"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddCategory();
                            }
                          }}
                          placeholder="New category (e.g. Pure Oud)"
                          className="flex-1 min-w-0 sm:flex-none sm:w-64 h-[42px] px-4 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                        />
                        <button
                          type="button"
                          onClick={handleAddCategory}
                          className="h-[42px] px-4 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 border border-amber-300/30 text-xs font-mono font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-all shadow-sm shrink-0"
                          aria-label="Add category"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className="sm:hidden">Add</span>
                          <span className="hidden sm:inline">Add Category</span>
                        </button>
                      </div>
                    </div>

                    {/* Category Badges / Pills */}
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-3.5 sm:pt-3 border-t border-white/5">
                      <span className="hidden sm:inline text-[10px] uppercase tracking-wider font-mono text-white/40 mr-1">
                        Active Categories:
                      </span>
                      {categories.map((cat, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 sm:gap-2 pl-3 pr-1 sm:pr-3 py-0.5 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-mono bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 text-white/90 transition-colors group max-w-full"
                        >
                          <span className="truncate">{cat}</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            aria-label={`Delete ${cat} category`}
                            className="shrink-0 w-7 h-7 sm:w-auto sm:h-auto flex items-center justify-center text-white/35 group-hover:text-red-400 hover:text-red-400 transition-colors cursor-pointer sm:p-0.5 rounded-full"
                            title={`Delete "${cat}" category`}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Search & Action Bar */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-4">
                    <div className="relative flex-grow sm:max-w-md">
                      <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search flacons by name, category..."
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        className="w-full h-11 sm:h-auto pl-10 pr-9 sm:py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                      />
                      {productSearch && (
                        <button
                          type="button"
                          onClick={() => setProductSearch("")}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                          title="Clear search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2.5">
                      {/* Status filter */}
                      <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex p-1 rounded-xl bg-white/[0.03] border border-white/10" role="tablist" aria-label="Filter by status">
                        {[
                          { id: "all", label: `All ${productsList.length}` },
                          { id: "active", label: `Active ${activeProductCount}` },
                          { id: "inactive", label: `Inactive ${productsList.length - activeProductCount}` },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            role="tab"
                            aria-selected={productStatusFilter === f.id}
                            onClick={() => setProductStatusFilter(f.id)}
                            className={`px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-[11px] font-mono whitespace-nowrap transition-colors cursor-pointer ${
                              productStatusFilter === f.id ? "bg-white/10 text-white" : "text-white/45 hover:text-white"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                      <span className="hidden sm:inline text-xs font-mono text-white/40 whitespace-nowrap">
                        Showing <span className="text-white/80 font-medium">{filteredProducts.length}</span> of {productsList.length}
                      </span>
                      <button
                        type="button"
                        onClick={handleOpenAddProduct}
                        className="w-full sm:w-auto px-6 py-3 sm:py-2.5 rounded-xl bg-white text-black hover:bg-amber-100 font-mono text-xs uppercase tracking-wider font-semibold flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer whitespace-nowrap hover:scale-[1.01] active:scale-[0.99]"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add New Flacon</span>
                      </button>
                    </div>
                  </div>

                  {/* Products Table - Clean, full view without horizontal scroll */}
                  <div className="xl:rounded-3xl xl:bg-[#191a1e]/90 xl:border xl:border-white/10 xl:overflow-hidden xl:shadow-2xl">
                    {/* Card list (phones, tablets, small laptops) */}
                    <ul className="xl:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredProducts.map((p) => {
                        const isActive = p.active !== false;
                        const catLabel = productCategoryLabel(p);
                        return (
                          <li
                            key={p.id}
                            onClick={() => {
                              setSelectedProductDetail(p);
                              setDetailActiveImgIdx(0);
                            }}
                            className={`p-3.5 rounded-2xl border cursor-pointer transition-colors ${
                              isActive ? "bg-[#191a1e] border-white/10 active:bg-[#1e1f24]" : "bg-[#161619] border-white/[0.06]"
                            }`}
                          >
                            <div className={`flex gap-3.5 ${isActive ? "" : "opacity-55"}`}>
                              <div className="w-[72px] h-[88px] shrink-0 rounded-xl bg-black/60 border border-white/10 overflow-hidden flex items-center justify-center">
                                <img
                                  src={p.image || "/images/641460.webp"}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.target.src = "/images/641460.webp";
                                  }}
                                />
                              </div>
                              <div className="min-w-0 flex-1 flex flex-col">
                                <h4 className="font-serif text-[15px] leading-snug text-white truncate">{p.name}</h4>
                                <span className="block text-[10px] text-amber-200/80 font-mono truncate mt-0.5">{p.tagline || "Extrait de Parfum"}</span>
                                <span
                                  className={`self-start max-w-full truncate mt-1.5 px-2 py-px rounded-full text-[10px] font-mono border ${
                                    catLabel === UNCATEGORIZED_LABEL
                                      ? "text-white/40 border-dashed border-white/15 italic"
                                      : "bg-white/[0.04] text-white/75 border-white/10"
                                  }`}
                                >
                                  {catLabel}
                                </span>
                                <div className="mt-auto pt-2 flex flex-wrap gap-1 font-mono text-[11px] tabular-nums">
                                  {p.volumeOptions.map(({ label, price }) => {
                                    const isDefault = label === p.defaultVolume;
                                    return (
                                      <span
                                        key={label}
                                        className={`px-1.5 py-px rounded-md border whitespace-nowrap ${
                                          isDefault ? "bg-amber-400/10 border-amber-300/30 text-amber-200" : "bg-white/[0.03] border-white/10 text-white/80"
                                        }`}
                                        title={isDefault ? `${label} — default size` : label}
                                      >
                                        <span className={`text-[9px] mr-1 ${isDefault ? "text-amber-300/60" : "text-white/40"}`}>{label}</span>₹{price}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>

                            <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={isActive}
                                aria-label={`${p.name} ${isActive ? "active" : "inactive"}`}
                                onClick={() => handleToggleProductActive(p)}
                                className="flex items-center gap-2 py-1 cursor-pointer"
                              >
                                <span className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${isActive ? "bg-emerald-400/80" : "bg-white/15"}`}>
                                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${isActive ? "translate-x-4" : ""}`} />
                                </span>
                                <span className={`text-[10px] font-mono uppercase tracking-wider ${isActive ? "text-emerald-300" : "text-white/40"}`}>
                                  {isActive ? "Active" : "Inactive"}
                                </span>
                              </button>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditProduct(p)}
                                  className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/15 text-white/85 text-[11px] font-mono whitespace-nowrap cursor-pointer"
                                  title="Edit flacon"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-amber-300" /> Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(p.id)}
                                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-red-500/25 bg-red-500/10 hover:bg-red-500/20 text-red-300 cursor-pointer"
                                  title="Delete flacon"
                                  aria-label={`Delete ${p.name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    <table className="hidden xl:table w-full text-left text-xs table-fixed">
                      <colgroup>
                        <col />
                        <col className="w-[20%]" />
                        <col className="w-[232px]" />
                        <col className="w-[132px]" />
                        <col className="w-[152px]" />
                      </colgroup>
                      <thead>
                        <tr className="border-b border-white/10 bg-white/[0.02] text-white/50 font-mono uppercase tracking-widest text-[10px]">
                          <th className="py-4 pl-6 pr-4 font-medium">Flacon</th>
                          <th className="py-4 px-4 font-medium">Category</th>
                          <th className="py-4 px-4 font-medium">Volume Pricing</th>
                          <th className="py-4 px-4 font-medium">Status</th>
                          <th className="py-4 pl-4 pr-6 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-sans">
                        {filteredProducts.map((p) => (
                          <tr
                            key={p.id}
                            onClick={() => {
                              setSelectedProductDetail(p);
                              setDetailActiveImgIdx(0);
                            }}
                            className={`hover:bg-white/[0.035] transition-colors group cursor-pointer ${p.active === false ? "bg-black/20" : ""}`}
                          >
                            {/* Flacon Name & Thumbnail */}
                            <td className="py-4 pl-6 pr-4">
                              <div className={`flex items-center gap-3.5 ${p.active === false ? "opacity-50" : ""}`}>
                                <div className="w-12 h-14 rounded-xl bg-black/60 border border-white/10 overflow-hidden flex items-center justify-center shrink-0 p-1 shadow-inner group-hover:border-amber-300/40 transition-colors">
                                  <img
                                    src={p.image || "/images/641460.webp"}
                                    alt={p.name}
                                    className="w-full h-full object-contain"
                                    onError={(e) => {
                                      e.target.src = "/images/641460.webp";
                                    }}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <h4 className="font-serif text-sm text-white font-medium truncate group-hover:text-amber-200 transition-colors">
                                    {p.name}
                                  </h4>
                                  <span className="text-[10px] text-amber-200/80 font-mono block mt-0.5 truncate">
                                    {p.tagline || "Extrait de Parfum"}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* Category */}
                            <td className="py-4 px-4">
                              <span
                                className={`inline-block px-3 py-1 rounded-full text-[10px] font-mono border truncate max-w-full align-middle ${
                                  productCategoryLabel(p) === UNCATEGORIZED_LABEL
                                    ? "bg-transparent text-white/40 border-dashed border-white/15 italic"
                                    : "bg-white/[0.04] text-white/80 border-white/10"
                                }`}
                                title={productCategoryLabel(p)}
                              >
                                {productCategoryLabel(p)}
                              </span>
                            </td>

                            {/* Volume Pricing Pills */}
                            <td className="py-4 px-4">
                              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                                {p.volumeOptions.map(({ label, price }) => {
                                  const isDefault = label === p.defaultVolume;
                                  return (
                                    <span
                                      key={label}
                                      className={`px-2 py-0.5 rounded-md border ${
                                        isDefault ? "bg-amber-400/10 border-amber-300/30 text-amber-200" : "bg-white/[0.03] border-white/10 text-white/80"
                                      }`}
                                      title={`${label} price${isDefault ? " (default size)" : ""}`}
                                    >
                                      <span className={`text-[9px] mr-1 ${isDefault ? "text-amber-300/60" : "text-white/40"}`}>{label}</span>₹{price}
                                    </span>
                                  );
                                })}
                              </div>
                            </td>

                            {/* Status (Active / Inactive switch) */}
                            <td className="py-4 px-4" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={p.active !== false}
                                aria-label={`${p.name} ${p.active !== false ? "active" : "inactive"}`}
                                onClick={() => handleToggleProductActive(p)}
                                className="flex items-center gap-2 cursor-pointer"
                                title={p.active !== false ? "Visible on storefront — click to hide" : "Hidden from storefront — click to show"}
                              >
                                <span className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${p.active !== false ? "bg-emerald-400/80" : "bg-white/15"}`}>
                                  <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${p.active !== false ? "translate-x-4" : ""}`} />
                                </span>
                                <span className={`text-[10px] font-mono uppercase tracking-wider ${p.active !== false ? "text-emerald-300" : "text-white/40"}`}>
                                  {p.active !== false ? "Active" : "Inactive"}
                                </span>
                              </button>
                            </td>

                            {/* Actions */}
                            <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                              <div
                                className="inline-flex items-center justify-end gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedProductDetail(p);
                                    setDetailActiveImgIdx(0);
                                  }}
                                  className="w-[34px] h-[34px] inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition-all cursor-pointer shadow-sm"
                                  title="View flacon dossier"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditProduct(p)}
                                  className="w-[34px] h-[34px] inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:bg-white/15 text-white/80 hover:text-white transition-all cursor-pointer shadow-sm"
                                  title="Edit flacon"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProduct(p.id)}
                                  className="w-[34px] h-[34px] inline-flex items-center justify-center rounded-xl border border-white/10 !border-red-500/25 bg-red-500/10 hover:bg-red-500/20 text-red-300 transition-all cursor-pointer shadow-sm"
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

                    {/* Empty State */}
                    {filteredProducts.length === 0 && (
                      <div className="py-14 sm:py-16 px-6 text-center space-y-3 rounded-2xl xl:rounded-none border border-white/10 xl:border-0 bg-[#191a1e]/90 xl:bg-transparent">
                        <Package className="w-10 h-10 text-white/20 mx-auto" />
                        <p className="text-white/60 font-serif text-sm">No fragrance flacons found</p>
                        <p className="text-white/30 font-mono text-[11px]">
                          {productSearch ? "Try adjusting your search criteria" : "Start by adding your first luxury flacon"}
                        </p>
                        {productSearch ? (
                          <button
                            type="button"
                            onClick={() => setProductSearch("")}
                            className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-mono cursor-pointer transition-colors"
                          >
                            Clear Search
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleOpenAddProduct}
                            className="px-5 py-2 rounded-full bg-white text-black text-xs font-mono font-medium hover:bg-amber-100 cursor-pointer transition-colors"
                          >
                            Add New Flacon
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== 5. CONTACT & ATELIER ==================== */}
          {activeTab === "contact" && (
            <form onSubmit={handleSaveContact} className="space-y-6">
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white pb-3 border-b border-white/10 flex items-center gap-2">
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
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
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
                      className="shrink-0 whitespace-nowrap px-3 py-2 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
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
                          className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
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
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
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
                      className="shrink-0 whitespace-nowrap px-3 py-2 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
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
                          className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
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
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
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
                      className="shrink-0 whitespace-nowrap px-3 py-2 rounded-lg bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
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

                        {/* Map link (optional if address is provided, auto-generates exact address pin) */}
                        {(() => {
                          const raw = (loc.mapUrl || "").trim();
                          const url = raw && !/^https?:\/\//i.test(raw) ? `https://${raw}` : raw;
                          const valid = isValidMapUrl(url);
                          const addressOnly = (loc.address || "").trim();
                          const showError = (url && !valid) || (!url && !addressOnly && locationErrorIdx === idx);
                          return (
                            <div>
                              <div className="flex items-center justify-between gap-3 mb-1">
                                <label htmlFor={`loc-map-${idx}`} className="block text-[10px] uppercase tracking-wider text-white/60 font-mono">
                                  Google Maps Link
                                </label>
                                {addressOnly && (
                                  <a
                                    href={mapSearchUrl(addressOnly)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[10px] font-mono text-amber-300/80 hover:text-amber-200 underline underline-offset-2 flex items-center gap-1"
                                  >
                                    Find address on Google Maps ↗
                                  </a>
                                )}
                              </div>
                              <div className="flex flex-col sm:flex-row sm:items-stretch gap-2">
                                <div className="relative flex-1 min-w-0">
                                  <MapPin className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${valid ? "text-emerald-400" : "text-white/35"}`} />
                                  <input
                                    id={`loc-map-${idx}`}
                                    type="url"
                                    inputMode="url"
                                    value={loc.mapUrl || ""}
                                    placeholder="https://maps.app.goo.gl/… or leave empty for auto address pin"
                                    onChange={(e) => {
                                      handleUpdateLocation(idx, "mapUrl", e.target.value);
                                      if (locationErrorIdx === idx) setLocationErrorIdx(-1);
                                    }}
                                    aria-invalid={showError}
                                    className={`w-full pl-8 pr-3 py-2.5 sm:py-2 rounded-lg bg-white/[0.04] border text-white text-xs outline-none font-mono ${
                                      showError ? "border-red-500/60 focus:border-red-400" : valid ? "border-emerald-500/30 focus:border-amber-300" : "border-white/10 focus:border-amber-300"
                                    }`}
                                  />
                                </div>
                                <a
                                  href={valid ? url : addressOnly ? mapSearchUrl(addressOnly) : undefined}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-disabled={!valid && !addressOnly}
                                  onClick={(e) => !valid && !addressOnly && e.preventDefault()}
                                  className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-0 rounded-lg border text-[11px] font-mono transition-colors ${
                                    valid || addressOnly
                                      ? "border-white/15 bg-white/5 hover:bg-white/10 text-white cursor-pointer"
                                      : "border-white/5 text-white/25 cursor-not-allowed"
                                  }`}
                                  title={valid ? "Open the map link" : addressOnly ? "Open address on Google Maps" : "Enter an address or map link"}
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>Test link</span>
                                </a>
                              </div>
                              <p className={`mt-1.5 text-[10px] font-mono ${showError ? "text-red-300" : "text-white/35"}`}>
                                {showError
                                  ? url
                                    ? "This isn't a map link. In Google Maps open the place → Share → Copy link, then paste it here."
                                    : "Required — customers tap this location to open it in Maps."
                                  : valid
                                  ? "✓ Customers will open this exact pin."
                                  : "In Google Maps: open the place → Share → Copy link, then paste it here."}
                              </p>
                            </div>
                          );
                        })()}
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

              <div className="sticky bottom-0 z-20 -mx-4 px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#141416] from-55% to-transparent pointer-events-none sm:static sm:mx-0 sm:p-0 sm:bg-none flex justify-end">
                <button
                  type="submit"
                  className="pointer-events-auto w-full sm:w-auto justify-center px-6 sm:px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-[11px] sm:text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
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
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                  Footer Brand Insignia & Royal Inscription
                </h3>

                <ImageUploadField
                  label="Footer Insignia Logo"
                  value={footerForm.logo}
                  onChange={(url) => setFooterForm({ ...footerForm, logo: url })}
                  aspectRatio="1:1"
                  recommendedSize="512 × 512 px (1:1 Square)"
                  targetWidth={512}
                  targetHeight={512}
                  helperText="Upload transparent PNG or SVG insignia logo for footer branding."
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

              {/* Card 2: Social Channels — editable list with uploadable logos */}
              {(() => {
                const socials = normalizeSocialLinks(footerForm);
                const setSocials = (next) => setFooterForm({ ...footerForm, socialLinks: next });
                const update = (id, patch) => setSocials(socials.map((l) => (l.id === id ? { ...l, ...patch } : l)));
                const move = (idx, dir) => {
                  const to = idx + dir;
                  if (to < 0 || to >= socials.length) return;
                  const next = [...socials];
                  [next[idx], next[to]] = [next[to], next[idx]];
                  setSocials(next);
                };
                const remove = (link) =>
                  requestConfirmation({
                    title: "Remove Social Channel",
                    message: `Remove "${link.name || "this channel"}" from the footer? Remember to publish the footer to apply it.`,
                    confirmText: "Remove Channel",
                    type: "danger",
                    onConfirm: () => setSocials(socials.filter((l) => l.id !== link.id)),
                  });
                const add = () =>
                  setSocials([
                    ...socials,
                    { id: `social-${Date.now().toString(36)}`, name: "", type: "url", value: "", icon: "", builtinIcon: "", active: true },
                  ]);
                const visible = socials.filter((l) => l.active && l.value);

                return (
                  <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-4 sm:space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                      <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white flex items-center gap-2">
                        <Phone className="w-5 h-5 text-amber-300 shrink-0" />
                        Social Channels & Direct Helpline
                      </h3>
                      <button
                        type="button"
                        onClick={add}
                        disabled={socials.length >= MAX_SOCIAL_LINKS}
                        className="w-full sm:w-auto h-10 sm:h-auto px-4 sm:py-2 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 text-amber-200 border border-amber-300/30 text-xs font-mono flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{socials.length >= MAX_SOCIAL_LINKS ? `Max ${MAX_SOCIAL_LINKS} channels` : "Add Channel"}</span>
                      </button>
                    </div>

                    {/* Live footer preview */}
                    <div className="p-3.5 sm:p-4 rounded-2xl bg-[#0d0d0f] border border-white/5">
                      <span className="block text-[10px] uppercase tracking-wider font-mono text-white/40 mb-3">
                        Footer preview · {visible.length} visible
                      </span>
                      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                        {visible.length === 0 && <span className="text-xs font-mono text-white/30">No active channels — the footer shows only the back-to-top button.</span>}
                        {visible.map((l) => (
                          <span
                            key={l.id}
                            title={l.name}
                            className={`w-11 h-11 rounded-full border border-atrab-gold/30 flex items-center justify-center text-atrab-gold overflow-hidden ${l.icon ? "p-2" : ""}`}
                          >
                            <SocialIcon link={l} className={l.icon ? "w-full h-full" : "w-5 h-5"} />
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 sm:space-y-4">
                      {socials.map((l, idx) => {
                        const typeDef = SOCIAL_LINK_TYPES.find((t) => t.id === l.type) || SOCIAL_LINK_TYPES[0];
                        const err = validateSocialLink(l);
                        const showErr = err && (socialSaveAttempted || l.value);
                        return (
                          <div
                            key={l.id}
                            className={`rounded-2xl border transition-colors overflow-hidden ${
                              l.active ? "bg-white/[0.02] border-white/10" : "bg-black/20 border-white/[0.05]"
                            }`}
                          >
                            {/* Row header */}
                            <div className="flex items-center justify-between gap-3 px-3.5 sm:px-5 py-3 sm:py-4 border-b border-white/[0.06]">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <span className={`w-10 h-10 shrink-0 rounded-full border border-atrab-gold/30 flex items-center justify-center text-atrab-gold overflow-hidden ${l.icon ? "p-1.5" : ""} ${l.active ? "" : "opacity-40"}`}>
                                  <SocialIcon link={l} className={l.icon ? "w-full h-full" : "w-4 h-4"} />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <span className="block text-[10px] uppercase tracking-widest text-amber-300 font-mono whitespace-nowrap">Channel {idx + 1}</span>
                                  <span className="block text-[15px] leading-snug text-white font-serif truncate">{l.name || "Untitled channel"}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={l.active}
                                  aria-label={`${l.name || "Channel"} ${l.active ? "active" : "inactive"}`}
                                  onClick={() => update(l.id, { active: !l.active })}
                                  className="flex items-center gap-2 px-1.5 sm:px-2 py-1 rounded-lg hover:bg-white/5 cursor-pointer"
                                >
                                  <span className={`text-[10px] font-mono uppercase tracking-wider ${l.active ? "text-emerald-300" : "text-white/35"}`}>
                                    {l.active ? "Active" : "Hidden"}
                                  </span>
                                  <span className={`relative w-9 h-5 rounded-full transition-colors ${l.active ? "bg-emerald-400/80" : "bg-white/15"}`}>
                                    <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${l.active ? "translate-x-4" : ""}`} />
                                  </span>
                                </button>
                                <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} title="Move left in footer" className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center text-white/50 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer">
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={() => move(idx, 1)} disabled={idx === socials.length - 1} title="Move right in footer" className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center text-white/50 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer">
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={() => remove(l)} title="Remove channel" className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center text-red-300/70 hover:text-red-300 hover:bg-red-500/10 cursor-pointer">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-3.5 sm:p-5">
                              {/* Logo upload (same crop editor as other logos) */}
                              <ImageUploadField
                                compact
                                label="Channel Logo"
                                value={l.icon}
                                onChange={(url) => update(l.id, { icon: url })}
                                onClear={l.icon ? () => update(l.id, { icon: "" }) : null}
                                clearLabel={l.builtinIcon ? "Use default icon" : "Remove logo"}
                                aspectRatio="1:1"
                                recommendedSize="256 × 256 px (1:1)"
                                targetWidth={256}
                                targetHeight={256}
                                helperText="Transparent PNG or SVG works best — shown inside a round gold-bordered button."
                              />

                              {/* Details */}
                              <div className="space-y-3">
                                <div>
                                  <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">Channel Name</label>
                                  <input
                                    type="text"
                                    value={l.name}
                                    maxLength={40}
                                    placeholder="e.g. YouTube"
                                    onChange={(e) => update(l.id, { name: e.target.value })}
                                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">Opens As</label>
                                  <div className="relative">
                                    <select
                                      value={l.type}
                                      onChange={(e) => update(l.id, { type: e.target.value })}
                                      className="w-full px-4 py-2.5 rounded-xl bg-[#222328] border border-white/10 text-white text-xs outline-none focus:border-amber-300 cursor-pointer appearance-none"
                                    >
                                      {SOCIAL_LINK_TYPES.map((t) => (
                                        <option key={t.id} value={t.id} className="bg-[#222328]">
                                          {t.label}
                                        </option>
                                      ))}
                                    </select>
                                    <ChevronDown className="w-4 h-4 text-white/40 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                  </div>
                                </div>
                                <div>
                                  <label htmlFor={`social-value-${idx}`} className="block text-[11px] uppercase tracking-wider text-white/70 font-mono mb-2">
                                    {typeDef.label} <span className="text-amber-400">*</span>
                                  </label>
                                  <div className="flex items-stretch gap-2">
                                    <input
                                      id={`social-value-${idx}`}
                                      type={l.type === "url" ? "url" : l.type === "email" ? "email" : "tel"}
                                      value={l.value}
                                      placeholder={typeDef.placeholder}
                                      onChange={(e) => update(l.id, { value: e.target.value })}
                                      aria-invalid={Boolean(showErr)}
                                      className={`flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white/[0.04] border text-white text-xs font-mono outline-none ${
                                        showErr ? "border-red-500/60 focus:border-red-400" : "border-white/10 focus:border-amber-300"
                                      }`}
                                    />
                                    <a
                                      href={err ? undefined : getSocialHref(l)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-disabled={Boolean(err)}
                                      onClick={(e) => err && e.preventDefault()}
                                      title={err ? "Fix the value first" : "Open to check"}
                                      className={`shrink-0 inline-flex items-center gap-1.5 px-3 rounded-xl border text-[11px] font-mono ${
                                        err ? "border-white/5 text-white/25 cursor-not-allowed" : "border-white/15 bg-white/5 hover:bg-white/10 text-white cursor-pointer"
                                      }`}
                                    >
                                      <ExternalLink className="w-3.5 h-3.5" />
                                      Test
                                    </a>
                                  </div>
                                  <p className={`mt-1.5 text-[10px] font-mono ${showErr ? "text-red-300" : "text-white/35"}`}>
                                    {showErr ? err : l.type === "whatsapp" ? "Opens a WhatsApp chat with a greeting message." : l.type === "phone" ? "Starts a call on phones." : l.type === "email" ? "Opens the visitor's email app." : "Opens in a new tab."}
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Phone action bar: order + remove */}
                            <div className="sm:hidden flex items-center justify-between gap-2 px-3.5 py-2.5 border-t border-white/[0.06] bg-black/20">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => move(idx, -1)}
                                  disabled={idx === 0}
                                  className="h-9 px-3 rounded-lg border border-white/10 bg-white/[0.03] text-white/70 text-[11px] font-mono flex items-center gap-1.5 disabled:opacity-30 cursor-pointer"
                                  aria-label="Move earlier in footer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" /> Up
                                </button>
                                <button
                                  type="button"
                                  onClick={() => move(idx, 1)}
                                  disabled={idx === socials.length - 1}
                                  className="h-9 px-3 rounded-lg border border-white/10 bg-white/[0.03] text-white/70 text-[11px] font-mono flex items-center gap-1.5 disabled:opacity-30 cursor-pointer"
                                  aria-label="Move later in footer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" /> Down
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => remove(l)}
                                className="h-9 px-3 rounded-lg border border-red-500/25 bg-red-500/10 text-red-300 text-[11px] font-mono flex items-center gap-1.5 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Remove
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {socials.length === 0 && (
                        <p className="py-6 text-center text-xs font-mono text-white/40">No channels yet — click "Add Channel".</p>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Card 3: 4 Cartier Editorial Columns */}
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
                <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white pb-3 border-b border-white/10 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-300" />
                  Four Cartier Editorial Columns
                </h3>

                {/* Column 1: The Maison */}
                <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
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
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                        />
                        <input
                          type="text"
                          value={link.href || ""}
                          placeholder="#about"
                          onChange={(e) => handleUpdateMaisonLink(idx, "href", e.target.value)}
                          className="w-24 sm:w-36 shrink-0 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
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
                <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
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
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
                        />
                        <input
                          type="text"
                          value={link.href || ""}
                          placeholder="#products"
                          onChange={(e) => handleUpdateCreationsLink(idx, "href", e.target.value)}
                          className="w-24 sm:w-36 shrink-0 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs font-mono outline-none focus:border-amber-300"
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
                <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/5">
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
                <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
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
                          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/10 text-white text-xs outline-none focus:border-amber-300"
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

              <div className="sticky bottom-0 z-20 -mx-4 px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#141416] from-55% to-transparent pointer-events-none sm:static sm:mx-0 sm:p-0 sm:bg-none flex justify-end">
                <button
                  type="submit"
                  className="pointer-events-auto w-full sm:w-auto justify-center px-6 sm:px-8 py-3.5 rounded-full bg-white text-black hover:bg-amber-100 font-semibold text-[11px] sm:text-xs uppercase tracking-[0.16em] sm:tracking-[0.2em] font-mono flex items-center gap-2 shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-black" />
                  <span>Save Footer Configuration</span>
                </button>
              </div>
            </form>
          )}

          {/* ==================== CUSTOMERS ==================== */}
          {activeTab === "customers" && (
            <CustomersManager isSuperAdmin={isSuperAdmin} requestConfirmation={requestConfirmation} notify={notifyMessage} />
          )}

          {/* ==================== 8. ORDERS ==================== */}
          {activeTab === "orders" && (
            <div className="px-6 py-10 sm:p-12 text-center rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10">
              <ShoppingBag className="w-12 h-12 text-amber-300/40 mx-auto mb-3" />
              <h3 className="text-lg font-serif text-white mb-1">Customer Orders Console</h3>
              <p className="text-xs text-white/50 max-w-md mx-auto leading-relaxed">
                Orders created via online checkout (Razorpay) and Cash on Delivery are synchronized here. No pending customer orders at this moment.
              </p>
            </div>
          )}

          {/* ==================== 9. INQUIRIES ==================== */}
          {activeTab === "inquiries" && (
            <InquiriesManager
              notify={notifyMessage}
              requestConfirmation={requestConfirmation}
            />
          )}

          {/* ==================== 10. 2FA & SECURITY ==================== */}
          {activeTab === "security" && (
            <div className="max-w-xl mx-auto p-5 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/80 border border-white/10 space-y-6">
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

          {/* ==================== ADMINS (SuperAdmin only) ==================== */}
          {activeTab === "admins" && isSuperAdmin && (
            <AdminsManager currentUid={adminRecord?.uid} requestConfirmation={requestConfirmation} notify={notifyMessage} />
          )}

          {/* ==================== 11. EXECUTIVE PROFILE ==================== */}
          {activeTab === "profile" && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="p-5 sm:p-10 rounded-2xl sm:rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-2xl text-center relative overflow-hidden">
                <div className="mb-6">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-b from-amber-400/20 to-black/60 border border-amber-300/40 mx-auto mb-4 flex items-center justify-center text-amber-300 shadow-xl">
                    <User className="w-9 h-9" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 mb-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Authenticated Administrator
                  </span>
                  <h3 className="text-xl font-serif text-white">{adminRecord?.displayName || "Executive Profile"}</h3>
                  <p className="text-xs text-white/50 font-mono mt-1 break-all">
                    {auth.currentUser?.email || adminRecord?.email || "—"}
                  </p>
                </div>

                <div className="space-y-3 mb-8 text-left">
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                    <span className="text-[11px] font-mono uppercase text-white/50">Role</span>
                    {isSuperAdmin ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-amber-400/15 text-amber-200 border border-amber-300/30">
                        <CrownIcon className="w-3 h-3" /> SuperAdmin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/[0.05] text-white/75 border border-white/10">
                        <ShieldCheck className="w-3 h-3" /> Admin
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                    <span className="text-[11px] font-mono uppercase text-white/50">Session Security</span>
                    <span className="text-xs font-mono text-amber-200">2FA Verified</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                    <span className="text-[11px] font-mono uppercase text-white/50 shrink-0">Admin UID</span>
                    <span className="text-xs font-mono text-white/70 truncate" title={auth.currentUser?.uid}>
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

              {/* Admin panel logo */}
              <div className="p-4 sm:p-8 rounded-2xl sm:rounded-3xl bg-[#191a1e]/90 border border-white/10 shadow-2xl space-y-4 text-left">
                <div>
                  <h3 className="font-serif text-[17px] sm:text-lg leading-snug text-white">Admin Panel Logo</h3>
                  <p className="text-[11px] text-white/40 font-mono mt-1">
                    Shown in the admin sidebar, the mobile admin bar and the admin login screen. The customer website logo is set in Header & Navigation.
                  </p>
                </div>
                <ImageUploadField
                  label="Panel Logo"
                  value={panelLogo}
                  onChange={(url) => handleSavePanelLogo(url)}
                  onClear={panelLogo && panelLogo !== DEFAULT_PANEL_LOGO ? () => handleSavePanelLogo(DEFAULT_PANEL_LOGO) : null}
                  clearLabel="Restore default"
                  aspectRatio="1:1"
                  recommendedSize="512 × 512 px (1:1 Square)"
                  targetWidth={512}
                  targetHeight={512}
                  helperText="Transparent PNG or SVG recommended — it is displayed inside a small round frame. Saved immediately for all administrators."
                />
              </div>
            </div>
          )}

        </div>
      </main>

      {/* ==================== PRODUCT ADD / EDIT MODAL ==================== */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/85 sm:backdrop-blur-md flex items-stretch sm:items-center justify-center p-0 sm:p-6 overflow-y-auto">
          <div className="relative w-full max-w-4xl rounded-none sm:rounded-3xl bg-[#191a1e] border-0 sm:border border-white/15 shadow-2xl sm:my-auto text-left h-[100dvh] sm:h-auto max-h-[100dvh] sm:max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-4 sm:px-8 py-3.5 sm:py-5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0 bg-[#191a1e]">
              <div className="min-w-0">
                <h3 className="text-[17px] sm:text-xl font-serif text-white flex items-center gap-2.5 min-w-0">
                  <Package className="w-5 h-5 text-amber-300 shrink-0" />
                  <span className="truncate">{editingProduct ? `Edit Flacon: ${editingProduct.name}` : "Create New Luxury Flacon"}</span>
                </h3>
                <p className="hidden sm:block text-[11px] text-white/40 font-mono mt-0.5">
                  Configure flacon imagery, fragrance classification, olfactory pyramid, and volume pricing
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsProductModalOpen(false)}
                className="shrink-0 p-2 -mr-1 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                title="Close dialog"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveProduct} className="flex flex-col flex-1 overflow-hidden">
              <div className="overflow-y-auto overscroll-contain flex-1 p-4 sm:p-8 space-y-4 sm:space-y-6 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-black/20 [&::-webkit-scrollbar-thumb]:bg-white/15 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/30 text-xs">
                
                {/* 1. Flacon Imagery */}
                <div className="p-4 sm:p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
                  <ImageUploadField
                    label="Flacon Bottle Imagery"
                    value={productForm.image}
                    values={productForm.images || (productForm.image ? [productForm.image] : [])}
                    multiple={true}
                    aspectRatio="4:5"
                    recommendedSize="800 × 1000 px (4:5 Flacon)"
                    targetWidth={800}
                    targetHeight={1000}
                    onChange={(urls) => {
                      const arr = Array.isArray(urls) ? urls : [urls];
                      setProductForm({
                        ...productForm,
                        images: arr,
                        image: arr[0] || "",
                      });
                      if (arr.length) setProductFormError((e) => (e === "Add at least one flacon photo." ? "" : e));
                    }}
                    helperText="Upload transparent PNG flacon shot or high-res luxury photography. Supports multiple gallery views."
                  />
                </div>

                {/* 2. Scent Identity & Artisanal Narrative */}
                <div className="p-4 sm:p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span className="text-xs uppercase tracking-wider text-amber-200 font-mono font-medium">
                      Identity & Scent Narrative
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block uppercase tracking-wider text-white/70 mb-1.5 font-mono text-[10px]">
                        Flacon Name <span className="text-amber-400">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={productForm.name}
                        onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                        placeholder="e.g. Royal Oud Noir"
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block uppercase tracking-wider text-white/70 mb-1.5 font-mono text-[10px]">
                        Tagline / Subtitle
                      </label>
                      <input
                        type="text"
                        value={productForm.tagline}
                        onChange={(e) => setProductForm({ ...productForm, tagline: e.target.value })}
                        placeholder="e.g. Extrait de Parfum"
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 sm:gap-3 mb-1.5">
                      <label className="uppercase tracking-wider text-white/70 font-mono text-[10px]">
                        Artisanal Description <span className="text-amber-400">*</span>
                      </label>
                      <span className="text-[10px] text-white/30 font-mono">
                        Displayed on flacon detail pages and storefront modals
                      </span>
                    </div>
                    <textarea
                      required
                      rows={3}
                      value={productForm.description}
                      onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                      placeholder="Poetic and olfactory description of the fragrance, mood, and craftsmanship..."
                      className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 resize-none transition-colors leading-relaxed"
                    />
                  </div>
                </div>

                {/* 3. Classification & Attributes */}
                <div className="p-4 sm:p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-white/5">
                    <Crown className="w-4 h-4 text-amber-300" />
                    <span className="text-xs uppercase tracking-wider text-amber-200 font-mono font-medium">
                      Classification & Attributes
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block uppercase tracking-wider text-white/70 mb-1.5 font-mono text-[10px]">
                        Collection Category
                      </label>
                      <div className="relative">
                        <select
                          value={categories.includes(productForm.category) ? productForm.category : ""}
                          onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#222328] border border-white/10 text-white text-xs outline-none focus:border-amber-300 cursor-pointer appearance-none transition-colors"
                        >
                          <option value="" className="bg-[#222328] text-white/60 py-1">
                            {UNCATEGORIZED_LABEL}
                          </option>
                          {categories.map((cat, idx) => (
                            <option key={idx} value={cat} className="bg-[#222328] text-white py-1">
                              {cat}
                            </option>
                          ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-white/40">
                          <ArrowDown className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block uppercase tracking-wider text-white/70 mb-1.5 font-mono text-[10px]">
                        Fragrance Family
                      </label>
                      <input
                        type="text"
                        value={productForm.family}
                        onChange={(e) => setProductForm({ ...productForm, family: e.target.value })}
                        placeholder="e.g. Woody Oriental / Floral Amber"
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block uppercase tracking-wider text-white/70 mb-1.5 font-mono text-[10px]">
                        Concentration & Formula
                      </label>
                      <input
                        type="text"
                        value={productForm.concentration}
                        onChange={(e) => setProductForm({ ...productForm, concentration: e.target.value })}
                        placeholder="e.g. 30% Pure Extrait de Parfum"
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block uppercase tracking-wider text-white/70 mb-1.5 font-mono text-[10px]">
                        Flacon Badge Tag
                      </label>
                      <input
                        type="text"
                        value={productForm.badge}
                        onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                        placeholder="e.g. Haute Creation / Bestseller"
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block uppercase tracking-wider text-white/70 mb-1.5 font-mono text-[10px]">
                        Longevity
                      </label>
                      <input
                        type="text"
                        value={productForm.longevity}
                        onChange={(e) => setProductForm({ ...productForm, longevity: e.target.value })}
                        placeholder="e.g. 12+ Hours (Beast Mode)"
                        maxLength={100}
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block uppercase tracking-wider text-white/70 mb-1.5 font-mono text-[10px]">
                        Sillage (Projection)
                      </label>
                      <input
                        type="text"
                        value={productForm.sillage}
                        onChange={(e) => setProductForm({ ...productForm, sillage: e.target.value })}
                        placeholder="e.g. Heavy & Intoxicating"
                        maxLength={100}
                        className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 transition-colors"
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-white/35 font-mono">
                    Concentration, longevity and sillage appear on the storefront product page and in the admin dossier.
                  </p>

                  {/* Storefront visibility */}
                  <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/5">
                    <div>
                      <span className="block uppercase tracking-wider text-white/70 font-mono text-[10px]">Storefront Visibility</span>
                      <span className="block text-[10px] text-white/35 font-mono mt-0.5">
                        {productForm.active !== false
                          ? "Active — customers can see and buy this flacon"
                          : "Inactive — hidden from customers; nothing is deleted"}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={productForm.active !== false}
                      aria-label="Flacon visible on storefront"
                      onClick={() => setProductForm({ ...productForm, active: productForm.active === false })}
                      className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white/5 cursor-pointer shrink-0"
                    >
                      <span className={`text-[10px] font-mono uppercase tracking-wider ${productForm.active !== false ? "text-emerald-300" : "text-white/40"}`}>
                        {productForm.active !== false ? "Active" : "Inactive"}
                      </span>
                      <span className={`relative w-9 h-5 rounded-full transition-colors ${productForm.active !== false ? "bg-emerald-400/80" : "bg-white/15"}`}>
                        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${productForm.active !== false ? "translate-x-4" : ""}`} />
                      </span>
                    </button>
                  </div>
                </div>

                {/* 4. Volume Sizes & Pricing — editable list */}
                {(() => {
                  const vols = productForm.volumes || [];
                  const setVols = (next, extra = {}) => {
                    // keep the default pointing at a size that still exists
                    const labels = next.map((v) => (Number.isFinite(parseMl(v.ml)) ? mlLabel(parseMl(v.ml)) : null)).filter(Boolean);
                    const def = labels.includes(productForm.defaultVolume) ? productForm.defaultVolume : labels[0] || "";
                    setProductForm({ ...productForm, volumes: next, defaultVolume: def, ...extra });
                    setProductFormError("");
                  };
                  const updateVol = (key, patch) => {
                    const prevRow = vols.find((v) => v.key === key);
                    const prevLabel = prevRow && Number.isFinite(parseMl(prevRow.ml)) ? mlLabel(parseMl(prevRow.ml)) : null;
                    const next = vols.map((v) => (v.key === key ? { ...v, ...patch } : v));
                    // if the default size's ml was edited, move the default with it
                    const edited = next.find((v) => v.key === key);
                    const newLabel = Number.isFinite(parseMl(edited.ml)) ? mlLabel(parseMl(edited.ml)) : null;
                    const extra = prevLabel && prevLabel === productForm.defaultVolume && newLabel ? { defaultVolume: newLabel } : {};
                    setProductForm({ ...productForm, volumes: next, ...extra });
                    setProductFormError("");
                  };
                  const addVol = () => setVols([...vols, { key: uid("vol"), ml: "", price: "" }]);
                  const sizeChoices = [...new Set(vols.map((v) => parseMl(v.ml)).filter(Number.isFinite))]
                    .sort((x, y) => x - y)
                    .map(mlLabel);

                  return (
                    <div className="p-4 sm:p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 pb-2 border-b border-white/5">
                        <div className="flex items-center gap-2">
                          <span className="text-amber-300 font-sans font-bold text-sm">₹</span>
                          <span className="text-xs uppercase tracking-wider text-amber-200 font-mono font-medium">
                            Flacon Sizes & Pricing (INR)
                          </span>
                        </div>
                        <span className="text-[10px] text-white/40 font-mono">
                          {vols.length} of {MAX_VOLUMES} sizes · sorted small → large on the storefront
                        </span>
                      </div>

                      {/* Column headings */}
                      <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_40px] gap-3 px-1 text-[10px] uppercase tracking-wider font-mono text-white/40">
                        <span>Volume (ml)</span>
                        <span>Price (₹)</span>
                        <span />
                      </div>

                      <div className="space-y-2.5">
                        {vols.map((v, idx) => {
                          const label = Number.isFinite(parseMl(v.ml)) ? mlLabel(parseMl(v.ml)) : "";
                          const isDefault = label && label === productForm.defaultVolume;
                          return (
                            <div
                              key={v.key}
                              className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_40px] gap-3 items-center p-2.5 rounded-xl border ${
                                isDefault ? "bg-amber-400/[0.06] border-amber-300/25" : "bg-white/[0.02] border-white/[0.06]"
                              }`}
                            >
                              <div className="relative">
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  min={1}
                                  step="any"
                                  required
                                  value={v.ml}
                                  onChange={(e) => updateVol(v.key, { ml: e.target.value })}
                                  placeholder="e.g. 50"
                                  aria-label={`Size ${idx + 1} volume in ml`}
                                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-amber-300 font-mono transition-colors"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-white/40">ml</span>
                              </div>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-300/80 font-sans text-sm">₹</span>
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  min={1}
                                  step="any"
                                  required
                                  value={v.price}
                                  onChange={(e) => updateVol(v.key, { price: e.target.value })}
                                  placeholder="Price"
                                  aria-label={`Size ${idx + 1} price`}
                                  className="w-full pl-7 pr-3 py-2.5 rounded-lg bg-black/40 border border-white/10 text-white text-xs outline-none focus:border-amber-300 font-mono transition-colors"
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => setVols(vols.filter((x) => x.key !== v.key))}
                                disabled={vols.length <= 1}
                                className="w-10 h-10 rounded-lg flex items-center justify-center text-white/40 hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                title={vols.length <= 1 ? "A flacon needs at least one size" : `Remove ${label || "this size"}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={addVol}
                        disabled={vols.length >= MAX_VOLUMES}
                        className="w-full py-2.5 rounded-xl border border-dashed border-white/15 hover:border-amber-300/50 text-white/60 hover:text-amber-200 text-[11px] font-mono uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{vols.length >= MAX_VOLUMES ? `Maximum ${MAX_VOLUMES} sizes` : "Add Flacon Size"}</span>
                      </button>

                      {/* Default size pre-selected on the storefront */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-white/5">
                        <div>
                          <span className="block uppercase tracking-wider text-white/70 font-mono text-[10px]">
                            Default Size on Storefront
                          </span>
                          <span className="block text-[10px] text-white/35 font-mono mt-0.5">
                            Pre-selected size and the "From" price shown on product cards
                          </span>
                        </div>
                        <div
                          className="grid sm:inline-flex sm:flex-wrap p-1 rounded-xl bg-black/40 border border-white/10"
                          style={{ gridTemplateColumns: `repeat(${Math.max(1, Math.min(sizeChoices.length, 3))}, minmax(0, 1fr))` }}
                          role="radiogroup"
                          aria-label="Default size"
                        >
                          {sizeChoices.length === 0 && (
                            <span className="px-3 py-1.5 text-[11px] font-mono text-white/35">Enter a size first</span>
                          )}
                          {sizeChoices.map((label) => {
                            const active = productForm.defaultVolume === label;
                            return (
                              <button
                                key={label}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setProductForm({ ...productForm, defaultVolume: label })}
                                className={`min-w-[60px] px-3 py-2 sm:py-1.5 rounded-lg text-[11px] font-mono transition-colors cursor-pointer ${
                                  active ? "bg-amber-300 text-black font-semibold" : "text-white/60 hover:text-white"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 5. Olfactory Note Tiers — 3 permanent core tiers + optional extra tiers */}
                {(() => {
                  const tiers = productForm.noteTiers || [];
                  const updateTier = (id, patch) => {
                    setProductForm({ ...productForm, noteTiers: tiers.map((t) => (t.id === id ? { ...t, ...patch } : t)) });
                    setProductFormError("");
                  };
                  const addTier = () =>
                    setProductForm({
                      ...productForm,
                      noteTiers: [...tiers, { id: uid("tier"), core: false, label: "", title: "", time: "", notesText: "", active: true }],
                    });
                  const removeTier = (id) => setProductForm({ ...productForm, noteTiers: tiers.filter((t) => t.id !== id) });
                  const activeCount = tiers.filter((t) => t.active).length;

                  return (
                    <div className="p-4 sm:p-6 rounded-2xl bg-white/[0.02] border border-white/10 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 pb-2 border-b border-white/5">
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-amber-300" />
                          <span className="text-xs uppercase tracking-wider text-amber-200 font-mono font-medium">
                            Olfactory Note Tiers
                          </span>
                        </div>
                        <span className="text-[10px] text-white/40 font-mono">
                          {activeCount} active · comma-separate the notes
                        </span>
                      </div>

                      <div className="space-y-3">
                        {tiers.map((t) => (
                          <div
                            key={t.id}
                            className={`p-3 sm:p-4 rounded-xl border transition-colors ${
                              t.active ? "bg-white/[0.025] border-white/10" : "bg-black/20 border-white/[0.05]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-3 mb-3">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                {t.core ? (
                                  <>
                                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-300/20 text-[9px] font-mono font-semibold uppercase">
                                      {t.label}
                                    </span>
                                    <span className="text-[10px] uppercase font-mono tracking-wider text-white/70 truncate">{t.title}</span>
                                    <span className="shrink-0 px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/10 text-white/40 text-[9px] font-mono uppercase" title="Core tiers can be switched off but not deleted">
                                      Core
                                    </span>
                                  </>
                                ) : (
                                  <input
                                    type="text"
                                    value={t.label}
                                    onChange={(e) => updateTier(t.id, { label: e.target.value, title: e.target.value })}
                                    placeholder="Tier name (e.g. Signature Accord)"
                                    maxLength={40}
                                    aria-label="Extra tier name"
                                    className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-black/30 border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 font-mono"
                                  />
                                )}
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                {/* Active / Inactive switch */}
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={t.active}
                                  aria-label={`${t.label || "Tier"} ${t.active ? "active" : "inactive"}`}
                                  onClick={() => updateTier(t.id, { active: !t.active })}
                                  className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white/5 cursor-pointer"
                                >
                                  <span className={`hidden min-[400px]:inline text-[10px] font-mono uppercase tracking-wider ${t.active ? "text-emerald-300" : "text-white/35"}`}>
                                    {t.active ? "Active" : "Inactive"}
                                  </span>
                                  <span className={`relative w-9 h-5 rounded-full transition-colors ${t.active ? "bg-emerald-400/80" : "bg-white/15"}`}>
                                    <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${t.active ? "translate-x-4" : ""}`} />
                                  </span>
                                </button>
                                {!t.core && (
                                  <button
                                    type="button"
                                    onClick={() => removeTier(t.id)}
                                    className="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-red-300 hover:bg-red-500/10 cursor-pointer transition-colors"
                                    title="Delete this tier"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className={`grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_180px] gap-2.5 ${t.active ? "" : "opacity-50"}`}>
                              <textarea
                                rows={2}
                                value={t.notesText}
                                onChange={(e) => updateTier(t.id, { notesText: e.target.value.replace(/\n/g, " ") })}
                                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                                placeholder="e.g. Italian Bergamot, Saffron, Golden Cardamom"
                                aria-label={`${t.label || "Tier"} notes`}
                                className="w-full h-[62px] sm:h-[42px] px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs leading-snug outline-none focus:border-amber-300 transition-colors resize-none"
                              />
                              <input
                                type="text"
                                value={t.time}
                                onChange={(e) => updateTier(t.id, { time: e.target.value })}
                                placeholder="Timing (optional)"
                                maxLength={40}
                                aria-label={`${t.label || "Tier"} timing`}
                                className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-white placeholder-white/30 text-xs outline-none focus:border-amber-300 font-mono transition-colors"
                              />
                            </div>
                            {!t.active && (
                              <p className="mt-2 text-[10px] font-mono text-white/35">Hidden on the storefront — notes are kept and can be re-activated.</p>
                            )}
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={addTier}
                        className="w-full py-2.5 rounded-xl border border-dashed border-white/15 hover:border-amber-300/50 text-white/60 hover:text-amber-200 text-[11px] font-mono uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Extra Note Tier</span>
                      </button>
                    </div>
                  );
                })()}

              </div>

              {/* Modal Footer */}
              <div className="px-4 sm:px-8 pt-3 sm:py-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10 flex flex-wrap items-center justify-end gap-2 sm:gap-3 shrink-0 bg-[#191a1e]">
                {productFormError && (
                  <p role="alert" className="w-full sm:w-auto sm:mr-auto flex items-center gap-2 text-[11px] font-mono text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{productFormError}</span>
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="flex-1 sm:flex-none whitespace-nowrap px-4 sm:px-6 py-3 sm:py-2.5 rounded-full border border-white/15 text-white/70 hover:text-white hover:bg-white/5 font-mono text-[11px] sm:text-xs uppercase tracking-wide sm:tracking-wider transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-[1.4] sm:flex-none whitespace-nowrap px-5 sm:px-7 py-3 sm:py-2.5 rounded-full bg-white text-black font-semibold uppercase tracking-wide sm:tracking-wider font-mono text-[11px] sm:text-xs hover:bg-amber-100 shadow-lg hover:shadow-amber-500/10 transition-all cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99]"
                >
                  <Save className="w-3.5 h-3.5 text-black" />
                  <span>Save Flacon</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
