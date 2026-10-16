import React, { createContext, useContext, useState, useEffect, useMemo } from "react";
import { db } from "../firebase/config";
import { doc, getDoc, setDoc, collection, getDocs, writeBatch } from "firebase/firestore";
import { auth } from "../firebase/config";
import { PRODUCTS } from "../data/products";
import { CLOUDINARY_DEFAULT_LOGO, CLOUDINARY_FALLBACK_PRODUCT_IMAGE } from "../utils/cloudinary";

export const DEFAULT_SITE_CONTENT = {
  header: {
    logo: CLOUDINARY_DEFAULT_LOGO,
    brandName: "ATRAB AROMATICS",
    brandSubtitle: "HAUTE PARFUMERIE",
    links: [
      { id: "home", name: "Home", href: "#home" },
      { id: "about", name: "Our Story", href: "#about" },
      { id: "products", name: "The Collection", href: "#products" },
      { id: "contact", name: "Bespoke & Contact", href: "#contact" },
    ],
    conciergeButton: {
      label: "Concierge",
      href: "#contact",
      enabled: true,
    },
  },
  hero: {
    pillText: "Where Luxury Meets Legacy",
    headlinePart1: "Discover Your",
    headlineAccent: "Signature Scent",
    subtitle:
      "Artisanal extrait de parfum sculpted with rare botanicals, noble woods, and precious resins. An unforgettable olfactory footprint.",
    primaryCta: "Explore Collection",
    secondaryCta: "Bespoke Consultation",
    pillars: [
      {
        id: "pillar-1",
        icon: "Award",
        title: "Extrait Concentration",
        description: "25% – 32% pure perfume oils for beast-mode projection",
      },
      {
        id: "pillar-2",
        icon: "Compass",
        title: "Rare Botanicals",
        description: "Sourced from Grasse, Mysore, Madagascar & Bulgaria",
      },
      {
        id: "pillar-3",
        icon: "ShieldCheck",
        title: "Bespoke Curing",
        description: "Aged for 90 days in dark glass casks before bottling",
      },
    ],
  },
  about: {
    kicker: "Our Story",
    title: "The Alchemy of Rare Distillations",
    description1:
      "Born from a reverent passion for haute perfumery, Atrab Aromatics elevates olfactory artistry to its highest expression. Each creation is handcrafted in limited batches using pure botanical extracts, aged oud wood, and hand-selected blossoms from Grasse, Taif, and Mysore.",
    philosophyQuote: {
      quote:
        "True perfumery is neither chemistry nor fashion. It is the sacred art of bottling an emotion and letting it whisper for hours upon the skin.",
      author: "ATRAB AROMATICS • Master Formulation Philosophy",
    },
    features: [
      {
        id: "feat-1",
        title: "Exceptional Quality",
        description:
          "Meticulously sourced from the world's most prestigious perfume houses and master perfumers, ensuring unparalleled excellence in every flacon.",
        highlight: "Pure Botanicals",
      },
      {
        id: "feat-2",
        title: "Passionate Craftsmanship",
        description:
          "Each fragrance is a testament to artisanal dedication, blending ancestral Eastern maceration with French refinement to resonate with the soul.",
        highlight: "Master Distillation",
      },
      {
        id: "feat-3",
        title: "Timeless Luxury",
        description:
          "From weighted crystal flacons to the lingering sillage that marks your passage, we deliver an immersive experience transcending the ordinary.",
        highlight: "Legacy Presentation",
      },
    ],
  },
  categories: [
    "Floral Amber",
    "Fresh Aquatic",
    "Resinous Oud & Woods",
    "Woody Oriental",
    "Extrait de Parfum",
  ],
  contact: {
    kicker: "Atelier & Concierge",
    title: "Connect With Our Fragrance House",
    subtitle:
      "Allow our master fragrance evaluators to guide your personal scent journey or prepare a bespoke flacon for your collection.",
    emails: ["atrabaromatics00@gmail.com"],
    phones: ["+91 63607 51727"],
    locations: [
      {
        id: "loc-1",
        name: "Mumbai Boutique",
        address: "11, Monalisa Building, Nahur Road, Mulund West, Mumbai 400080",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=11%2C%20Monalisa%20Building%2C%20Nahur%20Road%2C%20Mulund%20West%2C%20Mumbai%20400080",
      },
      {
        id: "loc-2",
        name: "Melvisharam Boutique",
        address: "13, Kosa Street, Melvisharam, Ranipet District 632509",
        mapUrl: "https://www.google.com/maps/search/?api=1&query=13%2C%20Kosa%20Street%2C%20Melvisharam%2C%20Ranipet%20District%20632509",
      },
    ],
    email: "atrabaromatics00@gmail.com",
    phone: "+91 63607 51727",
    location: "11, Monalisa Building, Nahur Road, Mulund West, Mumbai 400080",
    hours: "Mon – Sat: 10:00 AM – 7:00 PM IST",
  },
  footer: {
    logo: CLOUDINARY_DEFAULT_LOGO,
    brandName: "ATRAB AROMATICS",
    motto: "Where Luxury Meets Legacy",
    directPhone: "+91 63607 51727",
    whatsappNumber: "+916360751727",
    instagramUrl: "https://www.instagram.com/atrab_aromatics",
    facebookUrl: "https://facebook.com",
    // Editable list of footer social / contact channels (built from the legacy fields above when absent)
    socialLinks: null,
    copyright: "Atrab Aromatics. All Rights Reserved. Crafted for Olfactory Royalty.",
    bottomTagline: "CRAFTED FOR PERFECTION & ELEGANCE",
    // 4 Columns
    maisonTitle: "The Maison",
    maisonLinks: [
      { label: "Our History & Craft", href: "#about" },
      { label: "Artisanal Distillation", href: "#about" },
      { label: "Master Perfumer Vision", href: "#about" },
      { label: "The Visual Archive", href: "#gallery" },
    ],
    creationsTitle: "Creations",
    creationsLinks: [
      { label: "Parfum Pure Concentré", href: "#products" },
      { label: "Attar Dehn Al Oudh", href: "#products" },
      { label: "Eau de Parfum", href: "#products" },
      { label: "Bespoke Flacons", href: "#products" },
    ],
    boutiquesTitle: "Boutiques",
    assuranceTitle: "Assurance",
    assuranceItems: [
      "100% Pure Essential Oils",
      "Non-Alcoholic Formulations",
      "Pan-India Secured Delivery",
      "Authenticity Guaranteed",
    ],
  },
};

const SiteContentContext = createContext(null);

/* ------------------------------------------------------------------
 * FOOTER SOCIAL CHANNELS
 * ------------------------------------------------------------------
 * Each channel: { id, name, type, value, icon, builtinIcon, active }
 *   type  — "url" | "whatsapp" | "phone" | "email"
 *   icon  — uploaded logo URL (Cloudinary); empty → builtinIcon / initial letter
 */
export const SOCIAL_LINK_TYPES = [
  { id: "url", label: "Website / Profile URL", placeholder: "https://www.instagram.com/yourbrand" },
  { id: "whatsapp", label: "WhatsApp Number", placeholder: "+91 63607 51727" },
  { id: "phone", label: "Phone Number", placeholder: "+91 63607 51727" },
  { id: "email", label: "Email Address", placeholder: "hello@yourbrand.com" },
];
export const MAX_SOCIAL_LINKS = 10;

const digitsOnly = (v) => String(v || "").replace(/\D/g, "");

/** Footer channels in display order, migrating the legacy 4 fixed fields on first use */
export function normalizeSocialLinks(footer = {}) {
  if (Array.isArray(footer.socialLinks)) {
    return footer.socialLinks
      .filter(Boolean)
      .map((l, i) => ({
        id: String(l.id || `social-${i}`),
        name: String(l.name || "").trim(),
        type: SOCIAL_LINK_TYPES.some((t) => t.id === l.type) ? l.type : "url",
        value: String(l.value || "").trim(),
        icon: String(l.icon || ""),
        builtinIcon: l.builtinIcon || "",
        active: l.active !== false,
      }));
  }
  const legacy = [
    { id: "social-instagram", name: "Instagram", type: "url", value: footer.instagramUrl || "https://www.instagram.com/atrab_aromatics", builtinIcon: "instagram" },
    { id: "social-whatsapp", name: "WhatsApp", type: "whatsapp", value: footer.whatsappNumber || "", builtinIcon: "whatsapp" },
    { id: "social-phone", name: "Phone", type: "phone", value: footer.directPhone || footer.whatsappNumber || "", builtinIcon: "phone" },
    { id: "social-facebook", name: "Facebook", type: "url", value: footer.facebookUrl || "", builtinIcon: "facebook" },
  ];
  return legacy.filter((l) => l.value).map((l) => ({ ...l, icon: "", active: true }));
}

/** Returns "" when valid, else a short error message */
export function validateSocialLink(link) {
  if (!link.name) return "Add a name (used for accessibility and tooltips).";
  const v = link.value;
  if (!v) return "Add the link or number.";
  if (link.type === "url") {
    try {
      const u = new URL(v);
      if (u.protocol !== "https:" && u.protocol !== "http:") return "Use a full link starting with https://";
    } catch {
      return "Use a full link starting with https://";
    }
  } else if (link.type === "whatsapp" || link.type === "phone") {
    if (digitsOnly(v).length < 8) return "Enter the full number with country code, e.g. +91 63607 51727.";
  } else if (link.type === "email") {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Enter a valid email address.";
  }
  return "";
}

/** The href a footer channel should open */
export function getSocialHref(link) {
  const v = link?.value || "";
  switch (link?.type) {
    case "whatsapp":
      return `https://wa.me/${digitsOnly(v)}?text=${encodeURIComponent("Hello Atrab Aromatics, I would like to inquire about your fragrances")}`;
    case "phone":
      return `tel:+${digitsOnly(v)}`;
    case "email":
      return `mailto:${v}`;
    default:
      return v;
  }
}

/* ------------------------------------------------------------------
 * ATELIER LOCATION MAP LINKS
 * ------------------------------------------------------------------ */
const MAP_HOSTS = [
  /(^|\.)google\.[a-z.]+$/, // google.com/maps, google.co.in/maps …
  /^maps\.google\.[a-z.]+$/,
  /^maps\.app\.goo\.gl$/, // Google Maps "Share" links
  /^goo\.gl$/,
  /^g\.page$/,
  /^g\.co$/,
  /^maps\.apple\.com$/,
  /(^|\.)bing\.com$/,
  /(^|\.)openstreetmap\.org$/,
];

/** True when `url` is an http(s) link to a known maps service */
export function isValidMapUrl(url) {
  if (!url || typeof url !== "string") return false;
  let trimmed = url.trim();
  if (!trimmed) return false;
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = "https://" + trimmed;
  }
  try {
    const u = new URL(trimmed);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (!MAP_HOSTS.some((re) => re.test(host))) return false;
    // google.* must actually point at Maps (not e.g. google.com/search)
    if (/(^|\.)google\.[a-z.]+$/.test(host) && !host.startsWith("maps.") && !u.pathname.startsWith("/maps")) return false;
    return true;
  } catch {
    return false;
  }
}

/** Google Maps search for an address — used as a fallback and as the admin's "find it" helper */
export const mapSearchUrl = (query) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(query || "").trim())}`;

/** The link a customer should open for a location (admin's pin, else an address search) */
export function getLocationMapUrl(loc) {
  if (!loc) return "";

  // 1. If admin provided a specific map link, open that exact link directly
  const rawUrl = typeof loc.mapUrl === "string" ? loc.mapUrl.trim() : "";
  if (rawUrl) {
    const withProto = /^https?:\/\//i.test(rawUrl) ? rawUrl : "https://" + rawUrl;
    if (isValidMapUrl(withProto)) return withProto;
    try {
      const u = new URL(withProto);
      if (u.protocol === "http:" || u.protocol === "https:") {
        return withProto;
      }
    } catch {
      // invalid URL, continue to address search
    }
  }

  // 2. Fallback: Search ONLY by the exact street address.
  // CRITICAL: DO NOT include loc.name (e.g. "Mumbai Boutique"), because Google Maps
  // tries to search for a business with that name and fails, forcing the user to search from scratch!
  const addressQuery = typeof loc.address === "string" ? loc.address.trim() : "";
  if (addressQuery) {
    return mapSearchUrl(addressQuery);
  }

  const nameQuery = typeof loc.name === "string" ? loc.name.trim() : "";
  return nameQuery ? mapSearchUrl(nameQuery) : "";
}

/* ------------------------------------------------------------------
 * PRODUCT SHAPE — single source of truth for admin + storefront
 * ------------------------------------------------------------------
 * The admin form saves prices as `volumePricing` ({"30ml": 129, ...}) while the
 * original catalogue uses `volumeOptions` ([{label, price, popular}]). The
 * storefront reads volumeOptions, so admin price edits never showed and an
 * admin-created flacon crashed ProductDetails. normalizeProduct() always returns
 * BOTH shapes plus safe defaults for every field the UI reads.
 */
/* ---- Volumes: any number of sizes, each with its own ml + price ---- */
export const VOLUME_LABELS = ["30ml", "50ml", "100ml"]; // starter sizes for a NEW flacon
export const MAX_VOLUMES = 6;
const FALLBACK_PRICES = { "30ml": 129, "50ml": 199, "100ml": 349 };
export const FALLBACK_IMAGE = CLOUDINARY_FALLBACK_PRODUCT_IMAGE;

/** Migrates legacy hardcoded logo paths to Cloudinary uploaded URLs */
export function migrateLegacyMedia(data) {
  if (!data || typeof data !== "object") return data;
  const migrated = { ...data };
  if (migrated.header) {
    migrated.header = {
      ...migrated.header,
      logo: (!migrated.header.logo || migrated.header.logo === "/logos/logo.png")
        ? CLOUDINARY_DEFAULT_LOGO
        : migrated.header.logo,
    };
  }
  if (migrated.footer) {
    migrated.footer = {
      ...migrated.footer,
      logo: (!migrated.footer.logo || migrated.footer.logo === "/logos/logo.png")
        ? CLOUDINARY_DEFAULT_LOGO
        : migrated.footer.logo,
    };
  }
  return migrated;
}

/** Migrates legacy hardcoded product image paths to Cloudinary URLs */
export function migrateProductMedia(prod) {
  if (!prod || typeof prod !== "object") return prod;
  const rawList = Array.isArray(prod.images) && prod.images.length > 0
    ? prod.images
    : prod.image
    ? [prod.image]
    : [];
  const images = rawList.map((img) =>
    typeof img === "string" && (img.startsWith("/images/") || img.startsWith("/logos/"))
      ? CLOUDINARY_FALLBACK_PRODUCT_IMAGE
      : img
  );
  const finalImages = images.length > 0 ? images : [CLOUDINARY_FALLBACK_PRODUCT_IMAGE];
  return {
    ...prod,
    images: finalImages,
    image: finalImages[0],
  };
}

/** "30ml" / "30 ML" / 30 → 30 (NaN when not a positive number) */
export const parseMl = (label) => {
  const n = parseFloat(String(label ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : NaN;
};
export const mlLabel = (ml) => `${Number(ml)}ml`;

/* ---- Notes: 3 permanent core tiers (status only) + admin-defined extra tiers ---- */
export const CORE_NOTE_TIERS = [
  { id: "top", label: "Top", title: "Head Notes", time: "First 15 minutes" },
  { id: "heart", label: "Heart", title: "Heart Notes", time: "2 to 4 hours" },
  { id: "base", label: "Base", title: "Base Notes", time: "8 to 12+ hours" },
];
const CORE_IDS = CORE_NOTE_TIERS.map((t) => t.id);

const toList = (v) =>
  Array.isArray(v)
    ? v.map((x) => String(x).trim()).filter(Boolean)
    : typeof v === "string"
    ? v.split(",").map((x) => x.trim()).filter(Boolean)
    : [];

function normalizeVolumes(p) {
  // 1. Prefer the explicit list (admin + original catalogue)
  let list = (Array.isArray(p.volumeOptions) ? p.volumeOptions : [])
    .map((o) => ({ ml: parseMl(o?.label ?? o?.ml), price: Number(o?.price), popular: Boolean(o?.popular) }))
    .filter((o) => Number.isFinite(o.ml));
  // 2. Older admin saves only had a {"30ml": 129, ...} map
  if (!list.length && p.volumePricing && typeof p.volumePricing === "object") {
    list = Object.entries(p.volumePricing)
      .map(([label, price]) => ({ ml: parseMl(label), price: Number(price), popular: false }))
      .filter((o) => Number.isFinite(o.ml));
  }
  // 3. Nothing usable → starter sizes
  if (!list.length) {
    list = VOLUME_LABELS.map((l) => ({ ml: parseMl(l), price: FALLBACK_PRICES[l], popular: false }));
  }

  // De-duplicate by ml (first wins), sort small → large, sanitise prices
  const seen = new Set();
  list = list
    .filter((o) => (seen.has(o.ml) ? false : seen.add(o.ml)))
    .sort((x, y) => x.ml - y.ml)
    .map((o) => ({
      label: mlLabel(o.ml),
      price: Number.isFinite(o.price) && o.price > 0 ? o.price : FALLBACK_PRICES[mlLabel(o.ml)] || 199,
      popular: o.popular,
    }));

  // Default size: explicit field → popular flag → 50ml → middle option
  const labels = list.map((o) => o.label);
  const wanted = p.defaultVolume ? mlLabel(parseMl(p.defaultVolume)) : null;
  const defaultVolume =
    (wanted && labels.includes(wanted) && wanted) ||
    list.find((o) => o.popular)?.label ||
    (labels.includes("50ml") ? "50ml" : labels[Math.floor((labels.length - 1) / 2)]);

  const volumeOptions = list.map((o) => ({ label: o.label, price: o.price, popular: o.label === defaultVolume }));
  const volumePricing = Object.fromEntries(volumeOptions.map((o) => [o.label, o.price]));
  return { volumeOptions, volumePricing, defaultVolume };
}

function normalizeNoteTiers(p) {
  const saved = Array.isArray(p.noteTiers) ? p.noteTiers : [];
  const byId = Object.fromEntries(saved.filter((t) => t && t.id).map((t) => [String(t.id), t]));

  // Core tiers always exist, in fixed order; older data stores them in p.notes
  const core = CORE_NOTE_TIERS.map((def) => {
    const t = byId[def.id] || {};
    return {
      id: def.id,
      core: true,
      label: def.label,
      title: (t.title || def.title).trim(),
      time: t.time ?? def.time,
      notes: toList(t.notes ?? p.notes?.[def.id]),
      active: t.active !== false,
    };
  });

  const extras = saved
    .filter((t) => t && t.id && !CORE_IDS.includes(String(t.id)))
    .map((t) => ({
      id: String(t.id),
      core: false,
      label: String(t.label || t.title || "Accord").trim(),
      title: String(t.title || t.label || "Accord").trim(),
      time: t.time || "",
      notes: toList(t.notes),
      active: t.active !== false,
    }))
    .filter((t) => t.label);

  return [...core, ...extras];
}

export function normalizeProduct(p = {}) {
  const rawImages = toList(p.images).length ? toList(p.images) : p.image ? [p.image] : [FALLBACK_IMAGE];
  const images = rawImages.map((img) =>
    typeof img === "string" && (img.startsWith("/images/") || img.startsWith("/logos/"))
      ? CLOUDINARY_FALLBACK_PRODUCT_IMAGE
      : img
  );
  const { volumeOptions, volumePricing, defaultVolume } = normalizeVolumes(p);
  const noteTiers = normalizeNoteTiers(p);

  // Legacy shape kept for older code paths; includes core notes only when active
  const notes = Object.fromEntries(
    noteTiers.filter((t) => t.core).map((t) => [t.id, t.active ? t.notes : []])
  );
  // Every ACTIVE note (core + extra) — used by storefront search
  const allNotes = noteTiers.filter((t) => t.active).flatMap((t) => t.notes);

  return {
    ...p,
    id: String(p.id || `flacon-${Date.now()}`),
    name: p.name || "Untitled Flacon",
    tagline: p.tagline || "",
    description: p.description || "",
    family: p.family || "",
    category: p.category || "", // "" = Uncategorized
    active: p.active !== false, // only active flacons appear on the storefront
    concentration: p.concentration || "",
    longevity: p.longevity || "",
    sillage: p.sillage || "",
    badge: p.badge || "",
    images,
    image: images[0] || CLOUDINARY_FALLBACK_PRODUCT_IMAGE,
    noteTiers,
    notes,
    allNotes,
    volumePricing,
    volumeOptions,
    defaultVolume,
  };
}

export const UNCATEGORIZED_LABEL = "Uncategorized";

/** Storefront-visible products only (admin can switch a flacon off without deleting it) */
export const getActiveProducts = (list) => (Array.isArray(list) ? list : []).filter((p) => p && p.active !== false);

/** Note tiers the storefront should show: active and with at least one note */
export const getVisibleNoteTiers = (product) =>
  (product?.noteTiers || []).filter((t) => t.active && t.notes.length > 0);

/** The size the storefront should pre-select for a product */
export const getDefaultVolumeOption = (product) => {
  const opts = product?.volumeOptions || [];
  return opts.find((o) => o.popular) || opts[1] || opts[0] || { label: "50ml", price: 199 };
};

const sanitizeForFirestore = (data) => {
  if (data === undefined) return null;
  return JSON.parse(
    JSON.stringify(data, (key, value) => (value === undefined ? null : value))
  );
};

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(() => {
    try {
      const saved = localStorage.getItem("atrab_site_content");
      if (saved) {
        return migrateLegacyMedia({ ...DEFAULT_SITE_CONTENT, ...JSON.parse(saved) });
      }
    } catch (e) {
      console.warn("Could not load site content from local storage:", e);
    }
    return DEFAULT_SITE_CONTENT;
  });

  const [productsList, setProductsList] = useState(() => {
    try {
      const saved = localStorage.getItem("atrab_custom_products");
      return saved ? JSON.parse(saved).map(migrateProductMedia) : PRODUCTS;
    } catch {
      return PRODUCTS;
    }
  });

  // Sync content and products with Firestore
  useEffect(() => {
    let isMounted = true;
    async function fetchFromFirestore() {
      try {
        const sections = ["header", "hero", "about", "contact", "footer", "categories"];
        const updates = {};
        let hasAnyUpdate = false;

        // Fetch each section from its own collection (e.g. /header/content)
        for (const sec of sections) {
          const docSnap = await getDoc(doc(db, sec, "content"));

          if (docSnap.exists()) {
            const data = docSnap.data();
            updates[sec] = sec === "categories" && data.items ? data.items : data;
            hasAnyUpdate = true;
          }
        }

        if (isMounted && hasAnyUpdate) {
          setContent((prev) => {
            const merged = migrateLegacyMedia({ ...prev, ...updates });
            try {
              localStorage.setItem("atrab_site_content", JSON.stringify(merged));
            } catch (e) {
              console.warn(e);
            }
            return merged;
          });
        }

        // Fetch products collection from Firestore
        const productsSnap = await getDocs(collection(db, "products"));
        if (!productsSnap.empty && isMounted) {
          const remoteProds = productsSnap.docs.map((d) =>
            migrateProductMedia({
              id: d.id,
              ...d.data(),
            })
          );
          if (remoteProds.length > 0) {
            setProductsList(remoteProds);
            try {
              localStorage.setItem("atrab_custom_products", JSON.stringify(remoteProds));
            } catch (e) {
              console.warn(e);
            }
          }
        }
      } catch (err) {
        console.warn("Could not fetch remote site content or products:", err);
      }
    }

    fetchFromFirestore();

    const handleContentSync = (e) => {
      if (e.detail) {
        setContent((prev) => migrateLegacyMedia({ ...prev, ...e.detail }));
      }
    };

    const handleProductsSync = (e) => {
      if (e.detail) {
        setProductsList(Array.isArray(e.detail) ? e.detail.map(migrateProductMedia) : e.detail);
      }
    };

    window.addEventListener("atrab_content_updated", handleContentSync);
    window.addEventListener("atrab_products_updated", handleProductsSync);
    return () => {
      isMounted = false;
      window.removeEventListener("atrab_content_updated", handleContentSync);
      window.removeEventListener("atrab_products_updated", handleProductsSync);
    };
  }, []);

  const updateSection = async (sectionKey, newSectionData) => {
    const updated = {
      ...content,
      [sectionKey]: Array.isArray(newSectionData)
        ? newSectionData
        : {
            ...content[sectionKey],
            ...newSectionData,
          },
    };

    setContent(updated);

    try {
      localStorage.setItem("atrab_site_content", JSON.stringify(updated));
      window.dispatchEvent(
        new CustomEvent("atrab_content_updated", { detail: { [sectionKey]: updated[sectionKey] } })
      );
    } catch (e) {
      console.error("Local storage error:", e);
    }

    // Persist to Cloud Firestore (e.g. /hero/content)
    try {
      const dataToSave = sanitizeForFirestore(
        Array.isArray(updated[sectionKey])
          ? { items: updated[sectionKey] }
          : updated[sectionKey]
      );

      await setDoc(doc(db, sectionKey, "content"), dataToSave, { merge: true });
    } catch (err) {
      console.warn(`Could not persist ${sectionKey} to Firestore:`, err);
    }
  };

  /**
   * Save Entire Boutique to Firestore (Separate Collections for all sections + products)
   */
  const saveAllToFirebase = async (dataToSync) => {
    const header = sanitizeForFirestore(dataToSync?.header || content.header);
    const hero = sanitizeForFirestore(dataToSync?.hero || content.hero);
    const about = sanitizeForFirestore(dataToSync?.about || content.about);
    const contact = sanitizeForFirestore(dataToSync?.contact || content.contact);
    const footer = sanitizeForFirestore(dataToSync?.footer || content.footer);
    const categories = sanitizeForFirestore(dataToSync?.categories || content.categories || DEFAULT_SITE_CONTENT.categories);
    const prods = dataToSync?.products || productsList;

    const batch = writeBatch(db);

    // 1. Dedicated Section Collections
    batch.set(doc(db, "header", "content"), header, { merge: true });
    batch.set(doc(db, "hero", "content"), hero, { merge: true });
    batch.set(doc(db, "about", "content"), about, { merge: true });
    batch.set(doc(db, "contact", "content"), contact, { merge: true });
    batch.set(doc(db, "footer", "content"), footer, { merge: true });
    batch.set(doc(db, "categories", "content"), { items: categories }, { merge: true });

    // 2. Products collection (each flacon as document)
    if (Array.isArray(prods)) {
      for (const prod of prods) {
        if (prod && prod.id) {
          batch.set(doc(db, "products", String(prod.id)), sanitizeForFirestore(normalizeProduct(prod)), { merge: true });
        }
      }
    }

    await batch.commit();

    // Sync local state
    const mergedContent = {
      ...content,
      header,
      hero,
      about,
      contact,
      footer,
      categories,
    };
    setContent(mergedContent);
    setProductsList(prods);

    try {
      localStorage.setItem("atrab_site_content", JSON.stringify(mergedContent));
      localStorage.setItem("atrab_custom_products", JSON.stringify(prods));
      window.dispatchEvent(new Event("storage"));
      window.dispatchEvent(new CustomEvent("atrab_content_updated", { detail: mergedContent }));
      window.dispatchEvent(new CustomEvent("atrab_products_updated", { detail: prods }));
    } catch (e) {
      console.warn("Storage sync error:", e);
    }
  };

  /**
   * Publish the full product catalogue to Firestore so every customer device
   * sees admin changes. The storefront replaces its list with whatever is in
   * the "products" collection, so the WHOLE list is written each time (never a
   * single doc — that would make the storefront show only that one product).
   */
  const syncProductsToCloud = async (list, removedIds = []) => {
    if (!auth?.currentUser) {
      throw new Error("Admin session required to publish products.");
    }
    const batch = writeBatch(db);
    list.forEach((prod) => {
      const clean = normalizeProduct(prod);
      batch.set(doc(db, "products", clean.id), sanitizeForFirestore({ ...clean, updatedAt: new Date().toISOString() }));
    });
    removedIds.filter(Boolean).forEach((id) => batch.delete(doc(db, "products", String(id))));
    await batch.commit();
  };

  const normalizedProducts = useMemo(
    () => (Array.isArray(productsList) ? productsList : PRODUCTS).map(normalizeProduct),
    [productsList]
  );

  const resetSectionToDefault = async (sectionKey) => {
    if (DEFAULT_SITE_CONTENT[sectionKey]) {
      await updateSection(sectionKey, DEFAULT_SITE_CONTENT[sectionKey]);
    }
  };

  return (
    <SiteContentContext.Provider
      value={{
        content,
        productsList: normalizedProducts,
        setProductsList,
        syncProductsToCloud,
        updateSection,
        saveAllToFirebase,
        resetSectionToDefault,
      }}
    >
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    return {
      content: DEFAULT_SITE_CONTENT,
      productsList: PRODUCTS.map(normalizeProduct),
      setProductsList: () => {},
      syncProductsToCloud: async () => {},
      updateSection: () => {},
      saveAllToFirebase: () => {},
      resetSectionToDefault: () => {},
    };
  }
  return ctx;
}
