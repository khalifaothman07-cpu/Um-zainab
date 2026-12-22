import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ProductCard } from "../components/ProductCard";
import { QuantityPicker, defaultQuantity } from "../components/QuantityPicker";
import { formatBD, linePrice, quantityLabel, unitPriceLabel, unitWord } from "../data/prices";
import { products } from "../data/site";
import { useMode } from "../lib/audience";
import { useInquiry } from "../lib/inquiry";
import { useOrder } from "../lib/order";
import { NotFound } from "./NotFound";

export function ProductPage() {
  const { slug = "" } = useParams();
  const product = products.find((p) => p.slug === slug);
  const mode = useMode();
  if (!product) return <NotFound />;

  const more = products.filter((p) => p.slug !== product.slug && p.category === product.category).slice(0, 3);
  const fill = products.filter((p) => p.slug !== product.slug && !more.includes(p)).slice(0, 3 - more.length);

  return (
    <main id="main-content">
      <section className="section-shell product-page">
        <Link className="text-link back-link" to="/products">
          <span aria-hidden="true">←</span> {mode === "individual" ? "Back to the menu" : "Back to products"}
        </Link>
        <div className="product-page-grid">
          <figure className="product-page-photo">
            <img src={product.image.src} alt={product.image.alt} width={product.image.width} height={product.image.height} />
          </figure>
          <div className="product-page-copy">
            <p className="eyebrow">{product.category}</p>
            <h1>{product.name}</h1>
            <p className="product-page-desc">{product.description}</p>
            {mode === "individual" ? (
              <IndividualOrderPanel slug={product.slug} name={product.name} />
            ) : (
              <BusinessInquiryPanel slug={product.slug} />
            )}
          </div>
        </div>
      </section>

      <section className="section-shell section-pad product-page-more">
        <h2>{mode === "individual" ? "You might also like" : "Pairs well on the counter"}</h2>
        <div className="product-grid">
          {[...more, ...fill].map((p) => (
            <ProductCard product={p} key={p.slug} compact />
          ))}
        </div>
      </section>
    </main>
  );
}

function IndividualOrderPanel({ slug, name }: { slug: string; name: string }) {
  const navigate = useNavigate();
  const { add } = useOrder();
  const [quantity, setQuantity] = useState(() => defaultQuantity(slug));
  const [added, setAdded] = useState(false);
  const price = linePrice(slug, quantity);

  return (
    <div className="order-panel">
      <p className="order-panel-price">
        <strong>{unitPriceLabel(slug)}</strong>
        <span>{unitWord(slug)}</span>
      </p>
      <QuantityPicker
        slug={slug}
        value={quantity}
        onChange={(q) => {
          setQuantity(q);
          setAdded(false);
        }}
      />
      <p className="order-panel-line">
        {quantityLabel(slug, quantity)} · {price === null ? "price confirmed on WhatsApp" : formatBD(price)}
      </p>
      <div className="button-row">
        <button
          type="button"
          className="button button-primary"
          onClick={() => {
            add(slug, quantity);
            navigate("/order");
          }}
        >
          Place order <span aria-hidden="true">→</span>
        </button>
        <button
          type="button"
          className="button button-ghost"
          onClick={() => {
            add(slug, quantity);
            setAdded(true);
          }}
        >
          Add and keep browsing
        </button>
      </div>
      {added ? (
        <p className="order-panel-added" role="status">
          Added {quantityLabel(slug, quantity)} of {name}. <Link to="/order">View your order</Link>
        </p>
      ) : null}
    </div>
  );
}

function BusinessInquiryPanel({ slug }: { slug: string }) {
  const navigate = useNavigate();
  const { isSelected, toggle } = useInquiry();
  const selected = isSelected(slug);

  return (
    <div className="order-panel">
      <p className="order-panel-price">
        <strong>Trade pricing on request</strong>
        <span>Quoted per account, based on your products and volumes</span>
      </p>
      <div className="button-row">
        <button
          type="button"
          className="button button-primary"
          onClick={() => {
            if (!selected) toggle(slug);
            navigate("/wholesale");
          }}
        >
          Send an inquiry <span aria-hidden="true">→</span>
        </button>
        <button type="button" className="button button-ghost" aria-pressed={selected} onClick={() => toggle(slug)}>
          {selected ? "✓ On your inquiry" : "+ Add to inquiry"}
        </button>
      </div>
    </div>
  );
}
