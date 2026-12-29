import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { QuantityPicker } from "../components/QuantityPicker";
import {
  deliveryAreas,
  deliveryFeeFor,
  earliestOrderDate,
  formatBD,
  freeDeliveryOver,
  farDeliveryAreas,
  farDeliveryFee,
  standardDeliveryFee,
  vatLive,
  vatRate,
  individualMinimumOrderBD,
  mixedBoxSlug,
} from "../data/prices";
import {
  asset,
  benefitPayIban,
  benefitPayNumber,
  instagramHandle,
  instagramUrl,
  products,
  whatsappLink,
} from "../data/site";
import { isPreview } from "../lib/env";
import { newOrderRef } from "../lib/orderRef";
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
  time: string;
  payment: "cash" | "benefitpay";
  notes: string;
};

const initialDetails: Details = {
  name: "",
  phone: "",
  method: "pickup",
  area: "",
  address: "",
  date: earliestOrderDate(),
  time: "",
  payment: "cash",
  notes: "",
};

/** Orders need 24 hours' notice. Returns what's wrong, or null when the date and time are fine. */
function noticeProblem(date: string, time: string): string | null {
  if (!date) return "Pick the date you need your order.";
  if (date < earliestOrderDate()) return "Orders need 24 hours' notice. Pick tomorrow or later.";
  const needed = new Date(`${date}T${time || "23:59"}`);
  if (!Number.isNaN(needed.getTime()) && needed.getTime() - Date.now() < 24 * 60 * 60 * 1000) {
    return "Orders need 24 hours' notice. Pick a later time.";
  }
  return null;
}

function lineImage(slug: string) {
  if (slug === mixedBoxSlug) return asset("images/products/chocolate-chip-cookie.jpg");
  return products.find((p) => p.slug === slug)?.image.src ?? "";
}

export function Order() {
  const { lines, setQuantity, remove, clear, subtotal, hasUnpriced } = useOrder();
  const [details, setDetails] = useState<Details>(initialDetails);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [whatsappHref, setWhatsappHref] = useState<string | null>(null);
  const [orderRef, setOrderRef] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [paid, setPaid] = useState<{ method: Details["payment"]; amount: number | null } | null>(null);
  const { available, session, profile, saveProfile } = useAuth();
  const [saveToAccount, setSaveToAccount] = useState(true);
  const minDate = earliestOrderDate();
  const hasMixedBox = lines.some((l) => l.slug === mixedBoxSlug);
  const [dateError, setDateError] = useState<string | null>(null);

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
  const deliveryFee =
    details.method === "delivery" ? (details.area ? deliveryFeeFor(details.area, subtotal, !hasUnpriced) : null) : 0;
  const extrasUnknown = deliveryFee === null;
  const showVat = vatLive || isPreview;
  const vat = showVat ? Math.round((subtotal + (deliveryFee ?? 0)) * vatRate * 1000) / 1000 : 0;
  const total = subtotal + (deliveryFee ?? 0) + vat;

  function update<K extends keyof Details>(key: K, value: Details[K]) {
    if (key === "date" || key === "time") setDateError(null);
    setDetails((current) => {
      const next = { ...current, [key]: value };
      // Delivery orders are paid by BenefitPay only.
      if (next.method === "delivery") next.payment = "benefitpay";
      return next;
    });
  }

  function itemLines(): string[] {
    return lines.map((line) => {
      const price = priceOfLine(line);
      const what =
        line.slug === mixedBoxSlug
          ? `${nameOfLine(line)} (${describeLine(line)})`
          : `${nameOfLine(line)}: ${describeLine(line)}`;
      return `• ${what}${price === null ? "" : ` (${formatBD(price)})`}`;
    });
  }

  function totalLine(): string {
    if (hasUnpriced) return "Total: to be confirmed";
    const pending: string[] = [];
    if (details.method === "delivery" && deliveryFee === null) pending.push("delivery fee");
    const vatPart = showVat ? ` (incl. ${formatBD(vat)} VAT)` : "";
    return `Total: ${formatBD(total)}${vatPart}${pending.length ? ` + ${pending.join(" and ")} to confirm` : ""}`;
  }

  // Individual-order WhatsApp message (business inquiries use their own, in InquiryForm).
  function buildMessage(ref: string): string {
    const where =
      details.method === "delivery"
        ? `Delivery to: ${details.area ? `${details.area}, ` : ""}${details.address}`
        : "Pickup";
    return [
      `Hello Dessora, I'd like to place an order (${ref}):`,
      "",
      ...itemLines(),
      "",
      totalLine(),
      "",
      `Name: ${details.name}`,
      `Phone: ${details.phone}`,
      where,
      details.date ? `Needed on: ${details.date}${details.time ? ` at ${details.time}` : ""}` : null,
      `Payment: ${details.payment === "cash" ? "Cash" : "BenefitPay"}`,
      details.notes ? "" : null,
      details.notes ? `Notes: ${details.notes}` : null,
    ]
      .filter((line): line is string => line !== null)
      .join("\n");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!lines.length || belowMinimum) return;
    const problem = noticeProblem(details.date, details.time);
    if (problem) {
      setDateError(problem);
      return;
    }
    setStatus("submitting");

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

    // The customer gets an order number on the spot. Dessora confirms on
    // WhatsApp from their side, so nothing opens on the customer's phone.
    let ref = newOrderRef();
    let failed = false;
    if (!isPreview) {
      failed = true;
      // Two tries: a clash on the order number gets a fresh one.
      for (let attempt = 0; attempt < 2 && failed; attempt++) {
        try {
          const { error } = await supabase.from("orders").insert({
            order_ref: ref,
            customer_name: details.name,
            phone: details.phone,
            delivery_method: details.method,
            delivery_address:
              details.method === "delivery" ? [details.area, details.address].filter(Boolean).join(", ") || null : null,
            order_type: "menu_item",
            items_requested: itemLines().join("\n"),
            occasion: "Individual order",
            needed_by: details.date || null,
            notes:
              [totalLine(), details.time ? `Time: ${details.time}` : null, details.notes || null]
                .filter(Boolean)
                .join("\n") || null,
            payment_method: details.payment,
            account_type: "individual",
            delivery_area: details.method === "delivery" ? details.area || null : null,
            subtotal_bd: hasUnpriced ? null : subtotal,
            order_lines: lines.map(({ slug, quantity, mix }) => ({ slug, quantity, mix: mix ?? null })),
          });
          failed = Boolean(error);
          if (error?.code === "23505") ref = newOrderRef();
          else if (error) break;
        } catch {
          failed = true;
          break;
        }
      }
    }

    // If the save fails, the customer can still send the whole order on
    // WhatsApp, so it's never lost.
    setOrderRef(ref);
    setSaveFailed(failed);
    setWhatsappHref(failed ? whatsappLink(buildMessage(ref)) : null);
    setPaid({ method: details.payment, amount: hasUnpriced || extrasUnknown ? null : total });
    setStatus("success");
    if (!failed) clear();
  }

  if (status === "success") {
    return (
      <main id="main-content">
        <section className="section-shell section-pad order-page">
          <div className="inquiry-success">
            {saveFailed ? (
              <>
                <p className="eyebrow">One more step</p>
                <h3>We couldn't save your order just now.</h3>
                <p>Send it to us on WhatsApp instead. Everything is filled in, including your order number.</p>
                {whatsappHref ? (
                  <a className="button button-primary" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                    Send on WhatsApp <span aria-hidden="true">↗</span>
                  </a>
                ) : null}
              </>
            ) : (
              <>
                <p className="eyebrow">Order received</p>
                <h3>Thank you, your order is in.</h3>
                <p className="order-ref">
                  <span>Your order number</span> <strong data-no-translate>{orderRef}</strong>
                </p>
                <p>
                  We'll message you on WhatsApp to confirm your order and the time. Keep your order number in case you
                  need to ask about it.
                </p>
              </>
            )}
            {paid?.method === "benefitpay" && (benefitPayNumber || benefitPayIban) ? (
              <div className="pay-box">
                <h4>Pay with BenefitPay</h4>
                <p className="field-hint">Pay once we've confirmed your order on WhatsApp.</p>
                <p>
                  <span>Send</span>{" "}
                  <strong>{paid.amount === null ? "the amount we confirm" : formatBD(paid.amount)}</strong>{" "}
                  <span>to</span> <strong>{benefitPayNumber ?? benefitPayIban}</strong>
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
              Enjoyed it? Tag us on Instagram{" "}
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer">
                @{instagramHandle}
              </a>
              .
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
            Check your desserts, add your details and place your order. You get an order number straight away, and we
            confirm the time on WhatsApp. Delivery is paid by BenefitPay, pickup by cash or BenefitPay.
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
                          <QuantityPicker
                            slug={line.slug}
                            value={line.quantity}
                            onChange={(q) => setQuantity(line.id, q)}
                          />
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
                  <dd>
                    {hasUnpriced
                      ? subtotal > 0
                        ? `${formatBD(subtotal)} + more`
                        : "Confirmed on WhatsApp"
                      : formatBD(subtotal)}
                  </dd>
                </div>
                {details.method === "delivery" ? (
                  <div>
                    <dt>{details.area ? `Delivery to ${details.area}` : "Delivery"}</dt>
                    <dd>{deliveryFee === null ? "Choose your area" : formatBD(deliveryFee)}</dd>
                  </div>
                ) : null}
                {showVat ? (
                  <div>
                    <dt>{`VAT (${Math.round(vatRate * 100)}%)`}</dt>
                    <dd>{hasUnpriced ? "Worked out with your total" : formatBD(vat)}</dd>
                  </div>
                ) : null}
              </dl>
              <p className="order-total">
                <span>{hasUnpriced || extrasUnknown ? "Estimated total" : "Total"}</span>
                <strong>
                  {hasUnpriced ? "Confirmed on WhatsApp" : `${formatBD(total)}${extrasUnknown ? " +" : ""}`}
                </strong>
              </p>
              {belowMinimum ? (
                <p className="order-form-error">
                  The minimum order is {formatBD(individualMinimumOrderBD)}. Add{" "}
                  {formatBD(individualMinimumOrderBD - subtotal)} more to place it.
                </p>
              ) : (
                <ul className="order-rules">
                  <li>
                    <span>Minimum order</span> <span>{formatBD(individualMinimumOrderBD)}</span>
                    <span>, before delivery.</span>
                  </li>
                  <li>
                    <span>Delivery</span> <span>{formatBD(standardDeliveryFee)}</span>
                    <span>, or</span> <span>{formatBD(farDeliveryFee)}</span> <span>to</span>{" "}
                    <span>{farDeliveryAreas.join(" and ")}</span>.
                  </li>
                  {freeDeliveryOver !== null ? (
                    <li>
                      <span>Free delivery over</span> <span>{formatBD(freeDeliveryOver)}</span>.
                    </li>
                  ) : null}
                  <li>Delivery orders are paid by BenefitPay.</li>
                  <li>Orders need 24 hours' notice.</li>
                </ul>
              )}
              {hasMixedBox ? null : (
                <Link className="text-link" to="/mixed-box">
                  + Add a mixed box of cookies and brownies
                </Link>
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
                <input
                  required
                  autoComplete="name"
                  value={details.name}
                  onChange={(e) => update("name", e.target.value)}
                />
              </label>
              <label>
                <span>Phone / WhatsApp *</span>
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="+973"
                  value={details.phone}
                  onChange={(e) => update("phone", e.target.value)}
                />
              </label>
              <label>
                <span>Pickup or delivery *</span>
                <select value={details.method} onChange={(e) => update("method", e.target.value as Details["method"])}>
                  <option value="pickup">Pickup</option>
                  <option value="delivery">Delivery</option>
                </select>
              </label>
              <label>
                <span>Date needed *</span>
                <input
                  type="date"
                  required
                  min={minDate}
                  value={details.date}
                  onChange={(e) => update("date", e.target.value)}
                />
              </label>
              <label>
                <span>Time</span>
                <input type="time" step={1800} value={details.time} onChange={(e) => update("time", e.target.value)} />
              </label>
              {dateError ? <p className="order-form-error form-grid-full">{dateError}</p> : null}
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
                <select
                  value={details.payment}
                  onChange={(e) => update("payment", e.target.value as Details["payment"])}
                >
                  {details.method === "pickup" ? <option value="cash">Cash</option> : null}
                  <option value="benefitpay">BenefitPay</option>
                </select>
              </label>

              <label className="span-2">
                <span>Notes</span>
                <textarea
                  rows={3}
                  placeholder="Anything we should know about your order"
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
              By placing this order you agree to our <Link to="/policies">privacy, terms &amp; refund policy</Link>. We
              only use these details to prepare and deliver your order.
            </p>

            <button type="submit" className="button button-primary" disabled={status === "submitting" || belowMinimum}>
              {status === "submitting" ? "Placing order…" : "Place order"}
            </button>
          </form>
        )}

        <aside className="essentials">
          <article>
            <h3>How it works</h3>
            <p>
              Place your order here and you get an order number straight away. We message you on WhatsApp to confirm the
              time.
            </p>
          </article>
          <article>
            <h3>Pay your way</h3>
            <p>BenefitPay for delivery, cash or BenefitPay for pickup.</p>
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
