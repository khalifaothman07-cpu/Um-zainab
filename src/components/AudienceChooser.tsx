import { products } from "../data/site";
import { useAudience, type Audience } from "../lib/audience";
import { Logo } from "./Logo";
import { LanguageSwitch } from "../lib/i18n";

const options: { value: Audience; title: string; copy: string; action: string; photo: string }[] = [
  {
    value: "individual",
    title: "For me",
    copy: "Single desserts by the piece, cheesecake and tiramisu by weight. Order for yourself, your family or a gathering.",
    action: "Shop desserts",
    photo: "chocolate-chip-cookie",
  },
  {
    value: "business",
    title: "For my business",
    copy: "Wholesale supply for cafés, restaurants, hotels and offices. Send an inquiry and we'll send you pricing.",
    action: "Wholesale inquiry",
    photo: "san-sebastian-cheesecake",
  },
];

// The start page: asks who the visitor is shopping for, then tailors the site.
export function AudienceChooser() {
  const { setAudience } = useAudience();

  return (
    <main id="main-content" className="chooser">
      <div className="chooser-inner section-shell">
        <div className="chooser-top">
          <Logo className="chooser-logo" />
          <LanguageSwitch />
        </div>
        <h1>Who are you ordering for?</h1>
        <p className="chooser-lede">
          Pick one and we'll show you the right prices and ordering. You can switch any time from the top of the page.
        </p>
        <div className="chooser-options">
          {options.map((option) => {
            const product = products.find((p) => p.slug === option.photo)!;
            return (
              <button
                type="button"
                key={option.value}
                className={`chooser-card is-${option.value}`}
                onClick={() => setAudience(option.value)}
              >
                <span className="chooser-photo">
                  <img src={product.image.src} alt="" width={product.image.width} height={product.image.height} />
                </span>
                <span className="chooser-copy">
                  <strong>{option.title}</strong>
                  <span>{option.copy}</span>
                  <em>
                    {option.action} <span aria-hidden="true">→</span>
                  </em>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}

export function AudienceSwitch({ onSwitch }: { onSwitch?: () => void }) {
  const { audience, setAudience } = useAudience();
  return (
    <div className="audience-switch" role="group" aria-label="Shopping for">
      {(["individual", "business"] as const).map((value) => (
        <button
          type="button"
          key={value}
          aria-pressed={audience === value}
          className={audience === value ? "is-on" : ""}
          onClick={() => {
            setAudience(value);
            onSwitch?.();
          }}
        >
          {value === "individual" ? "For me" : "Business"}
        </button>
      ))}
    </div>
  );
}
