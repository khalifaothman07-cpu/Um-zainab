import { useState } from "react";
import { ProductCard } from "../components/ProductCard";
import { PrimaryCta } from "../components/WhatsAppButton";
import { useMode } from "../lib/audience";
import { individualMinimumOrderBD, formatBD } from "../data/prices";
import { Link } from "react-router";
import { asset } from "../data/site";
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
                Cookies, brownies, cupcakes, pastries, mini cakes and individual cheesecakes are sold by the piece. San
                Sebastián cheesecake and tiramisu are sold by weight. Tap a dessert to choose how much. Minimum order{" "}
                {formatBD(individualMinimumOrderBD)}.
              </p>
            </>
          ) : (
            <>
              <p className="eyebrow">The Dessora range</p>
              <h1>Ready to serve. Built to sell.</h1>
              <p>
                Every dessert is individually portioned and finished to the same standard, batch after batch. Add the
                ones that fit your menu to your inquiry and we'll quote on exactly those.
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
          {mode === "individual" && (category === "All" || category === "Cakes & Bakes") ? (
            <article className="product-card mixed-card">
              <Link className="product-card-photo" to="/mixed-box" aria-label="Open Mixed box">
                <img
                  src={asset("images/products/chocolate-chip-cookie.jpg")}
                  alt="Cookies and brownies"
                  width={1200}
                  height={900}
                  loading="lazy"
                />
                <span className="product-card-category">Mix &amp; match</span>
              </Link>
              <div className="product-card-copy">
                <h3>
                  <Link to="/mixed-box">Mixed box</Link>
                </h3>
                <p>Cookies and brownies together in a box of 6 or 12, as many of each as you like.</p>
                <Link className="shortlist-button" to="/mixed-box">
                  Build a box <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ) : null}
          {visible.map((product) => (
            <ProductCard product={product} key={product.slug} />
          ))}
        </div>
        <p className="range-note">
          {mode === "individual"
            ? "Planning a party? Add a note to your order, or ask us on WhatsApp."
            : "Need something that isn't listed, such as custom flavours, event sizes or branded packaging? Mention it in your inquiry."}
        </p>
        {mode === "business" ? (
          <p className="range-note spec-note">
            Need portion sizes, shelf life and allergens for your team?{" "}
            <Link to="/spec-sheet">Open the spec sheet</Link>.
          </p>
        ) : null}
      </section>

      <CtaBanner />
    </main>
  );
}
