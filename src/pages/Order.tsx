import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { QuantityPicker } from "../components/QuantityPicker";
import {
  deliveryAreas,
  deliveryFeeFor,
  earliestOrderDate,
  formatBD,
  freeDeliveryOver,
  giftBoxPrice,
  lowestDeliveryFee,
  individualMinimumOrderBD,
  mixedBoxSlug,
  otherAreaLabel,
} from "../data/prices";
import { asset, benefitPayIban, benefitPayNumber, instagramHandle, instagramUrl, products, whatsappLink, whatsappNumberDisplay } from "../data/site";
import { isPreview } from "../lib/env";
import { describeLine, nameOfLine, priceOfLine, useOrder } from "../lib/order";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";

type Details = {
  name: string;
  phone: string;
  method: "pickup" | "delivery";
  area: string;
  address: string;
  date: string;
  payment: "cash" | "benefitpay";
  notes: string;
  isGift: boolean;
  giftBox: boolean;
  giftMessage: string;
  recipientName: string;
  recipientPhone: string;
};

const initialDetails: Details = {
  name: "",
  phone: "",
  method: "pickup",
  area: "",
  address: "",
  date: "",
  payment: "cash",
  notes: "",
  isGift: false,
  giftBox: false,
  giftMessage: "",
  recipientName: "",
  recipientPhone: "",
};

function lineImage(slug: string) {
  if (slug === mixedBoxSlug) return asset("images/products/chocolate-chip-cookie.jpg");
  return products.find((p) => p.slug === slug)?.image.src ?? "";
}

export function Order() {
  const { lines, setQuantity, remove, clear, subtotal, hasUnpriced } = useOrder();
  const [details, setDetails] = useState<Details>(initialDetails);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [saveFailed, setSaveFailed] = useState(false);
  const [whatsappHref, setWhatsappHref] = useState<string | null>(null);
  const [paid, setPaid] = useState<{ method: Details["payment"]; amount: number | null } | null>(null);
  const { available, session, profile, saveProfile } = useAuth();
  const [saveToAccount, setSaveToAccount] = useState(true);
  const minDate = earliestOrderDate();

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
      area: d.area || profile.location || "",
      address: d.address || profile.address || "",
      payment: profile.payment_method ?? d.payment,
    }));
  }, [profile]);

  const belowMinimum = lines.length > 0 && !hasUnpriced && subtotal < individualMinimumOrderBD;
  const deliveryFee = details.method === "delivery" ? (details.area ? deliveryFeeFor(details.area, subtotal, !hasUnpriced) : null) : 0;
  const giftFee = details.isGift && details.giftBox ? giftBoxPrice : 0;
  const extrasUnknown = deliveryFee === null || giftFee === null;
  const total = subtotal + (deliveryFee ?? 0) + (giftFee ?? 0);

  function update<K extends keyof Details>(key: K, value: Details[K]) {
    setDetails((current) => ({ ...current, [key]: value }));
  }

  function itemLines(): string[] {
    return lines.map((line) => {
      const price = priceOfLine(line);
      const what = line.slug === mixedBoxSlug ? `${nameOfLine(line)} (${describeLine(line)})` : `${nameOfLine(line)}: ${describeLine(line)}`;
      return `• ${what}${price === null ? "" : ` (${formatBD(price)})`}`;
    });
  }

  function totalLine(): string {
    if (hasUnpriced) return "Total: to be confirmed";
    const pending: string[] = [];
    if (details.method === "delivery" && deliveryFee === null) pending.push("delivery fee");
    if (details.isGift && details.giftBox && giftFee === null) pending.push("gift box");
    return `Total: ${formatBD(total)}${pending.length ? ` + ${pending.join(" and ")} to confirm` : ""}`;
  }

  // Individual-order WhatsApp message (business inquiries use their own, in InquiryForm).
  function buildMessage(): string {
    const where =
      details.method === "delivery"
        ? `Delivery to: ${details.area ? `${details.area}, ` : ""}${details.address}`
        : "Pickup";
    return [
      "Hello Dessora, I'd like to place an order:",
      "",
      ...itemLines(),
      "",
      totalLine(),
      "",
      `Name: ${details.name}`,
      `Phone: ${details.phone}`,
      where,
      details.date ? `Needed on: ${details.date}` : null,
      `Payment: ${details.payment === "cash" ? "Cash" : "BenefitPay"}`,
      details.isGift ? "" : null,
      details.isGift ? `🎁 This is a gift${details.giftBox ? ", in a gift box" : ""}` : null,
      details.isGift && details.recipientName ? `For: ${details.recipientName}${details.recipientPhone ? ` (${details.recipientPhone})` : ""}` : null,
      details.isGift && details.giftMessage ? `Card message: ${details.giftMessage}` : null,
      details.notes ? "" : null,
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
        location: details.area || profile?.location || null,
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
          delivery_address: details.method === "delivery" ? [details.area, details.address].filter(Boolean).join(", ") || null : null,
          order_type: "menu_item",
          items_requested: itemLines().join("\n"),
          occasion: details.isGift ? "Individual order · gift" : "Individual order",
          needed_by: details.date || null,
          notes:
            [
              totalLine(),
              details.isGift
                ? `Gift${details.giftBox ? " (gift box)" : ""}${details.recipientName ? ` for ${details.recipientName}` : ""}${details.recipientPhone ? ` (${details.recipientPhone})` : ""}${details.giftMessage ? ` · card: ${details.giftMessage}` : ""}`
                : null,
              details.notes || null,
            ]
              .filter(Boolean)
              .join("\n") || null,
          payment_method: details.payment,
          account_type: "individual",
          delivery_area: details.method === "delivery" ? details.area || null : null,
          subtotal_bd: hasUnpriced ? null : subtotal,
          order_lines: lines.map(({ slug, quantity, mix }) => ({ slug, quantity, mix: mix ?? null })),
        });
        failed = Boolean(error);
      } catch {
        failed = true;
      }
    }

    // The WhatsApp message carries the whole order either way, so a failed
    // save never loses it.
    setSaveFailed(failed);
    const href = whatsappLink(message);
    setWhatsappHref(href);
    setPaid({ method: details.payment, amount: hasUnpriced || extrasUnknown ? null : total });
    setStatus("success");
    if (!failed) clear();
    // Straight into WhatsApp with the order filled in: one tap, not two.
    if (!isPreview) window.location.assign(href);
  }

  if (status === "success") {
    return (
      <main id="main-content">
        <section className="section-shell section-pad order-page">
          <div className="inquiry-success">
            <p className="eyebrow">Almost done</p>
            <h3>Tap Send in WhatsApp.</h3>
            <p>
              {saveFailed
                ? "We couldn't save your order on our side just now, so the WhatsApp message is your order. Tap Send there."
                : "We've opened WhatsApp with your order filled in. Tap Send there and we'll confirm the time."}
            </p>
            <p className="field-hint">WhatsApp didn't open?</p>
            {whatsappHref ? (
              <a className="button button-primary" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                Send order on WhatsApp <span aria-hidden="true">↗</span>
              </a>
            ) : null}
            <p className="field-hint">Or message us directly on {whatsappNumberDisplay}.</p>
            {paid?.method === "benefitpay" && (benefitPayNumber || benefitPayIban) ? (
              <div className="pay-box">
                <h4>Pay with BenefitPay</h4>
                <p>
                  <span>Send</span> <strong>{paid.amount === null ? "the amount we confirm" : formatBD(paid.amount)}</strong> <span>to</span>{" "}
                  <strong>{benefitPayNumber ?? benefitPayIban}</strong>
                </p>
                {benefitPayNumber && benefitPayIban ? (
                  <p>
                    <span>or IBAN</span> <strong>{benefitPayIban}</strong>
                  </p>
                ) : null}
                <div className="button-row">
                  {benefitPayNumber ? <CopyButton text={benefitPayNumber} label="Copy number" /> : null}
                  {benefitPayIban ? <CopyButton text={benefitPayIban.replace(/\s/g, "")} label="Copy IBAN" /> : null}
                  {paid.amount !== null ? <CopyButton text={paid.amount.toFixed(3)} label="Copy amount" /> : null}
                </div>
              </div>
            ) : null}
            <p className="field-hint">
              Enjoyed it? Tag us on Instagram <a href={instagramUrl} target="_blank" rel="noopener noreferrer">@{instagramHandle}</a>.
            </p>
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
            <div className="button-row">
              <Link className="button button-primary" to="/products">
                Browse the menu <span aria-hidden="true">→</span>
              </Link>
              {session ? (
                <Link className="text-link" to="/account">
                  Order something again
                </Link>
              ) : null}
            </div>
          </div>
        ) : (
          <form className="inquiry-form" onSubmit={handleSubmit}>
            <fieldset className="inquiry-products">
              <legend>Your desserts</legend>
              <ul className="order-lines">
                {lines.map((line) => {
                  const price = priceOfLine(line);
                  const isMix = line.slug === mixedBoxSlug;
                  return (
                    <li key={line.id}>
                      <Link to={isMix ? "/mixed-box" : `/products/${line.slug}`} className="order-line-photo">
                        <img src={lineImage(line.slug)} alt="" width={120} height={90} loading="lazy" />
                      </Link>
                      <div className="order-line-body">
                        <div className="order-line-top">
                          <strong>{nameOfLine(line)}</strong>
                          <span>{price === null ? "Price coming soon" : formatBD(price)}</span>
                        </div>
                        {isMix ? (
                          <p className="field-hint">{describeLine(line)}</p>
                        ) : (
                          <QuantityPicker slug={line.slug} value={line.quantity} onChange={(q) => setQuantity(line.id, q)} />
                        )}
                        <button type="button" className="text-link order-line-remove" onClick={() => remove(line.id)}>
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <dl className="order-sums">
                <div>
                  <dt>Desserts</dt>
                  <dd>{hasUnpriced ? (subtotal > 0 ? `${formatBD(subtotal)} + more` : "Confirmed on WhatsApp") : formatBD(subtotal)}</dd>
                </div>
                {details.method === "delivery" ? (
                  <div>
                    <dt>Delivery{details.area ? ` to ${details.area}` : ""}</dt>
                    <dd>{deliveryFee === null ? "Confirmed on WhatsApp" : formatBD(deliveryFee)}</dd>
                  </div>
                ) : null}
                {details.isGift && details.giftBox ? (
                  <div>
                    <dt>Gift box</dt>
                    <dd>{giftFee === null ? "Confirmed on WhatsApp" : formatBD(giftFee)}</dd>
                  </div>
                ) : null}
              </dl>
              <p className="order-total">
                <span>{hasUnpriced || extrasUnknown ? "Estimated total" : "Total"}</span>
                <strong>{hasUnpriced ? "Confirmed on WhatsApp" : `${formatBD(total)}${extrasUnknown ? " +" : ""}`}</strong>
              </p>
              {belowMinimum ? (
                <p className="order-form-error">
                  The minimum order is {formatBD(individualMinimumOrderBD)}. Add {formatBD(individualMinimumOrderBD - subtotal)} more to place it.
                </p>
              ) : (
                <p className="field-hint">
                  <span>Minimum order</span> <span>{formatBD(individualMinimumOrderBD)}</span>
                  <span>, before delivery.</span> <span>Delivery from</span> <span>{formatBD(lowestDeliveryFee)}</span>
                  <span>, depending on your area</span>
                  {freeDeliveryOver !== null ? (
                    <>
                      <span>, free over</span> <span>{formatBD(freeDeliveryOver)}</span>
                    </>
                  ) : null}
                  .
                </p>
              )}
              <Link className="text-link" to="/mixed-box">
                + Add a mixed box of cookies and brownies
              </Link>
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
                <input type="date" min={minDate} value={details.date} onChange={(e) => update("date", e.target.value)} />
              </label>
              {details.method === "delivery" ? (
                <>
                  <label>
                    <span>Area *</span>
                    <select required value={details.area} onChange={(e) => update("area", e.target.value)}>
                      <option value="" disabled>
                        Choose your area
                      </option>
                      {deliveryAreas.map((a) => (
                        <option key={a.area} value={a.area}>
                          {a.area} · {formatBD(a.fee)}
                        </option>
                      ))}
                      <option value={otherAreaLabel}>{otherAreaLabel}</option>
                    </select>
                  </label>
                  <label>
                    <span>Address *</span>
                    <input
                      required
                      autoComplete="street-address"
                      placeholder="Road, building, flat"
                      value={details.address}
                      onChange={(e) => update("address", e.target.value)}
                    />
                  </label>
                </>
              ) : null}
              <label className="span-2">
                <span>Payment *</span>
                <select value={details.payment} onChange={(e) => update("payment", e.target.value as Details["payment"])}>
                  <option value="cash">Cash</option>
                  <option value="benefitpay">BenefitPay</option>
                </select>
              </label>

              <label className="save-details span-2">
                <input type="checkbox" checked={details.isGift} onChange={(e) => update("isGift", e.target.checked)} />
                <span>This is a gift</span>
              </label>
              {details.isGift ? (
                <>
                  <label>
                    <span>Recipient's name</span>
                    <input value={details.recipientName} onChange={(e) => update("recipientName", e.target.value)} />
                  </label>
                  <label>
                    <span>Recipient's phone</span>
                    <input type="tel" placeholder="+973" value={details.recipientPhone} onChange={(e) => update("recipientPhone", e.target.value)} />
                  </label>
                  <label className="span-2">
                    <span>Card message</span>
                    <textarea rows={2} maxLength={200} value={details.giftMessage} onChange={(e) => update("giftMessage", e.target.value)} />
                  </label>
                  <label className="save-details span-2">
                    <input type="checkbox" checked={details.giftBox} onChange={(e) => update("giftBox", e.target.checked)} />
                    <span>Add a gift box{giftBoxPrice === null ? "" : ` (${formatBD(giftBoxPrice)})`}</span>
                  </label>
                  {details.method === "delivery" ? (
                    <p className="field-hint span-2">Put the recipient's address in the delivery address above.</p>
                  ) : null}
                </>
              ) : null}

              <label className="span-2">
                <span>Notes</span>
                <textarea
                  rows={3}
                  placeholder="Allergies, a preferred time…"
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
            <p>Everything is baked for your order, so orders are for tomorrow onwards.</p>
          </article>
        </aside>
      </section>
    </main>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="shortlist-button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          // clipboard blocked: the number is on screen to copy by hand
        }
      }}
    >
      {done ? "✓ Copied" : label}
    </button>
  );
}
