// Prices for INDIVIDUAL customers, in Bahraini Dinar (BD).
//
// Cookies and brownies are sold per piece; everything else is sold by weight.
// `null` means "price not set yet": the site shows "Price coming soon", the
// order still works, and the WhatsApp message says the total will be confirmed.
// To set a price, replace `null` with a number, e.g. pricePerPiece: 0.5
//
// Business customers never see these: they send an inquiry and get a quote.

export type Pricing =
  | { unit: "piece"; pricePerPiece: number | null }
  | { unit: "gram"; pricePerKg: number | null };

export const individualPricing: Record<string, Pricing> = {
  // ---- per piece ----
  "chocolate-chip-cookie": { unit: "piece", pricePerPiece: null },
  "fudge-brownie": { unit: "piece", pricePerPiece: null },

  // ---- by weight (price per kilogram; 500 g costs half) ----
  "blueberry-cheesecake": { unit: "gram", pricePerKg: null },
  "san-sebastian-cheesecake": { unit: "gram", pricePerKg: null },
  "chocolate-cupcake": { unit: "gram", pricePerKg: null },
  "blue-velvet-cupcake": { unit: "gram", pricePerKg: null },
  "carrot-walnut-cake": { unit: "gram", pricePerKg: null },
  "cream-puff-pastry": { unit: "gram", pricePerKg: null },
  "classic-tiramisu": { unit: "gram", pricePerKg: null },
};

// Smallest total an individual order can be placed for (only checked once
// every item in the order has a price).
export const individualMinimumOrderBD = 6;

export const piecePresets = [1, 6, 12];
export const gramPresets = [250, 500, 1000];
export const gramStep = 50;
export const gramMinimum = 100;

export function pricingFor(slug: string): Pricing {
  return individualPricing[slug] ?? { unit: "gram", pricePerKg: null };
}

/** Price for `quantity` (pieces or grams). null if the price isn't set. */
export function linePrice(slug: string, quantity: number): number | null {
  const p = pricingFor(slug);
  if (p.unit === "piece") return p.pricePerPiece === null ? null : p.pricePerPiece * quantity;
  return p.pricePerKg === null ? null : (p.pricePerKg * quantity) / 1000;
}

export function formatBD(amount: number): string {
  return `${amount.toFixed(3)} BD`;
}

export function unitPriceLabel(slug: string): string {
  const p = pricingFor(slug);
  if (p.unit === "piece") return p.pricePerPiece === null ? "Price coming soon" : `${formatBD(p.pricePerPiece)} / piece`;
  return p.pricePerKg === null ? "Price coming soon" : `${formatBD(p.pricePerKg)} / kg`;
}

export function quantityLabel(slug: string, quantity: number): string {
  const p = pricingFor(slug);
  if (p.unit === "piece") return `${quantity} piece${quantity === 1 ? "" : "s"}`;
  return quantity >= 1000 && quantity % 1000 === 0 ? `${quantity / 1000} kg` : `${quantity} g`;
}

export function unitWord(slug: string): string {
  return pricingFor(slug).unit === "piece" ? "Sold per piece" : "Sold by weight";
}
