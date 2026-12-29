import { Link } from "react-router";
import { Slogan } from "../components/Logo";
import { ProductCard } from "../components/ProductCard";
import { SectionHeading } from "../components/SectionHeading";
import { InquiryCta, OrderCta, WhatsAppLink } from "../components/WhatsAppButton";
import { useMode } from "../lib/audience";
import { InstagramSection } from "../components/InstagramSection";
import { featuredSlugs, products, segments } from "../data/site";

const heroPhotos = ["san-sebastian-cheesecake", "blue-velvet-cupcake", "classic-tiramisu"].map((slug) =>
  products.find((p) => p.slug === slug)!
);

const steps = [
  {
    title: "Tell us what you need",
    copy: "Shortlist products, share your volumes and where you're based. It takes two minutes.",
  },
  {
    title: "Get a tailored quote",
    copy: "We come back with pricing, minimums and a delivery schedule that suits your service.",
  },
  {
    title: "Fresh, on schedule",
    copy: "Desserts arrive ready to plate or display, on the days you need them, across Bahrain.",
  },
];

export function Home() {
  return useMode() === "individual" ? <IndividualHome /> : <BusinessHome />;
}

const individualFeatured = ["chocolate-chip-cookie", "fudge-brownie", "san-sebastian-cheesecake", "classic-tiramisu"];

const individualSteps = [
  {
    title: "Pick your desserts",
    copy: "Cookies, brownies, cupcakes and pastries by the piece. San Sebastián cheesecake and tiramisu by weight.",
  },
  {
    title: "Place your order",
    copy: "You get an order number straight away, and we confirm it with you on WhatsApp.",
  },
  {
    title: "Collect or get it delivered",
    copy: "We confirm the time. Pay by BenefitPay, or cash on pickup.",
  },
];

function IndividualHome() {
  return (
    <main id="main-content">
      <section className="hero">
        <div className="section-shell hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Fresh desserts · Bahrain</p>
            <h1>Baked fresh, made to order.</h1>
            <p className="hero-lede">
              Cookies, brownies, cupcakes and pastries by the piece, San Sebastián cheesecake and tiramisu by weight.
              Choose what you'd like and place your order in a minute.
            </p>
            <div className="button-row">
              <Link className="button button-primary" to="/products">
                See the menu <span aria-hidden="true">→</span>
              </Link>
              <WhatsAppLink className="button button-ghost" label="Ask us on WhatsApp" />
            </div>
          </div>
          <div className="hero-collage">
            {["chocolate-chip-cookie", "fudge-brownie", "classic-tiramisu"].map((slug, i) => {
              const p = products.find((x) => x.slug === slug)!;
              return (
                <Link
                  to={`/products/${p.slug}`}
                  className={`hero-photo hero-photo-${i + 1}`}
                  key={p.slug}
                  aria-label={`Order ${p.name}`}
                >
                  <img
                    src={p.image.src}
                    alt=""
                    width={p.image.width}
                    height={p.image.height}
                    fetchPriority={i === 0 ? "high" : undefined}
                  />
                  <span className="hero-photo-label">{p.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-shell section-pad">
        <SectionHeading
          eyebrow="Favourites"
          title="Start with these."
          copy="Tap any dessert to choose how much you'd like."
          action={{ href: "/products", label: "See the full menu" }}
        />
        <div className="product-grid is-featured">
          {individualFeatured.map((slug) => {
            const product = products.find((p) => p.slug === slug)!;
            return <ProductCard product={product} key={slug} compact />;
          })}
        </div>
      </section>

      <section className="section-shell section-pad">
        <SectionHeading eyebrow="How it works" title="Three steps to dessert." />
        <ol className="steps">
          {individualSteps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </li>
          ))}
        </ol>
      </section>

      <InstagramSection />

      <CtaBanner />
    </main>
  );
}

function BusinessHome() {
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
              Dessora supplies cafés, restaurants, hotels and businesses with ready-to-serve cheesecakes, cupcakes,
              bakes and classics, made in batches and delivered fresh.
            </p>
            <div className="button-row">
              <InquiryCta />
              <Link className="button button-ghost" to="/products">
                View the range
              </Link>
            </div>
          </div>
          <div className="hero-collage">
            {heroPhotos.map((p, i) => (
              <Link
                to={`/products/${p.slug}`}
                className={`hero-photo hero-photo-${i + 1}`}
                key={p.slug}
                aria-label={p.name}
              >
                <img
                  src={p.image.src}
                  alt=""
                  width={p.image.width}
                  height={p.image.height}
                  fetchPriority={i === 0 ? "high" : undefined}
                />
                <span className="hero-photo-label">{p.name}</span>
              </Link>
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

      <InstagramSection />

      <CtaBanner />
    </main>
  );
}

export function CtaBanner() {
  const mode = useMode();
  if (mode === "individual") {
    return (
      <section className="cta-banner">
        <div className="cta-card section-shell">
          <div>
            <p className="eyebrow">Order now</p>
            <h2>Something sweet, soon.</h2>
            <p>Pick your desserts, place your order and we'll confirm it on WhatsApp.</p>
          </div>
          <div className="cta-actions">
            <OrderCta />
            <WhatsAppLink />
          </div>
        </div>
      </section>
    );
  }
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
