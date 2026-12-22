import { gramMinimum, gramPresets, gramStep, piecePresets, pricingFor, quantityLabel } from "../data/prices";

// Preset quantities plus a free amount: pieces for cookies and brownies,
// grams for everything else.
export function QuantityPicker({
  slug,
  value,
  onChange,
}: {
  slug: string;
  value: number;
  onChange: (quantity: number) => void;
}) {
  const isPiece = pricingFor(slug).unit === "piece";
  const presets = isPiece ? piecePresets : gramPresets;
  const step = isPiece ? 1 : gramStep;
  const min = isPiece ? 1 : gramMinimum;

  return (
    <div className="quantity-picker">
      <div className="chip-row" role="group" aria-label={isPiece ? "How many pieces" : "How much"}>
        {presets.map((preset) => (
          <button
            type="button"
            key={preset}
            className={`chip ${value === preset ? "is-on" : ""}`}
            aria-pressed={value === preset}
            onClick={() => onChange(preset)}
          >
            {quantityLabel(slug, preset)}
          </button>
        ))}
      </div>
      <div className="stepper">
        <button type="button" aria-label="Less" onClick={() => onChange(Math.max(min, value - step))}>
          −
        </button>
        <label>
          <span className="visually-hidden">{isPiece ? "Pieces" : "Grams"}</span>
          <input
            type="number"
            inputMode="numeric"
            min={min}
            step={step}
            value={value}
            onChange={(e) => {
              const n = Math.round(Number(e.target.value));
              if (Number.isFinite(n) && n > 0) onChange(n);
            }}
            onBlur={() => onChange(Math.max(min, value))}
          />
          <span aria-hidden="true">{isPiece ? "pcs" : "g"}</span>
        </label>
        <button type="button" aria-label="More" onClick={() => onChange(value + step)}>
          +
        </button>
      </div>
    </div>
  );
}

export function defaultQuantity(slug: string): number {
  return pricingFor(slug).unit === "piece" ? piecePresets[1] : gramPresets[1];
}
