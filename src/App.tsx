import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { InquiryProvider } from "./lib/inquiry";
import { SiteHeader } from "./components/SiteHeader";
import { SiteFooter } from "./components/SiteFooter";
import { InquiryBar } from "./components/WhatsAppButton";
import { Home } from "./pages/Home";
import { About } from "./pages/About";
import { Products } from "./pages/Products";
import { Wholesale } from "./pages/Wholesale";
import { Admin } from "./pages/Admin";
import { Policies } from "./pages/Policies";
import { NotFound } from "./pages/NotFound";

const pageTitles: Record<string, string> = {
  "/": "Dessora | Wholesale Desserts in Bahrain",
  "/products": "Products | Dessora",
  "/about": "About | Dessora",
  "/wholesale": "Wholesale Inquiry | Dessora",
  "/policies": "Privacy, Terms & Refunds | Dessora",
  "/admin": "Dashboard | Dessora",
};

function ScrollAndTitleManager() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = pageTitles[location.pathname] ?? "Dessora | The Aura of Desserts";
  }, [location.pathname]);
  return null;
}

export default function App() {
  const location = useLocation();
  const isAdmin = location.pathname === "/admin";

  return (
    <InquiryProvider>
      <ScrollAndTitleManager />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {!isAdmin && <SiteHeader />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/about" element={<About />} />
        <Route path="/wholesale" element={<Wholesale />} />
        <Route path="/policies" element={<Policies />} />
        <Route path="/admin" element={<Admin />} />
        {/* Old consumer-site URLs, kept so existing links and bookmarks still land somewhere useful */}
        <Route path="/menu/*" element={<Navigate to="/products" replace />} />
        <Route path="/occasions" element={<Navigate to="/products" replace />} />
        <Route path="/contact" element={<Navigate to="/wholesale" replace />} />
        <Route path="/cart" element={<Navigate to="/wholesale" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!isAdmin && <SiteFooter />}
      {!isAdmin && <InquiryBar />}
    </InquiryProvider>
  );
}
