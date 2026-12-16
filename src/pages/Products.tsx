import { useState } from "react";
import { ProductCard } from "../components/ProductCard";
import { InquiryCta } from "../components/WhatsAppButton";
import { productCategories, products, type ProductCategory } from "../data/site";
import { CtaBanner } from "./Home";

export function Products() {
  const [category, setCategory] = useState<ProductCategory | "All">("All");
  const visible = category === "All" ? products : products.filter((p) => p.category === category);

  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="section-shell">
          <p className="eyebrow">The Dessora range</p>
          <h1>Ready to serve. Built to sell.</h1>
          <p>
            Every dessert is individually portioned and finished to the same
            standard, batch after batch. Add the ones that fit your menu to your
            inquiry and we'll quote on exactly those.
          </p>
          <InquiryCta />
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
          Need something that isn't listed, such as custom flavours, event sizes or
          branded packaging? Mention it in your inquiry.
        </p>
      </section>

      <CtaBanner />
    </main>
  );
}
