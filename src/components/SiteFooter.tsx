import { Link } from "react-router";
import {
  brand,
  instagramDmUrl,
  instagramHandle,
  instagramUrl,
  navigationFor,
  whatsappLink,
  whatsappMessages,
  whatsappNumberDisplay,
} from "../data/site";
import { useMode } from "../lib/audience";
import { Logo, Slogan } from "./Logo";

export function SiteFooter() {
  const mode = useMode();
  const navigation = navigationFor[mode];
  return (
    <footer className="site-footer">
      <div className="footer-stripes" aria-hidden="true" />
      <div className="section-shell footer-grid">
        <div className="footer-brand">
          <Link to="/" aria-label="Dessora home">
            <Logo />
          </Link>
          <p>
            {mode === "individual"
              ? "Fresh cookies, brownies, cheesecakes and more, made to order in Bahrain."
              : "Ready-to-serve desserts for cafés, restaurants, hotels and businesses across Bahrain."}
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
          <h2>{mode === "individual" ? "Orders" : "Trade enquiries"}</h2>
          <a href={whatsappLink(whatsappMessages[mode])} target="_blank" rel="noopener noreferrer">
            WhatsApp · {whatsappNumberDisplay}
          </a>
          <a href={instagramUrl} target="_blank" rel="noopener noreferrer">
            Instagram · @{instagramHandle}
          </a>
          <a href={instagramDmUrl} target="_blank" rel="noopener noreferrer">
            Message us on Instagram
          </a>
          <p>{mode === "individual" ? "Pickup and delivery within Bahrain" : "Supplying businesses within Bahrain"}</p>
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
