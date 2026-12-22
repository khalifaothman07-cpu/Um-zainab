import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useInquiry } from "../lib/inquiry";
import { isPreview } from "../lib/env";
import { useAuth } from "../lib/auth";
import { businessTypes, products, whatsappLink } from "../data/site";

type Details = {
  business_name: string;
  contact_name: string;
  phone: string;
  email: string;
  business_type: string;
  location: string;
  volume: string;
  start_date: string;
  notes: string;
};

const initialDetails: Details = {
  business_name: "",
  contact_name: "",
  phone: "",
  email: "",
  business_type: businessTypes[0],
  location: "",
  volume: "",
  start_date: "",
  notes: "",
};

export function InquiryForm() {
  const { selected, toggle, clear } = useInquiry();
  const [details, setDetails] = useState<Details>(initialDetails);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [saveFailed, setSaveFailed] = useState(false);
  const [whatsappHref, setWhatsappHref] = useState<string | null>(null);
  const { available, session, profile, saveProfile } = useAuth();
  const [saveToAccount, setSaveToAccount] = useState(true);

  const prefilled = useRef(false);
  useEffect(() => {
    if (!profile || prefilled.current) return;
    prefilled.current = true;
    setDetails((d) => ({
      ...d,
      business_name: d.business_name || profile.business_name || "",
      contact_name: d.contact_name || profile.full_name || "",
      phone: d.phone || profile.phone || "",
      email: d.email || profile.email || "",
      business_type: profile.business_type || d.business_type,
      location: d.location || profile.location || "",
    }));
  }, [profile]);

  function update<K extends keyof Details>(key: K, value: Details[K]) {
    setDetails((current) => ({ ...current, [key]: value }));
  }

  const selectedNames = products.filter((p) => selected.includes(p.slug)).map((p) => p.name);

  function buildMessage(): string {
    return [
      // Business-inquiry WhatsApp message (individual orders use their own, in Order.tsx).
      "Hello Dessora, new wholesale inquiry from the website:",
      "",
      `Business: ${details.business_name} (${details.business_type})`,
      `Contact: ${details.contact_name}`,
      `Phone: ${details.phone}`,
      details.email ? `Email: ${details.email}` : null,
      details.location ? `Location: ${details.location}` : null,
      "",
      `Products: ${selectedNames.length ? selectedNames.join(", ") : "Open to recommendations"}`,
      details.volume ? `Estimated volume: ${details.volume}` : null,
      details.start_date ? `Ideal start date: ${details.start_date}` : null,
      details.notes ? `Notes: ${details.notes}` : null,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("submitting");
    const message = buildMessage();

    if (session && saveToAccount) {
      void saveProfile({
        account_type: "business",
        business_name: details.business_name || null,
        full_name: details.contact_name || null,
        phone: details.phone || null,
        email: details.email || profile?.email || null,
        business_type: details.business_type,
        location: details.location || null,
      });
    }

    // Trade inquiries reuse the existing `orders` table so they appear in the
    // admin dashboard. Payment and delivery are settled in the quote, so those
    // required columns carry neutral defaults; everything specific to the
    // inquiry lives in `occasion` (type tag) and `notes`.
    let failed = false;
    if (!isPreview) try {
      const { error } = await supabase.from("orders").insert({
        customer_name: `${details.contact_name} · ${details.business_name}`,
        phone: details.phone,
        delivery_method: "delivery",
        delivery_address: details.location || null,
        order_type: "custom",
        items_requested: selectedNames.length ? selectedNames.join(", ") : "Open to recommendations",
        occasion: `Wholesale inquiry · ${details.business_type}`,
        needed_by: details.start_date || null,
        notes: [
          details.email ? `Email: ${details.email}` : null,
          details.volume ? `Volume: ${details.volume}` : null,
          details.notes || null,
        ]
          .filter(Boolean)
          .join("\n") || null,
        payment_method: "cash",
      });
      failed = Boolean(error);
    } catch {
      failed = true;
    }

    // A failed save shouldn't lose the lead: the WhatsApp hand-off carries the
    // full inquiry either way.
    setSaveFailed(failed);
    setWhatsappHref(whatsappLink(message));
    setStatus("success");
    if (!failed) {
      clear();
      if (!session) setDetails(initialDetails);
      else setDetails((d) => ({ ...d, volume: "", start_date: "", notes: "" }));
    }
  }

  if (status === "success") {
    return (
      <div className="inquiry-success">
        <p className="eyebrow">{saveFailed ? "One more step" : "Inquiry received"}</p>
        <h3>{saveFailed ? "Send it to us on WhatsApp." : "Thank you, we'll be in touch."}</h3>
        <p>
          {saveFailed
            ? "We couldn't save your inquiry on our side just now. Tap below to send the same details straight to our team on WhatsApp."
            : "Our team will come back to you with trade pricing, minimums and a delivery schedule. For a faster reply, send the same details on WhatsApp too."}
        </p>
        {whatsappHref ? (
          <a className="button button-primary" href={whatsappHref} target="_blank" rel="noopener noreferrer">
            Send on WhatsApp <span aria-hidden="true">↗</span>
          </a>
        ) : null}
        <button type="button" className="text-link" onClick={() => setStatus("idle")}>
          {saveFailed ? "Back to the form" : "Send another inquiry"}
        </button>
      </div>
    );
  }

  return (
    <form className="inquiry-form" onSubmit={handleSubmit}>
      <fieldset className="inquiry-products">
        <legend>Products you're interested in</legend>
        <p className="field-hint">Tap to add or remove. Leave empty if you'd like our recommendations.</p>
        <div className="chip-row">
          {products.map((product) => {
            const isOn = selected.includes(product.slug);
            return (
              <button
                type="button"
                key={product.slug}
                className={`chip ${isOn ? "is-on" : ""}`}
                aria-pressed={isOn}
                onClick={() => toggle(product.slug)}
              >
                {isOn ? "✓ " : ""}
                {product.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      {available && !session ? (
        <p className="account-hint">
          <Link to="/account">Sign in</Link> and your business details fill in automatically next time.
        </p>
      ) : null}

      <div className="form-grid">
        <label>
          <span>Business name *</span>
          <input required value={details.business_name} onChange={(e) => update("business_name", e.target.value)} />
        </label>
        <label>
          <span>Business type *</span>
          <select value={details.business_type} onChange={(e) => update("business_type", e.target.value)}>
            {businessTypes.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Contact name *</span>
          <input required value={details.contact_name} onChange={(e) => update("contact_name", e.target.value)} />
        </label>
        <label>
          <span>Phone / WhatsApp *</span>
          <input
            type="tel"
            required
            placeholder="+973"
            value={details.phone}
            onChange={(e) => update("phone", e.target.value)}
          />
        </label>
        <label>
          <span>Email</span>
          <input type="email" value={details.email} onChange={(e) => update("email", e.target.value)} />
        </label>
        <label>
          <span>Location / area</span>
          <input
            placeholder="e.g. Seef, Manama"
            value={details.location}
            onChange={(e) => update("location", e.target.value)}
          />
        </label>
        <label>
          <span>Estimated volume</span>
          <input
            placeholder="e.g. 40 pieces a week"
            value={details.volume}
            onChange={(e) => update("volume", e.target.value)}
          />
        </label>
        <label>
          <span>Ideal start date</span>
          <input type="date" value={details.start_date} onChange={(e) => update("start_date", e.target.value)} />
        </label>
        <label className="span-2">
          <span>Anything else?</span>
          <textarea
            rows={3}
            placeholder="Delivery days, packaging, custom flavours, allergens, events…"
            value={details.notes}
            onChange={(e) => update("notes", e.target.value)}
          />
        </label>
      </div>

      {session ? (
        <label className="save-details">
          <input type="checkbox" checked={saveToAccount} onChange={(e) => setSaveToAccount(e.target.checked)} />
          <span>Save these details to my account</span>
        </label>
      ) : null}

      <p className="form-consent">
        By sending this inquiry you agree to our <Link to="/policies">privacy, terms &amp; refund policy</Link>.
        We only use these details to respond to your inquiry and supply your business.
      </p>

      <button type="submit" className="button button-primary" disabled={status === "submitting"}>
        {status === "submitting" ? "Sending…" : "Send inquiry"}
      </button>
    </form>
  );
}
