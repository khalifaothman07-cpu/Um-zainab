import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { formatBD, mixPrice, mixedBoxFlavours, mixedBoxSizes, mixedBoxSlug } from "../data/prices";
import { products } from "../data/site";
import { useOrder } from "../lib/order";

// Build a box of cookies and brownies, charged at the per-piece prices.
export function MixedBox() {
  const navigate = useNavigate();
  const { add, lines } = useOrder();
  // One mixed box per order: if there's one already, this page edits it.
  const existing = lines.find((l) => l.slug === mixedBoxSlug);
  const [size, setSize] = useState(existing?.quantity ?? mixedBoxSizes[0]);
  const [mix, setMix] = useState<Record<string, number>>(() =>
    existing?.mix
      ? { ...existing.mix }
      : Object.fromEntries(mixedBoxFlavours.map((slug) => [slug, mixedBoxSizes[0] / 2]))
  );
  const count = Object.values(mix).reduce((a, b) => a + b, 0);
  const left = size - count;
  const price = mixPrice(mix);

  function changeSize(next: number) {
    setSize(next);
    const half = next / 2;
    setMix(Object.fromEntries(mixedBoxFlavours.map((slug) => [slug, half])));
  }

  function changeCount(slug: string, delta: number) {
    setMix((m) => {
      const n = Math.max(0, (m[slug] ?? 0) + delta);
      if (delta > 0 && left <= 0) return m;
      return { ...m, [slug]: n };
    });
  }

  return (
    <main id="main-content">
      <section className="section-shell product-page">
        <Link className="text-link back-link" to="/products">
          <span aria-hidden="true">←</span> Back to the menu
        </Link>
        <div className="product-page-grid">
          <div className="mixed-box-photos">
            {mixedBoxFlavours.map((slug) => {
              const p = products.find((x) => x.slug === slug)!;
              return (
                <img key={slug} src={p.image.src} alt={p.image.alt} width={p.image.width} height={p.image.height} />
              );
            })}
          </div>
          <div className="product-page-copy">
            <p className="eyebrow">Mix and match</p>
            <h1>Mixed box</h1>
            <p className="product-page-desc">
              Cookies and brownies in one box, as many of each as you like. Priced per piece.
            </p>
            {existing ? (
              <p className="field-hint">You already have a mixed box in your order. Changes here update that box.</p>
            ) : null}
            <div className="order-panel">
              <div className="chip-row" role="group" aria-label="Box size">
                {mixedBoxSizes.map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={`chip ${size === s ? "is-on" : ""}`}
                    aria-pressed={size === s}
                    onClick={() => changeSize(s)}
                  >
                    Box of {s}
                  </button>
                ))}
              </div>
              <ul className="mix-rows">
                {mixedBoxFlavours.map((slug) => {
                  const p = products.find((x) => x.slug === slug)!;
                  return (
                    <li key={slug}>
                      <span>{p.name}</span>
                      <div className="stepper">
                        <button type="button" aria-label={`One less ${p.name}`} onClick={() => changeCount(slug, -1)}>
                          −
                        </button>
                        <strong aria-live="polite">{mix[slug] ?? 0}</strong>
                        <button
                          type="button"
                          aria-label={`One more ${p.name}`}
                          onClick={() => changeCount(slug, 1)}
                          disabled={left <= 0}
                        >
                          +
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="order-panel-line">
                {left > 0 ? `${left} more to choose` : `Box of ${size}`} ·{" "}
                {price === null ? "price confirmed on WhatsApp" : formatBD(price)}
              </p>
              <button
                type="button"
                className="button button-primary"
                disabled={left !== 0}
                onClick={() => {
                  add(mixedBoxSlug, size, mix);
                  navigate("/order");
                }}
              >
                {existing ? "Update box and place order" : "Add box and place order"} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
