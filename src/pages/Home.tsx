import { Link } from "react-router-dom";
import { Slogan } from "../components/Logo";
import { ProductCard } from "../components/ProductCard";
import { SectionHeading } from "../components/SectionHeading";
import { InquiryCta, WhatsAppLink } from "../components/WhatsAppButton";
import { featuredSlugs, products, segments } from "../data/site";

const heroPhotos = ["san-sebastian-cheesecake", "blue-velvet-cupcake", "classic-tiramisu"]
  .map((slug) => products.find((p) => p.slug === slug)!);

const steps = [
  {
    title: "Tell us what you need",
    copy: "Shortlist products, share your volumes and where you're based. It takes two minutes.",
  },
  {
    title: "Get a tailored quote",
    copy: "We come back with trade pricing, minimums and a delivery schedule that suits your service.",
  },
  {
    title: "Fresh, on schedule",
    copy: "Desserts arrive ready to plate or display, on the days you need them, across Bahrain.",
  },
];

export function Home() {
  return (
    <main id="main-content">
      <section className="hero">
        <div className="section-shell hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Wholesale desserts · Bahrain</p>
            <h1>
              <Slogan className="hero-slogan" />
            </h1>
            <p className="hero-lede">
              Dessora supplies cafés, restaurants, hotels and businesses with
              ready-to-serve cheesecakes, cupcakes, bakes and classics, made in
              small batches and delivered fresh.
            </p>
            <div className="button-row">
              <InquiryCta />
              <Link className="button button-ghost" to="/products">
                View the range
              </Link>
            </div>
          </div>
          <div className="hero-collage" aria-hidden="true">
            {heroPhotos.map((p, i) => (
              <figure className={`hero-photo hero-photo-${i + 1}`} key={p.slug}>
                <img src={p.image.src} alt="" width={p.image.width} height={p.image.height} fetchPriority={i === 0 ? "high" : undefined} />
                <figcaption>{p.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="marquee" aria-label="Our range">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <p key={copy} aria-hidden={copy === 1}>
              {products.map((p) => (
                <span key={p.slug}>
                  {p.name} <b aria-hidden="true">✦</b>
                </span>
              ))}
            </p>
          ))}
        </div>
      </section>

      <section className="section-shell section-pad">
        <SectionHeading
          eyebrow="The range"
          title="Nine desserts your customers will come back for."
          copy="Individually portioned, consistently finished and ready to serve. Shortlist anything that fits your menu."
          action={{ href: "/products", label: "See all products" }}
        />
        <div className="product-grid is-featured">
          {featuredSlugs.map((slug) => {
            const product = products.find((p) => p.slug === slug)!;
            return <ProductCard product={product} key={slug} compact />;
          })}
        </div>
      </section>

      <section className="segments-band section-pad">
        <div className="section-shell">
          <SectionHeading
            eyebrow="Who we supply"
            title="Your dessert counter, handled."
            copy="We take care of the baking so you can focus on your guests."
          />
          <div className="segment-grid">
            {segments.map((segment, i) => (
              <article className="segment-card" key={segment.title}>
                <span>0{i + 1}</span>
                <h3>{segment.title}</h3>
                <p>{segment.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell section-pad">
        <SectionHeading eyebrow="How it works" title="From inquiry to display case." />
        <ol className="steps">
          {steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </li>
          ))}
        </ol>
      </section>

      <CtaBanner />
    </main>
  );
}

export function CtaBanner() {
  return (
    <section className="cta-banner">
      <div className="cta-card section-shell">
        <div>
          <p className="eyebrow">Trade accounts</p>
          <h2>Let's stock your counter.</h2>
          <p>Tell us about your business and we'll send pricing, minimums and delivery options.</p>
        </div>
        <div className="cta-actions">
          <InquiryCta />
          <WhatsAppLink />
        </div>
      </div>
    </section>
  );
}
