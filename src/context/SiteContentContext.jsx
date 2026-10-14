import React, { createContext, useContext, useState, useEffect } from "react";
import { db } from "../firebase/config";
import { doc, getDoc, setDoc } from "firebase/firestore";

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

  // Sync content with Firestore
  useEffect(() => {
    let isMounted = true;
    async function fetchFromFirestore() {
      try {
        const sections = ["header", "hero", "about", "contact", "footer", "categories"];
        const updates = {};
        let hasAnyUpdate = false;

        for (const sec of sections) {
          const docRef = doc(db, "site_content", sec);
          const docSnap = await getDoc(docRef);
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
      } catch (err) {
        console.warn("Could not fetch remote site content:", err);
      }
    }

    fetchFromFirestore();

    const handleSync = (e) => {
      if (e.detail) {
        setContent((prev) => ({ ...prev, ...e.detail }));
      }
    };

    window.addEventListener("atrab_content_updated", handleSync);
    return () => {
      isMounted = false;
      window.removeEventListener("atrab_content_updated", handleSync);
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

    // Persist to Cloud Firestore
    try {
      const docRef = doc(db, "site_content", sectionKey);
      const dataToSave = Array.isArray(updated[sectionKey])
        ? { items: updated[sectionKey] }
        : updated[sectionKey];
      await setDoc(docRef, dataToSave, { merge: true });
    } catch (err) {
      console.warn(`Could not persist ${sectionKey} to Firestore:`, err);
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
        updateSection,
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
      updateSection: () => {},
      resetSectionToDefault: () => {},
    };
  }
  return ctx;
}
