import { Link, useLocation } from "react-router";
import { whatsappLink, whatsappMessages } from "../data/site";
import { formatBD } from "../data/prices";
import { useMode } from "../lib/audience";
import { useInquiry } from "../lib/inquiry";
import { useOrder } from "../lib/order";

export function InquiryCta({ light = false, label = "Send an inquiry" }: { light?: boolean; label?: string }) {
  return (
    <Link className={`button ${light ? "button-light" : "button-primary"}`} to="/wholesale">
      {label} <span aria-hidden="true">→</span>
    </Link>
  );
}

export function OrderCta({ light = false, label = "Place order" }: { light?: boolean; label?: string }) {
  const { lines } = useOrder();
  return (
    <Link className={`button ${light ? "button-light" : "button-primary"}`} to={lines.length ? "/order" : "/products"}>
      {label} <span aria-hidden="true">→</span>
    </Link>
  );
}

/** The main call to action for whichever audience is browsing. */
export function PrimaryCta({ light = false }: { light?: boolean }) {
  return useMode() === "individual" ? <OrderCta light={light} /> : <InquiryCta light={light} />;
}

export function WhatsAppLink({
  className = "text-link",
  label = "Message us on WhatsApp",
}: {
  className?: string;
  label?: string;
}) {
  const mode = useMode();
  return (
    <a className={className} href={whatsappLink(whatsappMessages[mode])} target="_blank" rel="noopener noreferrer">
      {label} <span aria-hidden="true">↗</span>
    </a>
  );
}

// Floating bar: the shortlist (business) or the order so far (individual).
export function InquiryBar() {
  const mode = useMode();
  const { selected } = useInquiry();
  const { lines, subtotal, hasUnpriced } = useOrder();
  const { pathname } = useLocation();
  if (pathname === "/wholesale" || pathname === "/order") return null;

  if (mode === "individual") {
    const count = lines.length;
    return (
      <div className={`inquiry-bar ${count ? "has-items" : ""}`}>
        <Link to="/order">
          <span className="inquiry-bar-count" aria-hidden="true">
            {count}
          </span>
          <span>
            <small>
              {`${count} item${count === 1 ? "" : "s"}`}
              {subtotal > 0 ? ` · ${formatBD(subtotal)}${hasUnpriced ? "+" : ""}` : ""}
            </small>
            <strong>Place order</strong>
          </span>
        </Link>
      </div>
    );
  }

  return (
    <div className={`inquiry-bar ${selected.length ? "has-items" : ""}`}>
      <Link to="/wholesale">
        <span className="inquiry-bar-count" aria-hidden="true">
          {selected.length || "→"}
        </span>
        <span>
          <small>
            {selected.length
              ? `${selected.length} product${selected.length > 1 ? "s" : ""} shortlisted`
              : "Supplying your business?"}
          </small>
          <strong>Send an inquiry</strong>
        </span>
      </Link>
    </div>
  );
}
