import { Link } from "react-router-dom";
import type { Product } from "../data/site";
import { unitPriceLabel, unitWord } from "../data/prices";
import { useInquiry } from "../lib/inquiry";
import { useMode } from "../lib/audience";

export function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const mode = useMode();
  const { isSelected, toggle } = useInquiry();
  const selected = mode === "business" && isSelected(product.slug);
  const href = `/products/${product.slug}`;

  return (
    <article className={`product-card ${selected ? "is-selected" : ""}`}>
      {/* The photo opens the product's ordering page */}
      <Link className="product-card-photo" to={href} aria-label={`Open ${product.name}`}>
        <img
          src={product.image.src}
          alt={product.image.alt}
          width={product.image.width}
          height={product.image.height}
          loading="lazy"
          decoding="async"
        />
        <span className="product-card-category">{product.category}</span>
      </Link>
      <div className="product-card-copy">
        <h3>
          <Link to={href}>{product.name}</Link>
        </h3>
        {!compact ? <p>{product.description}</p> : null}
        {mode === "individual" ? (
          <>
            <p className="product-card-price">
              <strong>{unitPriceLabel(product.slug)}</strong>
              <span>{unitWord(product.slug)}</span>
            </p>
            <Link className="shortlist-button" to={href}>
              Order <span aria-hidden="true">→</span>
            </Link>
          </>
        ) : (
          <button
            type="button"
            className="shortlist-button"
            aria-pressed={selected}
            onClick={() => toggle(product.slug)}
          >
            {selected ? "✓ On your inquiry" : "+ Add to inquiry"}
          </button>
        )}
      </div>
    </article>
  );
}
