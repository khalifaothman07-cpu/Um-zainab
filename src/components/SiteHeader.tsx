import { Link, NavLink } from "react-router";
import { useEffect, useRef, useState } from "react";
import { navigationFor } from "../data/site";
import { useMode } from "../lib/audience";
import { useInquiry } from "../lib/inquiry";
import { useOrder } from "../lib/order";
import { useAuth } from "../lib/auth";
import { AudienceSwitch } from "./AudienceChooser";
import { Logo } from "./Logo";
import { LanguageSwitch } from "../lib/i18n";

function AccountLink() {
  const { session } = useAuth();
  return (
    <NavLink to="/account" className="inquiry-link account-link" aria-label={session ? "Your account" : "Sign in"}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      {session ? <span className="account-dot" aria-hidden="true" /> : null}
    </NavLink>
  );
}

// Only admin accounts see this; it opens the order dashboard.
function DashboardLink({ onClick }: { onClick?: () => void }) {
  const { isAdminAccount } = useAuth();
  if (!isAdminAccount) return null;
  return (
    <NavLink to="/admin" className="header-dashboard" onClick={onClick} aria-label="Order dashboard">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
        <rect x="13" y="4" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
        <rect x="4" y="13" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
        <rect x="13" y="13" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      <span>Dashboard</span>
    </NavLink>
  );
}

function OrderLink() {
  const { lines } = useOrder();
  return (
    <NavLink to="/order" className="inquiry-link" aria-label={`Your order, ${lines.length} items`}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 8h14l-1.2 12H6.2z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 8a3 3 0 0 1 6 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      {lines.length > 0 ? <span className="inquiry-badge">{lines.length}</span> : null}
    </NavLink>
  );
}

function InquiryLink() {
  const { selected } = useInquiry();
  return (
    <NavLink
      to="/wholesale"
      className="inquiry-link"
      aria-label={`Trade inquiry, ${selected.length} products shortlisted`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6 3h9l4 4v14H6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 11h7M9 15h7M9 7h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
      {selected.length > 0 ? <span className="inquiry-badge">{selected.length}</span> : null}
    </NavLink>
  );
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [menuTop, setMenuTop] = useState<number | undefined>(undefined);
  const mode = useMode();
  const navigation = navigationFor[mode];

  // The phone menu opens right under the header, wherever the header sits.
  useEffect(() => {
    if (!menuOpen) return;
    const place = () => setMenuTop(Math.max(0, headerRef.current?.getBoundingClientRect().bottom ?? 0));
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    };
  }, [menuOpen]);

  useEffect(() => {
    document.body.classList.toggle("menu-open", menuOpen);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("menu-open");
    };
  }, [menuOpen]);

  return (
    <header className="site-header" ref={headerRef}>
      <div className="header-inner section-shell">
        <NavLink className="brand" to="/" aria-label="Dessora home" onClick={() => setMenuOpen(false)}>
          <Logo />
        </NavLink>

        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <NavLink to={item.href} key={item.href} end={item.href === "/"}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <AudienceSwitch onSwitch={() => setMenuOpen(false)} />
        <LanguageSwitch />

        {mode === "individual" ? (
          <Link className="button button-primary header-cta" to="/order">
            Place order
          </Link>
        ) : (
          <Link className="button button-primary header-cta" to="/wholesale">
            Send an inquiry
          </Link>
        )}

        <DashboardLink />
        <AccountLink />

        {mode === "individual" ? <OrderLink /> : <InquiryLink />}

        <button
          className="menu-toggle"
          ref={menuButtonRef}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setMenuOpen((current) => !current)}
        >
          <span />
          <span />
        </button>
      </div>

      <div
        className={`mobile-menu ${menuOpen ? "is-open" : ""}`}
        id="mobile-navigation"
        aria-hidden={!menuOpen}
        style={menuTop !== undefined ? { top: menuTop } : undefined}
      >
        <nav aria-label="Mobile navigation">
          {navigation.map((item) => (
            <NavLink
              to={item.href}
              key={item.href}
              end={item.href === "/"}
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <NavLink
          className="mobile-account"
          to="/account"
          tabIndex={menuOpen ? 0 : -1}
          onClick={() => setMenuOpen(false)}
        >
          Your account
        </NavLink>
        <div className="mobile-switch">
          <p>Shopping for</p>
          <AudienceSwitch onSwitch={() => setMenuOpen(false)} />
        </div>
      </div>
    </header>
  );
}
