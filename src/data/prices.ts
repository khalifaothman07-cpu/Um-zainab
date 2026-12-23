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
// From Riffa: 0.5 BD inside Riffa, then 0.5 BD more for each ring of areas
// further out (the owner's rule, Dec 23). Delivery is free once the desserts
// come to the free-delivery amount. Keep these in step with the
// delivery_fees table in Supabase, which works out the fee on each order.
export const freeDeliveryOver: number | null = 15;
export const deliveryRings: { fee: number; areas: string[] }[] = [
  { fee: 0.5, areas: ["East Riffa", "West Riffa", "Riffa Views", "Bukuwara", "Hajiyat", "Al Hunainiyah"] },
  {
    fee: 1,
    areas: ["Isa Town", "A'ali", "Awali", "Hamad Town", "Sanad", "Askar", "Eker", "Nuwaidrat", "Ma'ameer", "Jurdab", "Salmabad"],
  },
  { fee: 1.5, areas: ["Tubli", "Sitra", "Jaw", "Zallaq", "Sakhir", "Buri", "Dar Kulaib", "Shahrakan", "Jid Ali", "Kawarah"] },
  {
    fee: 2,
    areas: [
      "Manama", "Adliya", "Juffair", "Seef", "Hoora", "Gudaibiya", "Zinj", "Mahooz", "Umm Al Hassam", "Gufool",
      "Salmaniya", "Bilad Al Qadeem", "Sanabis", "Jidhafs", "Karbabad", "Karranah", "Saar", "Janabiya", "Budaiya",
      "Barbar", "Bani Jamra", "Diraz", "Hamala", "Muharraq", "Arad", "Hidd", "Busaiteen",
    ],
  },
  { fee: 2.5, areas: ["Diyar Al Muharraq", "Durrat Al Bahrain", "Amwaj", "Galali", "Samaheej", "Al Dair", "Dilmunia"] },
];
/** Every area, A to Z, for the checkout list. */
export const deliveryAreas: { area: string; fee: number }[] = deliveryRings
  .flatMap((r) => r.areas.map((area) => ({ area, fee: r.fee })))
  .sort((a, b) => a.area.localeCompare(b.area));
export const lowestDeliveryFee = Math.min(...deliveryRings.map((r) => r.fee));

/** null until an area is picked. */
export function deliveryFeeFor(area: string, dessertsTotal: number, allPriced: boolean): number | null {
  const fee = deliveryAreas.find((a) => a.area === area)?.fee;
  if (fee === undefined) return null;
  if (allPriced && freeDeliveryOver !== null && dessertsTotal >= freeDeliveryOver) return 0;
  return fee;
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
