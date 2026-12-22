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
  if (slug === "mixed-box") return { unit: "piece", pricePerPiece: null };
  return individualPricing[slug] ?? { unit: "gram", pricePerKg: null };
}

/** Price of a mixed box from its contents (slug -> pieces). null if any price is missing. */
export function mixPrice(mix: Record<string, number>): number | null {
  let total = 0;
  for (const [slug, count] of Object.entries(mix)) {
    const p = individualPricing[slug];
    if (!p || p.unit !== "piece" || p.pricePerPiece === null) return null;
    total += p.pricePerPiece * count;
  }
  return total;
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

// ---- Delivery fees (BD) ----
// Every area pays the standard fee unless it has its own fee below, and
// delivery is free once the desserts come to the free-delivery amount.
// (2 BD, free over 15 BD: carried over from the old site's order rules.)
export const standardDeliveryFee = 2;
export const freeDeliveryOver = 15;
export const deliveryAreas: { area: string; fee: number | null }[] = [
  { area: "Manama", fee: null },
  { area: "Seef", fee: null },
  { area: "Juffair", fee: null },
  { area: "Adliya", fee: null },
  { area: "Muharraq", fee: null },
  { area: "Amwaj", fee: null },
  { area: "Hidd", fee: null },
  { area: "Isa Town", fee: null },
  { area: "Riffa", fee: null },
  { area: "Hamad Town", fee: null },
  { area: "A'ali", fee: null },
  { area: "Saar", fee: null },
  { area: "Budaiya", fee: null },
  { area: "Janabiya", fee: null },
  { area: "Tubli", fee: null },
  { area: "Sitra", fee: null },
  { area: "Zallaq", fee: null },
  { area: "Awali", fee: null },
];
export const otherAreaLabel = "Other area";

/** null for "Other area" (confirmed on WhatsApp). */
export function deliveryFeeFor(area: string, dessertsTotal: number, allPriced: boolean): number | null {
  if (area === otherAreaLabel) return null;
  if (allPriced && dessertsTotal >= freeDeliveryOver) return 0;
  return deliveryAreas.find((a) => a.area === area)?.fee ?? standardDeliveryFee;
}

// ---- Notice: the earliest day an order can be for (1 = tomorrow). ----
export const orderNoticeDays = 1;

// ---- Gift box add-on (BD). null = "price confirmed on WhatsApp". ----
export const giftBoxPrice: number | null = null;

// ---- Mixed box of cookies and brownies, charged at the per-piece prices. ----
export const mixedBoxSlug = "mixed-box";
export const mixedBoxSizes = [6, 12];
export const mixedBoxFlavours = ["chocolate-chip-cookie", "fudge-brownie"];

/** Earliest date (YYYY-MM-DD, local time) an order can be for. */
export function earliestOrderDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + orderNoticeDays);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
