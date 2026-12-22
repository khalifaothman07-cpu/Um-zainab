import { useState } from "react";
import { ProductCard } from "../components/ProductCard";
import { PrimaryCta } from "../components/WhatsAppButton";
import { useMode } from "../lib/audience";
import { individualMinimumOrderBD, formatBD } from "../data/prices";
import { productCategories, products, type ProductCategory } from "../data/site";
import { CtaBanner } from "./Home";

export function Products() {
  const [category, setCategory] = useState<ProductCategory | "All">("All");
  const visible = category === "All" ? products : products.filter((p) => p.category === category);
  const mode = useMode();

  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="section-shell">
          {mode === "individual" ? (
            <>
              <p className="eyebrow">The menu</p>
              <h1>Pick your favourites.</h1>
              <p>
                Cookies and brownies are sold by the piece; cheesecakes, cupcakes,
                cakes, pastries and tiramisu are sold by weight. Tap a dessert to
                choose how much. Minimum order {formatBD(individualMinimumOrderBD)}.
              </p>
            </>
          ) : (
            <>
              <p className="eyebrow">The Dessora range</p>
              <h1>Ready to serve. Built to sell.</h1>
              <p>
                Every dessert is individually portioned and finished to the same
                standard, batch after batch. Add the ones that fit your menu to your
                inquiry and we'll quote on exactly those.
              </p>
            </>
          )}
          <PrimaryCta />
        </div>
      </section>

      <section className="section-shell section-pad">
        <div className="filter-row" role="group" aria-label="Filter by category">
          {(["All", ...productCategories] as const).map((c) => (
            <button
              type="button"
              key={c}
              className={`chip ${category === c ? "is-on" : ""}`}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="product-grid">
          {visible.map((product) => (
            <ProductCard product={product} key={product.slug} />
          ))}
        </div>
        <p className="range-note">
          {mode === "individual"
            ? "Planning a party or a gift? Add a note to your order, or ask us on WhatsApp."
            : "Need something that isn't listed, such as custom flavours, event sizes or branded packaging? Mention it in your inquiry."}
        </p>
      </section>

      <CtaBanner />
    </main>
  );
}
