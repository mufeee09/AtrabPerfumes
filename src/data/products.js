export const PRODUCTS = [
  {
    id: "midnight-rose",
    name: "Midnight Rose",
    tagline: "Extrait de Parfum",
    description: "A seductive, opulent tapestry of Bulgarian dark damask rose, velvety Madagascar vanilla, and whispered smoky amber.",
    family: "Floral Amber / Gourmand Oriental",
    concentration: "30% Extrait de Parfum",
    longevity: "12+ Hours (Beast Mode)",
    sillage: "Heavy & Intoxicating",
    images: [
      "/images/641460.webp",
      "/images/pexels-valeriya-965993-transformed.webp",
      "/images/pexels-valeriya-2-transformed.webp"
    ],
    notes: {
      top: ["Turkish Damask Rose", "Crushed Saffron", "Italian Bergamot"],
      heart: ["Dark Rose Absolute", "Smoked Incense", "Raw Cacao"],
      base: ["Bourbon Vanilla", "Golden Amberwood", "Earthy Patchouli"]
    },
    volumeOptions: [
      { label: "30ml", price: 129, popular: false },
      { label: "50ml", price: 199, popular: true },
      { label: "100ml", price: 349, popular: false }
    ],
    badge: "Bestseller"
  },
  {
    id: "ocean-breeze",
    name: "Ocean Breeze",
    tagline: "Pure Parfum Intense",
    description: "An invigorating collision of Mediterranean sea spray, sun-drenched Italian citrus, and sun-bleached driftwood.",
    family: "Fresh Aquatic / Citrus Marine",
    concentration: "25% Pure Parfum",
    longevity: "9+ Hours",
    sillage: "Radiating & Crisp",
    images: [
      "/images/OIP.webp",
      "/images/pexels-valeriya-2-transformed.webp",
      "/images/641460.webp"
    ],
    notes: {
      top: ["Sicilian Lemon", "Sea Salt Mist", "Crisp Marine Accord"],
      heart: ["Wild Rosemary", "Aquatic Jasmine", "Orange Blossom"],
      base: ["White Cedarwood", "Grey Ambergris", "Mineral Musk"]
    },
    volumeOptions: [
      { label: "30ml", price: 89, popular: false },
      { label: "50ml", price: 149, popular: true },
      { label: "100ml", price: 269, popular: false }
    ],
    badge: "Summer Signature"
  },
  {
    id: "amber-noir",
    name: "Amber Noir",
    tagline: "Artisanal Reserve",
    description: "Deep resinous Baltic amber swirled with golden labdanum, rare oud accords, and honeyed frankincense.",
    family: "Woody Amber / Royal Oriental",
    concentration: "32% Artisanal Extrait",
    longevity: "14+ Hours",
    sillage: "Enveloping & Regal",
    images: [
      "/images/pexels-valeriya-965993-transformed.webp",
      "/images/pexels-karola-g-5-transformed.webp",
      "/images/pexels-xanainai-4-transformed.webp"
    ],
    notes: {
      top: ["Spiced Cardamom", "Ceylon Cinnamon", "Davana Essence"],
      heart: ["Warm Baltic Amber", "Guaiac Wood", "Honeyed Myrrh"],
      base: ["Royal Sandalwood", "Cashmeran Suede", "Roasted Tonka Bean"]
    },
    volumeOptions: [
      { label: "30ml", price: 119, popular: false },
      { label: "50ml", price: 179, popular: true },
      { label: "100ml", price: 319, popular: false }
    ],
    badge: "Connoisseur's Choice"
  },
  {
    id: "santal-imperial",
    name: "Santal Impérial",
    tagline: "Bespoke Heritage Edition",
    description: "Creamy Mysore sandalwood embraced by soft cardamom pods, Florentine iris, and an exquisite velvet finish.",
    family: "Woody Floral Musk",
    concentration: "28% Extrait de Parfum",
    longevity: "11+ Hours",
    sillage: "Sophisticated & Velvet",
    images: [
      "/images/pexels-xanainai-4-transformed.webp",
      "/images/pexels-valeriya-3-transformed.webp",
      "/images/641460.webp"
    ],
    notes: {
      top: ["Green Cardamom", "Violet Leaf", "Egyptian Papyrus"],
      heart: ["Florentine Iris", "Atlas Cedarwood", "Smooth Leather"],
      base: ["Mysore Sandalwood", "Warm Iso E Super", "White Amber"]
    },
    volumeOptions: [
      { label: "30ml", price: 139, popular: false },
      { label: "50ml", price: 219, popular: true },
      { label: "100ml", price: 389, popular: false }
    ],
    badge: "Exclusive Release"
  },
  {
    id: "dehn-al-oudh-royal",
    name: "Dehn Al Oudh Royal",
    tagline: "Artisanal Pure Oud Reserve",
    description: "A regal distillation of 25-year aged wild Assam agarwood, enriched with smoky Cambodian nuances and warm leather accords.",
    family: "Woody Amber / Pure Oud",
    concentration: "35% Pure Extrait Concentré",
    longevity: "16+ Hours",
    sillage: "Imperial & Magnetic",
    images: [
      "/images/pexels-karola-g-5-transformed.webp",
      "/images/pexels-valeriya-965993-transformed.webp",
      "/images/641460.webp"
    ],
    notes: {
      top: ["Aged Assam Agarwood", "Smoked Saffron", "Nutmeg"],
      heart: ["Cambodian Oud Heart", "Smoked Leather", "Labdanum"],
      base: ["Royal Ambergris", "Black Musk", "Oakmoss Absolute"]
    },
    volumeOptions: [
      { label: "30ml", price: 189, popular: false },
      { label: "50ml", price: 289, popular: true },
      { label: "100ml", price: 499, popular: false }
    ],
    badge: "Master Reserve"
  },
  {
    id: "velvet-iris",
    name: "Velvet Iris",
    tagline: "Maison Privée Edition",
    description: "An aristocratic cloud of Florentine orris root, velvety peach skin, and sensual spun Madagascar vanilla.",
    family: "Floral Amber / Powdery Musk",
    concentration: "26% Extrait de Parfum",
    longevity: "10+ Hours",
    sillage: "Silken & Alluring",
    images: [
      "/images/pexels-valeriya-3-transformed.webp",
      "/images/pexels-valeriya-2-transformed.webp",
      "/images/1000211810-removebg-preview.webp"
    ],
    notes: {
      top: ["Italian Neroli", "White Peach", "Pink Pepper"],
      heart: ["Florentine Orris Butter", "Grasse Rose", "Heliotrope"],
      base: ["Madagascar Vanilla", "White Musk", "Cedarwood"]
    },
    volumeOptions: [
      { label: "30ml", price: 109, popular: false },
      { label: "50ml", price: 169, popular: true },
      { label: "100ml", price: 299, popular: false }
    ],
    badge: "Haute Creation"
  },
  {
    id: "golden-saffron",
    name: "Golden Saffron",
    tagline: "Solstice Extrait",
    description: "Vibrant Kashmiri saffron strands steeped in golden citrus, smoky birch tar, and rich benzoin resins.",
    family: "Spicy Amber / Radiant Oriental",
    concentration: "30% Extrait de Parfum",
    longevity: "13+ Hours",
    sillage: "Warm & Enveloping",
    images: [
      "/images/OIP.webp",
      "/images/pexels-xanainai-4-transformed.webp",
      "/images/pexels-karola-g-5-transformed.webp"
    ],
    notes: {
      top: ["Kashmiri Saffron", "Blood Orange", "Cardamom Seed"],
      heart: ["Smoked Birch", "Taif Rose", "Roasted Coffee Blossom"],
      base: ["Golden Benzoin", "Patchouli Coeur", "Warm Amber"]
    },
    volumeOptions: [
      { label: "30ml", price: 129, popular: false },
      { label: "50ml", price: 199, popular: true },
      { label: "100ml", price: 349, popular: false }
    ],
    badge: "Artisanal Choice"
  }
];

export const GALLERY_CAROUSEL_IMAGES = [
  { id: 1, url: "/images/1000211810-removebg-preview.webp", title: "Atrab Emblem Flacon" },
  { id: 2, url: "/images/641460.webp", title: "Noir Reserve Flacon" },
  { id: 3, url: "/images/OIP.webp", title: "Gold Radiance Flacon" },
  { id: 4, url: "/images/pexels-karola-g-5-transformed.webp", title: "Botanical Essence Still" },
  { id: 5, url: "/images/pexels-valeriya-2-transformed.webp", title: "Pure Marine Reflection" },
  { id: 6, url: "/images/pexels-valeriya-3-transformed.webp", title: "Flora & Amber Still" },
  { id: 7, url: "/images/pexels-valeriya-965993-transformed.webp", title: "Midnight Rose Composition" },
  { id: 8, url: "/images/pexels-xanainai-4-transformed.webp", title: "Artisanal Shadow Play" },
];
