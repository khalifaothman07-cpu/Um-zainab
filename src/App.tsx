import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router";
import { useEffect } from "react";
import { AudienceProvider, useAudience, useMode } from "./lib/audience";
import { InquiryProvider } from "./lib/inquiry";
import { OrderProvider } from "./lib/order";
import { AuthProvider, useAuth } from "./lib/auth";
import { AudienceChooser } from "./components/AudienceChooser";
import { SiteHeader } from "./components/SiteHeader";
import { SiteFooter } from "./components/SiteFooter";
import { InquiryBar } from "./components/WhatsAppButton";
import { Home } from "./pages/Home";
import { About } from "./pages/About";
import { Products } from "./pages/Products";
import { ProductPage } from "./pages/ProductPage";
import { Order } from "./pages/Order";
import { Account } from "./pages/Account";
import { MixedBox } from "./pages/MixedBox";
import { SpecSheet } from "./pages/SpecSheet";
import { TradeProvider } from "./lib/trade";
import { LanguageProvider, titleFor, useLang } from "./lib/i18n";
import { Wholesale } from "./pages/Wholesale";
import { Admin } from "./pages/Admin";
import { Policies } from "./pages/Policies";
import { NotFound } from "./pages/NotFound";
import { products } from "./data/site";
import { isPreview } from "./lib/env";

const pageTitles = {
  individual: {
    "/": "Dessora | Fresh Desserts in Bahrain",
    "/products": "Menu | Dessora",
    "/order": "Your Order | Dessora",
  },
  business: {
    "/": "Dessora | Wholesale Desserts in Bahrain",
    "/products": "Products | Dessora",
  },
  shared: {
    "/about": "About | Dessora",
    "/wholesale": "Wholesale Inquiry | Dessora",
    "/policies": "Privacy, Terms & Refunds | Dessora",
    "/account": "Your Account | Dessora",
    "/mixed-box": "Mixed Box | Dessora",
    "/spec-sheet": "Spec Sheet | Dessora",
    "/admin": "Dashboard | Dessora",
  },
} as const;

function ScrollAndTitleManager() {
  const location = useLocation();
  const mode = useMode();
  const { audience } = useAudience();
  const { lang } = useLang();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    const path = location.pathname;
    const product = path.startsWith("/products/") ? products.find((p) => `/products/${p.slug}` === path) : undefined;
    const titles: Record<string, string> = { ...pageTitles.shared, ...pageTitles[mode] };
    const title = !audience
      ? "Dessora | Desserts in Bahrain"
      : product
        ? `${product.name} | Dessora`
        : (titles[path] ?? "Dessora | The Aura of Desserts");
    document.title = titleFor(title, lang);
  }, [location.pathname, mode, audience, lang]);
  return null;
}

// Pages that open directly, without the "who are you ordering for" start page.
const ungatedPaths = ["/admin", "/policies", "/account", "/spec-sheet"];

// A signed-in customer sees the site for their account type.
function AccountAudienceSync() {
  const { profile } = useAuth();
  const { setAudience } = useAudience();
  const id = profile?.id;
  const type = profile?.account_type;
  useEffect(() => {
    if (id && type) setAudience(type);
    // only when a different account signs in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return null;
}

function PreviewBanner() {
  const navigate = useNavigate();
  const location = useLocation();
  if (!isPreview) return null;
  const onAdmin = location.pathname === "/admin";
  return (
    <p className="preview-banner">
      <span>Preview only. Prices are samples, and orders you place here aren't saved or sent anywhere.</span>{" "}
      <button type="button" className="preview-banner-link" onClick={() => navigate(onAdmin ? "/" : "/admin")}>
        {onAdmin ? "Back to the site" : "See the admin view"}
      </button>
    </p>
  );
}

function Shell() {
  const location = useLocation();
  const { audience } = useAudience();
  const mode = useMode();
  const isAdmin = location.pathname === "/admin";

  if (!audience && !ungatedPaths.includes(location.pathname)) {
    return (
      <>
        <ScrollAndTitleManager />
        <PreviewBanner />
        <AudienceChooser />
      </>
    );
  }

  return (
    <>
      <ScrollAndTitleManager />
      <PreviewBanner />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {!isAdmin && <SiteHeader />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:slug" element={<ProductPage />} />
        <Route path="/order" element={mode === "individual" ? <Order /> : <Navigate to="/wholesale" replace />} />
        <Route path="/about" element={<About />} />
        <Route path="/wholesale" element={<Wholesale />} />
        <Route path="/policies" element={<Policies />} />
        <Route path="/account" element={<Account />} />
        <Route path="/mixed-box" element={<MixedBox />} />
        <Route path="/spec-sheet" element={<SpecSheet />} />
        <Route path="/admin" element={<Admin />} />
        {/* Old consumer-site URLs, kept so existing links and bookmarks still land somewhere useful */}
        <Route path="/menu/*" element={<Navigate to="/products" replace />} />
        <Route path="/occasions" element={<Navigate to="/products" replace />} />
        <Route path="/contact" element={<Navigate to={mode === "individual" ? "/order" : "/wholesale"} replace />} />
        <Route path="/cart" element={<Navigate to={mode === "individual" ? "/order" : "/wholesale"} replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!isAdmin && <SiteFooter />}
      {!isAdmin && <InquiryBar />}
    </>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AudienceProvider>
        <AuthProvider>
          <TradeProvider>
            <InquiryProvider>
              <OrderProvider>
                <AccountAudienceSync />
                <Shell />
              </OrderProvider>
            </InquiryProvider>
          </TradeProvider>
        </AuthProvider>
      </AudienceProvider>
    </LanguageProvider>
  );
}
