# Atrab Aromatics (Modern Luxury Clone)

An ultra-luxury e-commerce & showcase web application crafted with **React 19**, **Vite 6**, **Tailwind CSS v4**, and **Framer Motion**, inspired by the visual elegance of **Cartier** and the olfactory depth of **Yusuf Bhai Fragrances**.

---

## 🌟 Highlights & Features

1. **Cartier & Yusuf Bhai Aesthetics**:
   - Master Olfactory Pyramid (Top, Heart, Base notes) with animated accordion breakdown.
   - Longevity & Sillage intensity indicators.
   - Dynamic 30ml / 50ml / 100ml flacon size switchers with synchronized pricing.
   - Generous luxury spacing, gold shimmer accents, laser divider lines, and dark emerald glassmorphism.

2. **Advanced Micro-Interactions & Animations**:
   - Concentric Essence Spinner preloader with percentage counter.
   - Interactive multi-image product flacon slideshow.
   - Canvas-confetti celebration on luxury acquisition.
   - Infinite carousel showcase with full-screen zoom lightbox modal.
   - Right-click protection with bespoke luxury toast alert.

3. **APIs & Integrations**:
   - **Razorpay Checkout SDK**: Seamless INR currency payment processing with test keys configured.
   - **EmailJS Concierge Form**: Real-time consultation inquiries with local storage 24h anti-spam rate limiting.
   - Direct WhatsApp, Instagram, Facebook, and Concierge phone lines.

4. **All-Screen Responsive**:
   - Pixel-perfect typography and fluid grid layouts tested from 320px mobile screens up to 4K ultra-wide displays.

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or yarn

### Installation & Launch
```bash
# Navigate to the project directory
cd /home/mufeed/Desktop/React/Perfume-New

# Run development server with Hot Module Replacement
npm run dev

# Or build for production
npm run build

# Preview production build locally
npm run preview
```

---

## 📁 Project Architecture
```
Perfume-New/
├── public/
│   ├── images/       # High-definition flacon photography & WebP assets
│   └── logos/        # Brand seals & insignia
├── src/
│   ├── components/
│   │   ├── Loader.jsx         # Concentric essence preloader
│   │   ├── Navbar.jsx         # Scrolled glass elevation & mobile drawer
│   │   ├── Hero.jsx           # Editorial headline & trust hallmarks
│   │   ├── About.jsx          # Artisanal heritage & 3D cards
│   │   ├── Products.jsx       # Category tabs & live query search
│   │   ├── ProductCard.jsx    # Olfactory pyramid, flacon switcher & confetti
│   │   ├── ImageCarousel.jsx  # Multi-view carousel & lightbox modal
│   │   ├── Contact.jsx        # Mumbai & Melvisharam boutique cards
│   │   ├── ContactForm.jsx    # EmailJS consultation form with rate limiter
│   │   └── Footer.jsx         # 4-column Cartier links, social pop & copyright
│   ├── data/
│   │   └── products.js        # Catalog schema with notes, volume & pricing
│   ├── utils/
│   │   └── razorpay.js        # Razorpay checkout handler
│   ├── App.jsx                # Root orchestrator & asset preloading
│   └── index.css              # Tailwind v4 theme tokens & luxury utilities
└── vite.config.js
```
