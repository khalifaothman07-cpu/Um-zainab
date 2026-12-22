import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { QuantityPicker } from "../components/QuantityPicker";
import { formatBD, individualMinimumOrderBD, linePrice, quantityLabel } from "../data/prices";
import { products, whatsappLink, whatsappNumberDisplay } from "../data/site";
import { isPreview } from "../lib/env";
import { useOrder } from "../lib/order";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";

type Details = {
  name: string;
  phone: string;
  method: "pickup" | "delivery";
  address: string;
  date: string;
  payment: "cash" | "benefitpay";
  notes: string;
};

const initialDetails: Details = {
  name: "",
  phone: "",
  method: "pickup",
  address: "",
  date: "",
  payment: "cash",
  notes: "",
};

const productName = (slug: string) => products.find((p) => p.slug === slug)?.name ?? slug;

export function Order() {
  const { lines, setQuantity, remove, clear, subtotal, hasUnpriced } = useOrder();
  const [details, setDetails] = useState<Details>(initialDetails);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [saveFailed, setSaveFailed] = useState(false);
  const [whatsappHref, setWhatsappHref] = useState<string | null>(null);
  const { available, session, profile, saveProfile } = useAuth();
  const [saveToAccount, setSaveToAccount] = useState(true);

  // Signed-in customers get their saved details filled in (once, so their
  // edits aren't overwritten).
  const prefilled = useRef(false);
  useEffect(() => {
    if (!profile || prefilled.current) return;
    prefilled.current = true;
    setDetails((d) => ({
      ...d,
      name: d.name || profile.full_name || "",
      phone: d.phone || profile.phone || "",
      method: profile.delivery_method ?? d.method,
      address: d.address || profile.address || "",
      payment: profile.payment_method ?? d.payment,
    }));
  }, [profile]);

  const belowMinimum = lines.length > 0 && !hasUnpriced && subtotal < individualMinimumOrderBD;

  function update<K extends keyof Details>(key: K, value: Details[K]) {
    setDetails((current) => ({ ...current, [key]: value }));
  }

  function itemLines(): string[] {
    return lines.map((line) => {
      const price = linePrice(line.slug, line.quantity);
      return `• ${productName(line.slug)}: ${quantityLabel(line.slug, line.quantity)}${price === null ? "" : ` (${formatBD(price)})`}`;
    });
  }

  function totalLine(): string {
    if (hasUnpriced) return subtotal > 0 ? `Total: ${formatBD(subtotal)} + items to be priced` : "Total: to be confirmed";
    return `Total: ${formatBD(subtotal)}`;
  }

  // Individual-order WhatsApp message (business inquiries use their own, in InquiryForm).
  function buildMessage(): string {
    return [
      "Hello Dessora, I'd like to place an order:",
      "",
      ...itemLines(),
      "",
      totalLine(),
      "",
      `Name: ${details.name}`,
      `Phone: ${details.phone}`,
      details.method === "delivery" ? `Delivery to: ${details.address}` : "Pickup",
      details.date ? `Needed on: ${details.date}` : null,
      `Payment: ${details.payment === "cash" ? "Cash" : "BenefitPay"}`,
      details.notes ? `Notes: ${details.notes}` : null,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lines.length || belowMinimum) return;
    setStatus("submitting");
    const message = buildMessage();

    if (session && saveToAccount) {
      void saveProfile({
        full_name: details.name || null,
        phone: details.phone || null,
        delivery_method: details.method,
        address: details.address || profile?.address || null,
        payment_method: details.payment,
      });
    }

    let failed = false;
    if (!isPreview) {
      try {
        const { error } = await supabase.from("orders").insert({
          customer_name: details.name,
          phone: details.phone,
          delivery_method: details.method,
          delivery_address: details.method === "delivery" ? details.address || null : null,
          order_type: "menu_item",
          items_requested: itemLines().join("\n"),
          occasion: "Individual order",
          needed_by: details.date || null,
          notes: [totalLine(), details.notes || null].filter(Boolean).join("\n"),
          payment_method: details.payment,
        });
        failed = Boolean(error);
      } catch {
        failed = true;
      }
    }

    // The WhatsApp message carries the whole order either way, so a failed
    // save never loses it.
    setSaveFailed(failed);
    setWhatsappHref(whatsappLink(message));
    setStatus("success");
    if (!failed) clear();
  }

  if (status === "success") {
    return (
      <main id="main-content">
        <section className="section-shell section-pad order-page">
          <div className="inquiry-success">
            <p className="eyebrow">{saveFailed ? "One more step" : "Almost done"}</p>
            <h3>Send your order on WhatsApp.</h3>
            <p>
              {saveFailed
                ? "We couldn't save your order on our side just now. Tap below to send it straight to us on WhatsApp."
                : "Tap below to send your order to us on WhatsApp. We'll confirm the total, the time and how to pay."}
            </p>
            {whatsappHref ? (
              <a className="button button-primary" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                Send order on WhatsApp <span aria-hidden="true">↗</span>
              </a>
            ) : null}
            <p className="field-hint">Or message us directly on {whatsappNumberDisplay}.</p>
            <Link className="text-link" to="/products" onClick={() => setStatus("idle")}>
              Back to the menu
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="section-shell">
          <p className="eyebrow">Your order</p>
          <h1>Ready when you are.</h1>
          <p>
            Check your desserts, add your details and place your order. It opens
            WhatsApp with everything filled in, and we confirm the total and time
            there. We take cash and BenefitPay.
          </p>
        </div>
      </section>

      <section className="section-shell section-pad wholesale-layout">
        {lines.length === 0 ? (
          <div className="inquiry-success">
            <h3>Your order is empty.</h3>
            <p>Tap any dessert on the menu to choose how much you'd like.</p>
            <Link className="button button-primary" to="/products">
              Browse the menu <span aria-hidden="true">→</span>
            </Link>
          </div>
        ) : (
          <form className="inquiry-form" onSubmit={handleSubmit}>
            <fieldset className="inquiry-products">
              <legend>Your desserts</legend>
              <ul className="order-lines">
                {lines.map((line) => {
                  const product = products.find((p) => p.slug === line.slug)!;
                  const price = linePrice(line.slug, line.quantity);
                  return (
                    <li key={line.slug}>
                      <Link to={`/products/${line.slug}`} className="order-line-photo">
                        <img src={product.image.src} alt="" width={120} height={90} loading="lazy" />
                      </Link>
                      <div className="order-line-body">
                        <div className="order-line-top">
                          <strong>{product.name}</strong>
                          <span>{price === null ? "Price coming soon" : formatBD(price)}</span>
                        </div>
                        <QuantityPicker slug={line.slug} value={line.quantity} onChange={(q) => setQuantity(line.slug, q)} />
                        <button type="button" className="text-link order-line-remove" onClick={() => remove(line.slug)}>
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="order-total">
                <span>{hasUnpriced ? "Estimated total" : "Total"}</span>
                <strong>{hasUnpriced ? (subtotal > 0 ? `${formatBD(subtotal)} + more` : "Confirmed on WhatsApp") : formatBD(subtotal)}</strong>
              </p>
              {belowMinimum ? (
                <p className="order-form-error">
                  The minimum order is {formatBD(individualMinimumOrderBD)}. Add {formatBD(individualMinimumOrderBD - subtotal)} more to place it.
                </p>
              ) : (
                <p className="field-hint">Minimum order {formatBD(individualMinimumOrderBD)}. Delivery charges, if any, are confirmed on WhatsApp.</p>
              )}
            </fieldset>

            {available && !session ? (
              <p className="account-hint">
                <Link to="/account">Sign in</Link> and your details fill in automatically next time.
              </p>
            ) : null}

            <div className="form-grid">
              <label>
                <span>Your name *</span>
                <input required autoComplete="name" value={details.name} onChange={(e) => update("name", e.target.value)} />
              </label>
              <label>
                <span>Phone / WhatsApp *</span>
                <input type="tel" required autoComplete="tel" placeholder="+973" value={details.phone} onChange={(e) => update("phone", e.target.value)} />
              </label>
              <label>
                <span>Pickup or delivery *</span>
                <select value={details.method} onChange={(e) => update("method", e.target.value as Details["method"])}>
                  <option value="pickup">Pickup</option>
                  <option value="delivery">Delivery</option>
                </select>
              </label>
              <label>
                <span>Date needed</span>
                <input type="date" value={details.date} onChange={(e) => update("date", e.target.value)} />
              </label>
              {details.method === "delivery" ? (
                <label className="span-2">
                  <span>Delivery address *</span>
                  <input
                    required
                    autoComplete="street-address"
                    placeholder="Area, road, building, flat"
                    value={details.address}
                    onChange={(e) => update("address", e.target.value)}
                  />
                </label>
              ) : null}
              <label className="span-2">
                <span>Payment *</span>
                <select value={details.payment} onChange={(e) => update("payment", e.target.value as Details["payment"])}>
                  <option value="cash">Cash</option>
                  <option value="benefitpay">BenefitPay</option>
                </select>
              </label>
              <label className="span-2">
                <span>Notes</span>
                <textarea
                  rows={3}
                  placeholder="Allergies, a message for a gift, a preferred time…"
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
              By placing this order you agree to our <Link to="/policies">privacy, terms &amp; refund policy</Link>.
              We only use these details to prepare and deliver your order.
            </p>

            <button type="submit" className="button button-primary" disabled={status === "submitting" || belowMinimum}>
              {status === "submitting" ? "Placing order…" : "Place order"}
            </button>
          </form>
        )}

        <aside className="essentials">
          <article>
            <h3>How it works</h3>
            <p>Place your order here and it opens WhatsApp with everything filled in. We reply to confirm the total and time.</p>
          </article>
          <article>
            <h3>Pay your way</h3>
            <p>Cash or BenefitPay, settled when we confirm your order.</p>
          </article>
          <article>
            <h3>Made fresh</h3>
            <p>Everything is baked for your order, so give us a little notice for bigger quantities.</p>
          </article>
        </aside>
      </section>
    </main>
  );
}
