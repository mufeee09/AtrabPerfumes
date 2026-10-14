import React, { createContext, useContext, useState, useEffect } from "react";
import { db } from "../firebase/config";
import { doc, getDoc, setDoc, collection, getDocs, writeBatch } from "firebase/firestore";
import { PRODUCTS } from "../data/products";

export const DEFAULT_SITE_CONTENT = {
  header: {
    logo: "/logos/logo.png",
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
      },
      {
        id: "loc-2",
        name: "Melvisharam Boutique",
        address: "13, Kosa Street, Melvisharam, Ranipet District 632509",
      },
    ],
    email: "atrabaromatics00@gmail.com",
    phone: "+91 63607 51727",
    location: "11, Monalisa Building, Nahur Road, Mulund West, Mumbai 400080",
    hours: "Mon – Sat: 10:00 AM – 7:00 PM IST",
  },
  footer: {
    logo: "/logos/logo.png",
    brandName: "ATRAB AROMATICS",
    motto: "Where Luxury Meets Legacy",
    directPhone: "+91 63607 51727",
    whatsappNumber: "+916360751727",
    instagramUrl: "https://www.instagram.com/atrab_aromatics",
    facebookUrl: "https://facebook.com",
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
        return { ...DEFAULT_SITE_CONTENT, ...JSON.parse(saved) };
      }
    } catch (e) {
      console.warn("Could not load site content from local storage:", e);
    }
    return DEFAULT_SITE_CONTENT;
  });

  const [productsList, setProductsList] = useState(() => {
    try {
      const saved = localStorage.getItem("atrab_custom_products");
      return saved ? JSON.parse(saved) : PRODUCTS;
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

        // Fetch each section from dedicated collections (fallback to site_content)
        for (const sec of sections) {
          // 1. Try separate collection (e.g. /header/content)
          let docSnap = await getDoc(doc(db, sec, "content"));
          if (!docSnap.exists()) {
            // 2. Fallback to site_content/{sec}
            docSnap = await getDoc(doc(db, "site_content", sec));
          }

          if (docSnap.exists()) {
            const data = docSnap.data();
            updates[sec] = sec === "categories" && data.items ? data.items : data;
            hasAnyUpdate = true;
          }
        }

        if (isMounted && hasAnyUpdate) {
          setContent((prev) => {
            const merged = { ...prev, ...updates };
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
          const remoteProds = productsSnap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
          }));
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
        setContent((prev) => ({ ...prev, ...e.detail }));
      }
    };

    const handleProductsSync = (e) => {
      if (e.detail) {
        setProductsList(e.detail);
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

    // Persist to Cloud Firestore: both dedicated collection and site_content
    try {
      const dataToSave = sanitizeForFirestore(
        Array.isArray(updated[sectionKey])
          ? { items: updated[sectionKey] }
          : updated[sectionKey]
      );

      await setDoc(doc(db, sectionKey, "content"), dataToSave, { merge: true });
      await setDoc(doc(db, "site_content", sectionKey), dataToSave, { merge: true });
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

    // 2. Dual-save to site_content
    batch.set(doc(db, "site_content", "header"), header, { merge: true });
    batch.set(doc(db, "site_content", "hero"), hero, { merge: true });
    batch.set(doc(db, "site_content", "about"), about, { merge: true });
    batch.set(doc(db, "site_content", "contact"), contact, { merge: true });
    batch.set(doc(db, "site_content", "footer"), footer, { merge: true });
    batch.set(doc(db, "site_content", "categories"), { items: categories }, { merge: true });

    // 3. Products collection (each flacon as document)
    if (Array.isArray(prods)) {
      for (const prod of prods) {
        if (prod && prod.id) {
          batch.set(doc(db, "products", String(prod.id)), sanitizeForFirestore(prod), { merge: true });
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

  const resetSectionToDefault = async (sectionKey) => {
    if (DEFAULT_SITE_CONTENT[sectionKey]) {
      await updateSection(sectionKey, DEFAULT_SITE_CONTENT[sectionKey]);
    }
  };

  return (
    <SiteContentContext.Provider
      value={{
        content,
        productsList,
        setProductsList,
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
      productsList: PRODUCTS,
      setProductsList: () => {},
      updateSection: () => {},
      saveAllToFirebase: () => {},
      resetSectionToDefault: () => {},
    };
  }
  return ctx;
}
