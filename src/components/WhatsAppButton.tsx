import { Link, useLocation } from "react-router-dom";
import { defaultWhatsappMessage, whatsappLink } from "../data/site";
import { useInquiry } from "../lib/inquiry";

export function InquiryCta({ light = false, label = "Request trade pricing" }: { light?: boolean; label?: string }) {
  return (
    <Link className={`button ${light ? "button-light" : "button-primary"}`} to="/wholesale">
      {label} <span aria-hidden="true">→</span>
    </Link>
  );
}

export function WhatsAppLink({ className = "text-link", label = "Message us on WhatsApp" }: { className?: string; label?: string }) {
  return (
    <a className={className} href={whatsappLink(defaultWhatsappMessage)} target="_blank" rel="noopener noreferrer">
      {label} <span aria-hidden="true">↗</span>
    </a>
  );
}

// Floating bar: shows the shortlist count while browsing, and a plain
// wholesale CTA on small screens otherwise.
export function InquiryBar() {
  const { selected } = useInquiry();
  const { pathname } = useLocation();
  if (pathname === "/wholesale") return null;

  return (
    <div className={`inquiry-bar ${selected.length ? "has-items" : ""}`}>
      <Link to="/wholesale">
        <span className="inquiry-bar-count" aria-hidden="true">
          {selected.length || "→"}
        </span>
        <span>
          <small>{selected.length ? `${selected.length} product${selected.length > 1 ? "s" : ""} shortlisted` : "Supplying your business?"}</small>
          <strong>Request trade pricing</strong>
        </span>
      </Link>
    </div>
  );
}
