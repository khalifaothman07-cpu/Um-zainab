import { Link } from "react-router-dom";
import { brand, defaultWhatsappMessage, instagramUrl, navigation, whatsappLink, whatsappNumberDisplay } from "../data/site";
import { Logo, Slogan } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-stripes" aria-hidden="true" />
      <div className="section-shell footer-grid">
        <div className="footer-brand">
          <Link to="/" aria-label="Dessora home">
            <Logo />
          </Link>
          <p>
            Ready-to-serve desserts for cafés, restaurants, hotels and businesses
            across Bahrain.
          </p>
        </div>
        <div className="footer-column">
          <h2>Explore</h2>
          <nav aria-label="Footer navigation">
            {navigation.map((item) => (
              <Link to={item.href} key={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="footer-column">
          <h2>Trade enquiries</h2>
          <a href={whatsappLink(defaultWhatsappMessage)} target="_blank" rel="noopener noreferrer">
            WhatsApp · {whatsappNumberDisplay}
          </a>
          <a href={instagramUrl} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
          <p>Supplying businesses within Bahrain</p>
        </div>
      </div>
      <div className="section-shell footer-slogan">
        <Slogan />
      </div>
      <div className="section-shell footer-bottom">
        <p>
          © {new Date().getFullYear()} {brand.name} · Est. {brand.established} · CR {brand.cr}
        </p>
        <Link to="/policies">Privacy, Terms &amp; Refunds</Link>
      </div>
    </footer>
  );
}
