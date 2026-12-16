import type { Product } from "../data/site";
import { useInquiry } from "../lib/inquiry";

export function ProductCard({ product, compact = false }: { product: Product; compact?: boolean }) {
  const { isSelected, toggle } = useInquiry();
  const selected = isSelected(product.slug);

  return (
    <article className={`product-card ${selected ? "is-selected" : ""}`}>
      <div className="product-card-photo">
        <img
          src={product.image.src}
          alt={product.image.alt}
          width={product.image.width}
          height={product.image.height}
          loading="lazy"
          decoding="async"
        />
        <span className="product-card-category">{product.category}</span>
      </div>
      <div className="product-card-copy">
        <h3>{product.name}</h3>
        {!compact ? <p>{product.description}</p> : null}
        <button
          type="button"
          className="shortlist-button"
          aria-pressed={selected}
          onClick={() => toggle(product.slug)}
        >
          {selected ? "✓ On your inquiry" : "+ Add to inquiry"}
        </button>
      </div>
    </article>
  );
}
