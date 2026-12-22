import { SectionHeading } from "../components/SectionHeading";
import { brand } from "../data/site";
import { useMode } from "../lib/audience";
import { CtaBanner } from "./Home";

const values = [
  {
    title: "Consistency you can plan around",
    copy: "The same recipe, portion and finish every time, so what's on your counter matches what's on your menu.",
  },
  {
    title: "Small-batch quality at trade scale",
    copy: "We still bake in considered batches. Volume never comes at the cost of flavour or texture.",
  },
  {
    title: "A partner, not just a supplier",
    copy: "Direct contact with the people who bake for you, from your first inquiry to your hundredth delivery.",
  },
];

export function About() {
  const mode = useMode();
  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="section-shell">
          <p className="eyebrow">About · Est. {brand.established}</p>
          <h1>{brand.tagline}.</h1>
          <p>
            {mode === "individual"
              ? "Dessora is a Bahraini dessert kitchen. We bake in small batches and make every order fresh, whether it's a box of cookies for tonight or a cheesecake for the weekend."
              : "Dessora is a Bahraini dessert supplier. We bake for the businesses that serve them, so every café, restaurant and hotel we work with can offer desserts worth talking about."}
          </p>
        </div>
      </section>

      <section className="section-shell section-pad about-story">
        <div>
          <p className="eyebrow">Our story</p>
          <h2>Small-batch roots. Supplier standards.</h2>
        </div>
        <div className="about-story-copy">
          <p>
            Dessora grew out of a small-batch kitchen in Bahrain, where every
            dessert was made to order and finished by hand. As more businesses
            asked to stock what we made, we built Dessora around them.
          </p>
          <p>
            Today our range is designed for trade: individually portioned,
            consistently finished and ready to serve the moment it arrives. The
            care stayed the same. The scale is what changed.
          </p>
        </div>
      </section>

      <section className="segments-band section-pad">
        <div className="section-shell">
          <SectionHeading
            eyebrow="What we stand for"
            title="Sweetness, supplied properly."
            copy="Three things we hold ourselves to with every account we supply."
          />
          <div className="segment-grid is-three">
            {values.map((value, i) => (
              <article className="segment-card" key={value.title}>
                <span>0{i + 1}</span>
                <h3>{value.title}</h3>
                <p>{value.copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner />
    </main>
  );
}
