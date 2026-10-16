import React, { useState, useEffect, useRef, lazy, Suspense } from "react";
import Loader from "./components/Loader";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Products from "./components/Products";
import ImageCarousel from "./components/ImageCarousel";
import Contact from "./components/Contact";
import ContactForm from "./components/ContactForm";
import Footer from "./components/Footer";
import AllProducts from "./components/AllProducts";
import ProductDetails from "./components/ProductDetails";
import Cart from "./components/Cart";
import LoginPage from "./components/account/LoginPage";
import RegisterPage from "./components/account/RegisterPage";
import ForgotPasswordPage from "./components/account/ForgotPasswordPage";
import AccountPage from "./components/account/AccountPage";
import { CartProvider, useCart } from "./context/CartContext";
import { CustomerAuthProvider, useCustomerAuth } from "./context/CustomerAuthContext";
import { SiteContentProvider, useSiteContent } from "./context/SiteContentContext";
import { triggerRazorpayCheckout } from "./utils/razorpay";
import { CLOUDINARY_DEFAULT_LOGO, CLOUDINARY_ASSETS } from "./utils/cloudinary";
import { Sparkles, CheckCircle2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

// Stealth Administrative Portal (Code-Split: never loaded on the public boutique)
const AdminPortal = lazy(() => import("./admin/AdminPortal"));

const checkIsAdminRoute = () => {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname.replace(/\/+$/, "");
  const hash = window.location.hash.replace(/\/+$/, "");
  return (
    path === "/secure/admin/panel" ||
    hash === "#/secure/admin/panel" ||
    hash === "#admin"
  );
};

function AppContent() {
  const { toastMessage, clearCart } = useCart();
  const [isAdmin, setIsAdmin] = useState(checkIsAdminRoute);
  const [loading, setLoading] = useState(!checkIsAdminRoute());
  const [loadProgress, setLoadProgress] = useState(0);
  const [footerFromColor, setFooterFromColor] = useState("#121214");

  // Navigation state: "home" | "all-products" | "product-details" | "cart" | "login" | "register" | "forgot" | "account"
  const [currentView, setCurrentView] = useState("home");
  const customer = useCustomerAuth();
  // Where to go after signing in, and why the customer was sent to sign in
  const [authReturn, setAuthReturn] = useState(null); // { view, product? }
  const [loginReason, setLoginReason] = useState("");
  const [verifyRequired, setVerifyRequired] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const { content, productsList } = useSiteContent();
  const customerHeaderLogo =
    (content?.header?.logo && content?.header?.logo !== "/logos/logo.png")
      ? content.header.logo
      : CLOUDINARY_DEFAULT_LOGO;
  // Always render the LIVE version of the selected flacon (history.state holds a
  // snapshot that may be stale after admin edits)
  const liveSelectedProduct = selectedProduct
    ? productsList.find((p) => p.id === selectedProduct.id) || selectedProduct
    : null;
  const selectedIsUnavailable = Boolean(liveSelectedProduct && liveSelectedProduct.active === false);

  // A flacon switched to Inactive in the admin is no longer viewable — send the customer to the collection
  useEffect(() => {
    if (currentView === "product-details" && selectedIsUnavailable) {
      window.history.replaceState({ page: "home" }, "", "#products");
      setCurrentView("home");
      setSelectedProduct(null);
      setTimeout(() => document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    }
  }, [currentView, selectedIsUnavailable]);
  const [previousView, setPreviousView] = useState("home");
  const mainRef = useRef(null);

  useEffect(() => {
    // Initial sync
    const handleRouteSync = (e) => {
      const isNowAdmin = checkIsAdminRoute();
      setIsAdmin(isNowAdmin);
      if (isNowAdmin) return;

      const page = e?.state?.page;
      const hash = window.location.hash;
      const authViews = { "#login": "login", "#register": "register", "#forgot-password": "forgot", "#account": "account" };
      if (page === "all-products" || hash === "#all-products") {
        setCurrentView("all-products");
      } else if (authViews[hash] || ["login", "register", "forgot", "account"].includes(page)) {
        setCurrentView(authViews[hash] || page);
      } else if (page === "cart" || hash === "#cart") {
        setCurrentView("cart");
      } else if (page === "product-details" && e?.state?.product) {
        setSelectedProduct(e.state.product);
        setCurrentView("product-details");
      } else {
        setCurrentView("home");
        if (window.location.hash === "#products") {
          setTimeout(() => {
            const el = document.getElementById("products");
            if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
          }, 80);
        }
      }
    };

    handleRouteSync();

    window.addEventListener("popstate", handleRouteSync);
    window.addEventListener("hashchange", handleRouteSync);
    return () => {
      window.removeEventListener("popstate", handleRouteSync);
      window.removeEventListener("hashchange", handleRouteSync);
    };
  }, []);

  useEffect(() => {
    const criticalImages = [
      CLOUDINARY_DEFAULT_LOGO,
      CLOUDINARY_ASSETS.products["1000211810-removebg-preview"],
      CLOUDINARY_ASSETS.products["641460"],
      CLOUDINARY_ASSETS.products["pexels-valeriya-2"],
      CLOUDINARY_ASSETS.products["pexels-valeriya-3"],
      CLOUDINARY_ASSETS.products["pexels-valeriya-965993"],
      CLOUDINARY_ASSETS.products["pexels-xanainai-4"],
      CLOUDINARY_ASSETS.products["pexels-karola-g-5"],
    ];

    let loadedCount = 0;
    const startTime = Date.now();
    const MIN_LOAD_TIME = 2000;

    criticalImages.forEach((src) => {
      const img = new Image();
      img.src = src;
      img.onload = img.onerror = () => {
        loadedCount += 1;
        const currentPct = Math.round((loadedCount / criticalImages.length) * 100);
        setLoadProgress(currentPct);

        if (loadedCount === criticalImages.length) {
          const elapsedTime = Date.now() - startTime;
          const remainingTime = Math.max(0, MIN_LOAD_TIME - elapsedTime);
          setTimeout(() => {
            setLoading(false);
          }, remainingTime);
        }
      };
    });

    const fallbackTimer = setTimeout(() => {
      setLoading(false);
    }, 4000);

    return () => clearTimeout(fallbackTimer);
  }, []);

  // Dynamically calculate footer starting gradient based on total direct sections inside main
  useEffect(() => {
    if (mainRef.current && currentView === "home") {
      const sections = mainRef.current.querySelectorAll(":scope > section");
      const count = sections.length;
      setFooterFromColor(count % 2 === 1 ? "#121214" : "#2c2d32");
    }
  }, [loading, currentView]);

  // Navigation handlers
  // Category chosen on the home collection, carried into "All products" (More Products button)
  const [allProductsFilter, setAllProductsFilter] = useState("all");
  const handleViewAllProducts = (filter) => {
    if (typeof filter === "string") setAllProductsFilter(filter);
    setPreviousView("home");
    window.history.pushState({ page: "all-products" }, "", "#all-products");
    setCurrentView("all-products");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
    setPreviousView(currentView === "cart" ? previousView : currentView);
    window.history.pushState(
      { page: "product-details", product },
      "",
      `#product-${product.id}`
    );
    setCurrentView("product-details");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleOpenCart = () => {
    setPreviousView(currentView);
    window.history.pushState({ page: "cart" }, "", "#cart");
    setCurrentView("cart");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleBackFromProductDetails = () => {
    if (previousView === "all-products") {
      window.history.pushState({ page: "all-products" }, "", "#all-products");
      setCurrentView("all-products");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      window.history.pushState({ page: "home" }, "", "#products");
      setCurrentView("home");
      setTimeout(() => {
        const el = document.getElementById("products");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  };

  const handleBackFromCart = () => {
    if (previousView === "all-products") {
      window.history.pushState({ page: "all-products" }, "", "#all-products");
      setCurrentView("all-products");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (previousView === "product-details" && selectedProduct) {
      window.history.pushState(
        { page: "product-details", product: selectedProduct },
        "",
        `#product-${selectedProduct.id}`
      );
      setCurrentView("product-details");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else {
      window.history.pushState({ page: "home" }, "", "#products");
      setCurrentView("home");
      setTimeout(() => {
        const el = document.getElementById("products");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    }
  };

  /* ---------------- Customer account navigation ---------------- */
  const AUTH_HASH = { login: "#login", register: "#register", forgot: "#forgot-password", account: "#account" };
  const goToAuthView = (view, { replace = false } = {}) => {
    const fn = replace ? "replaceState" : "pushState";
    window.history[fn]({ page: view }, "", AUTH_HASH[view]);
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // Remember the page the customer came from so "Back" and post-login return there
  const rememberReturn = () => {
    if (["login", "register", "forgot", "account"].includes(currentView)) return;
    setAuthReturn({ view: currentView, product: selectedProduct });
  };

  const openLogin = (reason = "") => {
    rememberReturn();
    setLoginReason(reason);
    goToAuthView("login");
  };

  const openAccount = () => {
    rememberReturn();
    setVerifyRequired(false);
    goToAuthView(customer.isSignedIn ? "account" : "login");
  };

  // Return to the page the customer was on before the account screens
  const returnFromAuth = () => {
    const back = authReturn;
    setAuthReturn(null);
    setLoginReason("");
    setVerifyRequired(false);
    if (back?.view === "cart") return handleOpenCartFrom("home");
    if (back?.view === "all-products") return handleViewAllProducts();
    if (back?.view === "product-details" && back.product) {
      setSelectedProduct(back.product);
      window.history.pushState({ page: "product-details", product: back.product }, "", `#product-${back.product.id}`);
      setCurrentView("product-details");
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    handleBackToCollection();
  };

  const handleOpenCartFrom = (from) => {
    setPreviousView(from);
    window.history.pushState({ page: "cart" }, "", "#cart");
    setCurrentView("cart");
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // #account while signed out → sign in first, then come back to the account page
  useEffect(() => {
    if (currentView === "account" && customer.status === "signedOut") {
      setAuthReturn((r) => r || { view: "home" });
      setLoginReason("Please sign in to view your account.");
      goToAuthView("login", { replace: true });
    }
  }, [currentView, customer.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleBackToCollection = () => {
    window.history.pushState({ page: "home" }, "", "#products");
    setCurrentView("home");
    setTimeout(() => {
      const el = document.getElementById("products");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  };

  // Universal checkout trigger (single product or full bag)
  // Ordering requires a signed-in customer with a verified email.
  const handleCheckout = ({ items, totalAmount, description }) => {
    if (customer.status === "loading") return;
    if (!customer.isSignedIn) {
      openLogin("Please sign in or create an account to complete your purchase.");
      return;
    }
    if (!customer.emailVerified) {
      rememberReturn();
      setVerifyRequired(true);
      goToAuthView("account");
      return;
    }
    triggerRazorpayCheckout({
      items,
      totalAmount,
      description,
      image: customerHeaderLogo,
      customer: {
        uid: customer.user?.uid,
        name: customer.profile?.name || customer.user?.displayName || "",
        email: customer.user?.email || "",
        phone: customer.profile?.phone || "",
      },
      onSuccess: () => {
        clearCart();
        handleBackToCollection();
      },
    });
  };

  const handleExitAdmin = () => {
    window.history.pushState({ page: "home" }, "", "/#products");
    setIsAdmin(false);
    setCurrentView("home");
    setTimeout(() => {
      const el = document.getElementById("products");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  if (isAdmin) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#141416] flex flex-col items-center justify-center text-amber-200">
            <div className="flex items-center gap-3 font-serif tracking-widest text-xs sm:text-sm">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping"></div>
              <span>ACCESSING ADMINISTRATIVE SECURE TERMINAL...</span>
            </div>
          </div>
        }
      >
        <AdminPortal onExitToStore={handleExitAdmin} />
      </Suspense>
    );
  }

  return (
    <>
      {loading && <Loader progress={loadProgress} />}

      <div
        className={`min-h-screen bg-[#2c2d32] text-atrab-cream font-sans selection:bg-atrab-gold selection:text-atrab-black transition-opacity duration-1000 ${
          loading ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        {/* Floating Cart Toast Feedback — wrapper centres it; motion only animates the inner card */}
        <div className="fixed inset-x-0 top-[76px] sm:top-24 z-[9999] flex justify-center px-4 pointer-events-none">
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                key="cart-toast"
                initial={{ opacity: 0, y: -24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.97 }}
                transition={{ duration: 0.3 }}
                className="pointer-events-auto w-full max-w-md sm:w-auto pl-3.5 pr-2 py-2 sm:pl-5 rounded-2xl sm:rounded-full bg-black/90 backdrop-blur-xl border border-amber-300/40 text-amber-100 shadow-[0_10px_35px_rgba(0,0,0,0.8)] flex items-center gap-3 cursor-pointer"
                onClick={handleOpenCart}
                role="status"
              >
                <CheckCircle2 className="w-[18px] h-[18px] text-emerald-400 shrink-0" />
                <span className="flex-1 min-w-0 text-[13px] sm:text-sm font-medium leading-snug line-clamp-2">
                  {toastMessage}
                </span>
                <span className="shrink-0 inline-flex items-center h-8 px-3 rounded-full bg-amber-300/15 border border-amber-300/30 text-[10px] sm:text-[11px] text-amber-200 font-semibold uppercase tracking-wider whitespace-nowrap">
                  View Bag
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {currentView === "home" && (
          <>
            <Navbar onOpenCart={handleOpenCart} onOpenAccount={openAccount} onOpenLogin={() => openLogin()} />

            <main ref={mainRef}>
              <Hero />
              <About />
              <Products
                onSelectProduct={handleSelectProduct}
                onViewAll={handleViewAllProducts}
              />
              {/* <ImageCarousel /> */}
              <section id="contact" className="py-16 sm:py-24 lg:py-32 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
                <Contact />
                <ContactForm />
              </section>
            </main>

            <Footer fromColor={footerFromColor} />
          </>
        )}

        {currentView === "all-products" && (
          <AllProducts
            initialFilter={allProductsFilter}
            onBack={handleBackToCollection}
            onSelectProduct={handleSelectProduct}
            onOpenCart={handleOpenCart}
          />
        )}

        {currentView === "product-details" && liveSelectedProduct && !selectedIsUnavailable && (
          <ProductDetails
            product={liveSelectedProduct}
            onBack={handleBackFromProductDetails}
            onOpenCart={handleOpenCart}
            onBuyNow={handleCheckout}
          />
        )}

        {currentView === "cart" && (
          <Cart
            onBack={handleBackFromCart}
            onCheckout={handleCheckout}
          />
        )}

        {currentView === "login" && (
          <LoginPage
            reason={loginReason}
            onBack={returnFromAuth}
            onSuccess={() => (authReturn ? returnFromAuth() : goToAuthView("account", { replace: true }))}
            onGoRegister={() => goToAuthView("register")}
            onGoForgot={() => goToAuthView("forgot")}
          />
        )}

        {currentView === "register" && (
          <RegisterPage
            onBack={returnFromAuth}
            onGoLogin={() => goToAuthView("login")}
            onContinue={returnFromAuth}
            onGoAccount={() => goToAuthView("account")}
          />
        )}

        {currentView === "forgot" && <ForgotPasswordPage onBack={returnFromAuth} onGoLogin={() => goToAuthView("login")} />}

        {currentView === "account" && customer.status !== "signedOut" && (
          <AccountPage
            onBack={returnFromAuth}
            verifyRequired={verifyRequired}
            onSignOut={async () => {
              // leave the account page first, then end the session
              setAuthReturn(null);
              handleBackToCollection();
              await customer.logout();
            }}
          />
        )}
      </div>
    </>
  );
}

export default function App() {
  return (
    <SiteContentProvider>
      <CustomerAuthProvider>
        <CartProvider>
          <AppContent />
        </CartProvider>
      </CustomerAuthProvider>
    </SiteContentProvider>
  );
}
