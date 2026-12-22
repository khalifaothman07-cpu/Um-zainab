import { Link } from "react-router-dom";
import { InquiryForm } from "../components/InquiryForm";
import { WhatsAppLink } from "../components/WhatsAppButton";
import { instagramDmUrl, whatsappNumberDisplay } from "../data/site";

const essentials = [
  {
    title: "Trade pricing",
    copy: "Pricing is quoted per account, based on the products you choose and your volumes.",
  },
  {
    title: "Delivered in Bahrain",
    copy: "We supply businesses across the Kingdom, with delivery days agreed in your quote.",
  },
  {
    title: "Try before you commit",
    copy: "Tick \"Send us a tasting box first\" and we'll arrange samples of the products you've picked.",
  },
  {
    title: "Custom requests",
    copy: "Custom flavours, event quantities and packaging can be discussed on request.",
  },
];

export function Wholesale() {
  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="section-shell">
          <p className="eyebrow">Wholesale inquiry</p>
          <h1>Let's talk supply.</h1>
          <p>
            Tell us about your business and what you'd like to stock. We'll reply
            with pricing, minimums and a delivery schedule. Prefer to chat? We're
            on WhatsApp at {whatsappNumberDisplay}.
          </p>
          <div className="button-row">
            <WhatsAppLink className="button button-light" label="Chat on WhatsApp" />
            <a className="text-link" href={instagramDmUrl} target="_blank" rel="noopener noreferrer">
              Message us on Instagram
            </a>
            <Link className="text-link" to="/spec-sheet">
              Product spec sheet
            </Link>
          </div>
        </div>
      </section>

      <section className="section-shell section-pad wholesale-layout">
        <InquiryForm />
        <aside className="essentials">
          {essentials.map((item) => (
            <article key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </article>
          ))}
        </aside>
      </section>
    </main>
  );
}
