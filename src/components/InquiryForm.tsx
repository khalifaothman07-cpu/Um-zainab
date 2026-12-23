import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useInquiry } from "../lib/inquiry";
import { isPreview } from "../lib/env";
import { useAuth } from "../lib/auth";
import { useTrade } from "../lib/trade";
import { formatBD } from "../data/prices";
import { businessTypes, products, whatsappLink } from "../data/site";

const frequencies = ["One-off order", "Weekly", "Twice a week", "Daily"] as const;
const weekdays = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"] as const;

type Details = {
  business_name: string;
  contact_name: string;
  phone: string;
  email: string;
  business_type: string;
  location: string;
  frequency: (typeof frequencies)[number];
  days: string[];
  tasting: boolean;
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
  frequency: "Weekly",
  days: [],
  tasting: false,
  start_date: "",
  notes: "",
};

export function InquiryForm() {
  const { selected, toggle, clear, quantities, setQuantityFor } = useInquiry();
  const [details, setDetails] = useState<Details>(initialDetails);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [saveFailed, setSaveFailed] = useState(false);
  const [whatsappHref, setWhatsappHref] = useState<string | null>(null);
  const { available, session, profile, saveProfile } = useAuth();
  const { approved, priceFor } = useTrade();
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

  const regular = details.frequency !== "One-off order";
  const chosen = products.filter((p) => selected.includes(p.slug));
  const productLines = chosen.map((p) => {
    const q = quantities[p.slug];
    return `• ${p.name}${q ? `: ${q} pcs${regular ? " per delivery" : ""}` : ""}`;
  });

  // Business-inquiry WhatsApp message (individual orders use their own, in Order.tsx).
  function buildMessage(): string {
    return [
      details.tasting ? "Hello Dessora, I'd like to request a tasting box for my business:" : "Hello Dessora, new wholesale inquiry from the website:",
      "",
      `Business: ${details.business_name} (${details.business_type})`,
      `Contact: ${details.contact_name}`,
      `Phone: ${details.phone}`,
      details.email ? `Email: ${details.email}` : null,
      details.location ? `Location: ${details.location}` : null,
      approved ? "Account: approved business account" : null,
      "",
      chosen.length ? "Products:" : "Products: open to recommendations",
      ...productLines,
      "",
      `Delivery: ${details.frequency}${regular && details.days.length ? ` (${details.days.join(", ")})` : ""}`,
      details.start_date ? `Start date: ${details.start_date}` : null,
      details.tasting ? "Tasting box: yes, before committing" : null,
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
    // required columns carry neutral defaults.
    let failed = false;
    if (!isPreview) {
      try {
        const { error } = await supabase.from("orders").insert({
          customer_name: `${details.contact_name} · ${details.business_name}`,
          phone: details.phone,
          delivery_method: "delivery",
          delivery_address: details.location || null,
          order_type: "custom",
          items_requested: chosen.length ? productLines.join("\n") : "Open to recommendations",
          occasion: `${details.tasting ? "Tasting box request" : "Wholesale inquiry"} · ${details.business_type}`,
          needed_by: details.start_date || null,
          notes:
            [
              details.email ? `Email: ${details.email}` : null,
              `Delivery: ${details.frequency}${regular && details.days.length ? ` (${details.days.join(", ")})` : ""}`,
              details.notes || null,
            ]
              .filter(Boolean)
              .join("\n") || null,
          payment_method: "cash",
          account_type: "business",
          order_lines: chosen.map((p) => ({ slug: p.slug, quantity: Number(quantities[p.slug]) || null })),
        });
        failed = Boolean(error);
      } catch {
        failed = true;
      }
    }

    // A failed save shouldn't lose the lead: the WhatsApp hand-off carries the
    // full inquiry either way.
    setSaveFailed(failed);
    const href = whatsappLink(message);
    setWhatsappHref(href);
    setStatus("success");
    if (!failed) {
      clear();
      if (!session) setDetails(initialDetails);
      else setDetails((d) => ({ ...d, start_date: "", notes: "", tasting: false }));
    }
    // Straight into WhatsApp with the inquiry filled in: one tap, not two.
    if (!isPreview) window.location.assign(href);
  }

  if (status === "success") {
    return (
      <div className="inquiry-success">
        <p className="eyebrow">Almost done</p>
        <h3>Tap Send in WhatsApp.</h3>
        <p>
          {saveFailed
            ? "We couldn't save your inquiry on our side just now, so the WhatsApp message is your inquiry. Tap Send there."
            : "We've opened WhatsApp with your inquiry filled in. Tap Send there and we'll come back to you with pricing, minimums and a delivery schedule."}
        </p>
        <p className="field-hint">WhatsApp didn't open?</p>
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
        <p className="field-hint">Tap to add or remove, then add how many you'd need. Leave empty if you'd like our recommendations.</p>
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
        {chosen.length ? (
          <ul className="inquiry-quantities">
            {chosen.map((p) => {
              const trade = approved ? priceFor(p.slug) : undefined;
              return (
                <li key={p.slug}>
                  <span>
                    {p.name}
                    {trade ? <small> · {formatBD(trade.price_bd)} {trade.unit_label}</small> : null}
                  </span>
                  <label>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={trade?.min_qty ?? 1}
                      placeholder={trade?.min_qty ? `min ${trade.min_qty}` : "Qty"}
                      value={quantities[p.slug] ?? ""}
                      onChange={(e) => setQuantityFor(p.slug, e.target.value)}
                    />
                    <span>pcs{regular ? " / delivery" : ""}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        ) : null}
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
          <input type="tel" required placeholder="+973" value={details.phone} onChange={(e) => update("phone", e.target.value)} />
        </label>
        <label>
          <span>Email</span>
          <input type="email" value={details.email} onChange={(e) => update("email", e.target.value)} />
        </label>
        <label>
          <span>Location / area</span>
          <input placeholder="e.g. Seef, Manama" value={details.location} onChange={(e) => update("location", e.target.value)} />
        </label>
        <label>
          <span>How often</span>
          <select value={details.frequency} onChange={(e) => update("frequency", e.target.value as Details["frequency"])}>
            {frequencies.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label>
          <span>{regular ? "Start date" : "Needed by"}</span>
          <input type="date" value={details.start_date} onChange={(e) => update("start_date", e.target.value)} />
        </label>
        {regular ? (
          <fieldset className="span-2 weekday-picker">
            <legend>Delivery days</legend>
            <div className="chip-row">
              {weekdays.map((day) => {
                const on = details.days.includes(day);
                return (
                  <button
                    type="button"
                    key={day}
                    className={`chip ${on ? "is-on" : ""}`}
                    aria-pressed={on}
                    onClick={() => update("days", on ? details.days.filter((d) => d !== day) : [...details.days, day])}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}
        <label className="save-details span-2">
          <input type="checkbox" checked={details.tasting} onChange={(e) => update("tasting", e.target.checked)} />
          <span>Send us a tasting box first</span>
        </label>
        <label className="span-2">
          <span>Anything else?</span>
          <textarea
            rows={3}
            placeholder="Packaging, custom flavours, allergens, events…"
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
        {status === "submitting" ? "Sending…" : details.tasting ? "Request a tasting box" : "Send inquiry"}
      </button>
    </form>
  );
}
