// Allergens and spec-sheet details for each dessert.
// Fill these in when you have them. `null` shows "coming soon" on the site.
//
// allergens: e.g. ["Gluten", "Dairy", "Eggs", "Nuts"]
// portion:   e.g. "120 g per piece"
// shelfLife: e.g. "3 days chilled"
// storage:   e.g. "Keep refrigerated at 0–4°C"

export type ProductDetails = {
  allergens: string[] | null;
  portion: string | null;
  shelfLife: string | null;
  storage: string | null;
};

const empty = (): ProductDetails => ({ allergens: null, portion: null, shelfLife: null, storage: null });

export const productDetails: Record<string, ProductDetails> = {
  "blueberry-cheesecake": empty(),
  "san-sebastian-cheesecake": empty(),
  "chocolate-cupcake": empty(),
  "blue-velvet-cupcake": empty(),
  "carrot-walnut-cake": empty(),
  "fudge-brownie": empty(),
  "chocolate-chip-cookie": empty(),
  "cream-puff-pastry": empty(),
  "classic-tiramisu": empty(),
};

export function detailsFor(slug: string): ProductDetails {
  return productDetails[slug] ?? empty();
}
