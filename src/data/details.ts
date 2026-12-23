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

// Every dessert uses the same base ingredients (flour, eggs, butter, milk,
// sugar, chocolate…), from the owner's ingredient sheet, Dec 23.
const baseAllergens = ["Gluten (wheat)", "Eggs", "Milk"];
const withBase = (extra: string[] = []): ProductDetails => ({ ...empty(), allergens: [...baseAllergens, ...extra] });

export const productDetails: Record<string, ProductDetails> = {
  "blueberry-cheesecake": withBase(),
  "san-sebastian-cheesecake": withBase(),
  "chocolate-cupcake": withBase(),
  "blue-velvet-cupcake": withBase(),
  "carrot-walnut-cake": withBase(["Tree nuts (walnuts)"]),
  "fudge-brownie": withBase(),
  "chocolate-chip-cookie": withBase(),
  "cream-puff-pastry": withBase(),
  "classic-tiramisu": withBase(),
};

export function detailsFor(slug: string): ProductDetails {
  return productDetails[slug] ?? empty();
}
