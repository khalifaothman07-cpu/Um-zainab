// Prices for INDIVIDUAL customers, in Bahraini Dinar (BD).
//
// Cookies and brownies are sold per piece; everything else is sold by weight.
// `null` means "price not set yet": the site shows "Price coming soon", the
// order still works, and the WhatsApp message says the total will be confirmed.
// To set a price, replace `null` with a number, e.g. pricePerPiece: 0.5
//
// Business customers never see these: they send an inquiry and get a quote.

export type Pricing = { unit: "piece"; pricePerPiece: number | null } | { unit: "gram"; pricePerKg: number | null };

import { isPreview } from "../lib/env";

// Made-up prices used ONLY in the preview and demo file, so the totals and VAT
// can be shown working. The live site never uses these.
const samplePricing: Record<string, Pricing> = {
  "chocolate-chip-cookie": { unit: "piece", pricePerPiece: 0.5 },
  "fudge-brownie": { unit: "piece", pricePerPiece: 0.75 },
  "chocolate-cupcake": { unit: "piece", pricePerPiece: 0.8 },
  "blue-velvet-cupcake": { unit: "piece", pricePerPiece: 0.8 },
  "cream-puff-pastry": { unit: "piece", pricePerPiece: 0.6 },
  "blueberry-cheesecake": { unit: "piece", pricePerPiece: 1.5 },
  "carrot-walnut-cake": { unit: "piece", pricePerPiece: 1.8 },
  "san-sebastian-cheesecake": { unit: "gram", pricePerKg: 12 },
  "classic-tiramisu": { unit: "gram", pricePerKg: 10 },
};

const realPricing: Record<string, Pricing> = {
  // ---- per piece: single-serve items ----
  "chocolate-chip-cookie": { unit: "piece", pricePerPiece: null },
  "fudge-brownie": { unit: "piece", pricePerPiece: null },
  "chocolate-cupcake": { unit: "piece", pricePerPiece: null },
  "blue-velvet-cupcake": { unit: "piece", pricePerPiece: null },
  "cream-puff-pastry": { unit: "piece", pricePerPiece: null },
  "blueberry-cheesecake": { unit: "piece", pricePerPiece: null }, // individual cheesecake
  "carrot-walnut-cake": { unit: "piece", pricePerPiece: null }, // mini two-layer cake

  // ---- by weight (price per kilogram; 500 g costs half): cut from a whole cake or tray ----
  "san-sebastian-cheesecake": { unit: "gram", pricePerKg: null },
  "classic-tiramisu": { unit: "gram", pricePerKg: null },
};

export const individualPricing: Record<string, Pricing> = isPreview ? samplePricing : realPricing;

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
  if (p.unit === "piece")
    return p.pricePerPiece === null ? "Price coming soon" : `${formatBD(p.pricePerPiece)} / piece`;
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
// 1 BD everywhere, 2.5 BD to Diyar Al Muharraq and Durrat Al Bahrain (the
// owner's rule, Dec 25). Delivery is free once the desserts come to the
// free-delivery amount. Keep these in step with the delivery_fees table in
// Supabase, which works out the fee on each order.
export const freeDeliveryOver: number | null = 15;
export const standardDeliveryFee = 1;
export const deliveryRings: { fee: number; areas: string[] }[] = [
  {
    fee: 1,
    areas: [
      "East Riffa",
      "West Riffa",
      "Riffa Views",
      "Bukuwara",
      "Hajiyat",
      "Al Hunainiyah",
      "Isa Town",
      "A'ali",
      "Awali",
      "Hamad Town",
      "Sanad",
      "Askar",
      "Eker",
      "Nuwaidrat",
      "Ma'ameer",
      "Jurdab",
      "Salmabad",
      "Tubli",
      "Sitra",
      "Jaw",
      "Zallaq",
      "Sakhir",
      "Buri",
      "Dar Kulaib",
      "Shahrakan",
      "Jid Ali",
      "Kawarah",
      "Manama",
      "Adliya",
      "Juffair",
      "Seef",
      "Hoora",
      "Gudaibiya",
      "Zinj",
      "Mahooz",
      "Umm Al Hassam",
      "Gufool",
      "Salmaniya",
      "Bilad Al Qadeem",
      "Sanabis",
      "Jidhafs",
      "Karbabad",
      "Karranah",
      "Saar",
      "Janabiya",
      "Budaiya",
      "Barbar",
      "Bani Jamra",
      "Diraz",
      "Hamala",
      "Muharraq",
      "Arad",
      "Hidd",
      "Busaiteen",
      "Amwaj",
      "Galali",
      "Samaheej",
      "Al Dair",
      "Dilmunia",
    ],
  },
  { fee: 2.5, areas: ["Diyar Al Muharraq", "Durrat Al Bahrain"] },
];
/** Every area, A to Z, for the checkout list. */
export const deliveryAreas: { area: string; fee: number }[] = deliveryRings
  .flatMap((r) => r.areas.map((area) => ({ area, fee: r.fee })))
  .sort((a, b) => a.area.localeCompare(b.area));
export const lowestDeliveryFee = Math.min(...deliveryRings.map((r) => r.fee));
export const farDeliveryFee = Math.max(...deliveryRings.map((r) => r.fee));
export const farDeliveryAreas = deliveryRings.find((r) => r.fee === farDeliveryFee)?.areas ?? [];

// ---- VAT ----
// Bahrain VAT, worked out on the desserts plus delivery. Shown in the preview
// only until vatLive is switched on (the owner asked to hold it, Dec 25).
export const vatRate = 0.1;
export const vatLive = false;

// ---- Business inquiry quantities (lists to pick from) ----
export const businessPieceOptions = [12, 24, 36, 48, 60, 100, 150, 200];
export const businessGramOptions = [1000, 2000, 3000, 5000, 10000];

/** null until an area is picked. */
export function deliveryFeeFor(area: string, dessertsTotal: number, allPriced: boolean): number | null {
  const fee = deliveryAreas.find((a) => a.area === area)?.fee;
  if (fee === undefined) return null;
  if (allPriced && freeDeliveryOver !== null && dessertsTotal >= freeDeliveryOver) return 0;
  return fee;
}

// ---- Notice: the earliest day an order can be for (1 = tomorrow). ----
export const orderNoticeDays = 1;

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
