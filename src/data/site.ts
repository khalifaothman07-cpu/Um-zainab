export const brand = {
  name: "Dessora",
  tagline: "The Aura of Desserts",
  slogan: "Sweetness, Supplied.",
  established: 2025,
  cr: "750909340",
};

// Where customers send BenefitPay payments. Fill in one or both; with both
// null the "pay with BenefitPay" box after ordering stays hidden.
export const benefitPayNumber: string | null = null; // mobile number, e.g. "+973 3XXX XXXX"
export const benefitPayIban: string | null = null; // IBAN, e.g. "BH.."

export const whatsappNumberDisplay = "+973 3946 8111";
export const whatsappUrl = "https://wa.me/97339468111";
export const instagramHandle = "dessora_bh";
export const instagramUrl = `https://www.instagram.com/${instagramHandle}/`;
/** Opens a direct message to the account in the Instagram app. */
export const instagramDmUrl = `https://ig.me/m/${instagramHandle}`;

// Instagram posts to show on the home page. Paste the link of any post or
// reel (from the post's ⋯ menu > Copy link), newest first. With none listed,
// the home page shows a follow card instead.
export const instagramPosts: string[] = [
  // "https://www.instagram.com/p/XXXXXXXXXXX/",
];

export function whatsappLink(message: string): string {
  return `${whatsappUrl}?text=${encodeURIComponent(message)}`;
}

// Extra ways to sign in. Each needs switching on in Supabase first
// (Authentication > Providers), then set it to true here.
export const signInOptions = {
  google: false, // free: needs a Google Cloud OAuth client
  phone: false, // texted codes: needs an SMS provider such as Twilio (paid per text)
};

// Each audience gets its own opening WhatsApp message.
export const whatsappMessages = {
  individual: "Hello Dessora, I'd like to order some desserts.",
  business: "Hello Dessora, I'd like to ask about wholesale dessert supply for my business.",
} as const;

/** @deprecated use whatsappMessages.business */
export const defaultWhatsappMessage = whatsappMessages.business;

export const navigationFor = {
  individual: [
    { href: "/", label: "Home" },
    { href: "/products", label: "Menu" },
    { href: "/about", label: "About" },
    { href: "/order", label: "Your order" },
  ],
  business: [
    { href: "/", label: "Home" },
    { href: "/products", label: "Products" },
    { href: "/about", label: "About" },
    { href: "/wholesale", label: "Wholesale" },
  ],
} as const;

/** Path to a file in /public that works both on the live site and in previews. */
export function asset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;
}

export type ProductCategory = "Cheesecakes" | "Cupcakes" | "Cakes & Bakes" | "Pastry & Classics";

export type Product = {
  slug: string;
  name: string;
  category: ProductCategory;
  description: string;
  image: { src: string; alt: string; width: number; height: number };
};

function photo(slug: string, alt: string) {
  return { src: asset(`images/products/${slug}.jpg`), alt, width: 1200, height: 900 };
}

export const products: Product[] = [
  {
    slug: "blueberry-cheesecake",
    name: "Blueberry Cheesecake",
    category: "Cheesecakes",
    description:
      "A tall, creamy individual cheesecake on a golden biscuit base, crowned with a glossy whole-blueberry compote.",
    image: photo(
      "blueberry-cheesecake",
      "Individual cheesecake with a biscuit base and thick blueberry compote topping."
    ),
  },
  {
    slug: "san-sebastian-cheesecake",
    name: "San Sebastián Cheesecake",
    category: "Cheesecakes",
    description:
      "Basque-style burnt cheesecake with a caramelised top and a soft, creamy centre, finished with a pour of rich chocolate sauce.",
    image: photo(
      "san-sebastian-cheesecake",
      "Slice of burnt San Sebastián cheesecake covered in glossy chocolate sauce."
    ),
  },
  {
    slug: "chocolate-cupcake",
    name: "Chocolate Cupcake",
    category: "Cupcakes",
    description:
      "Moist chocolate sponge topped with a tall swirl of milk-chocolate frosting and chocolate sprinkles.",
    image: photo(
      "chocolate-cupcake",
      "Chocolate cupcake with a piped milk chocolate frosting swirl and chocolate sprinkles."
    ),
  },
  {
    slug: "blue-velvet-cupcake",
    name: "Blue Velvet Cupcake",
    category: "Cupcakes",
    description:
      "A striking blue velvet sponge under a cloud of cream cheese frosting, finished with blue velvet crumbs.",
    image: photo(
      "blue-velvet-cupcake",
      "Blue velvet cupcake with white cream cheese frosting and blue cake crumbs."
    ),
  },
  {
    slug: "carrot-walnut-cake",
    name: "Carrot Walnut Cake",
    category: "Cakes & Bakes",
    description:
      "A two-layer mini carrot cake filled and topped with cream cheese frosting and a whole walnut.",
    image: photo(
      "carrot-walnut-cake",
      "Two-layer mini carrot cake with piped cream cheese frosting and a walnut on top."
    ),
  },
  {
    slug: "fudge-brownie",
    name: "Frosted Fudge Brownie",
    category: "Cakes & Bakes",
    description:
      "A dense, fudgy brownie square piped with whipped chocolate frosting and topped with a chocolate tile.",
    image: photo(
      "fudge-brownie",
      "Square fudge brownie with piped chocolate frosting and a chocolate square on top."
    ),
  },
  {
    slug: "chocolate-chip-cookie",
    name: "Chocolate Chip Cookie",
    category: "Cakes & Bakes",
    description:
      "A thick, bakery-style cookie with crisp golden edges, a soft centre and generous chocolate chips throughout.",
    image: photo(
      "chocolate-chip-cookie",
      "Thick chocolate chip cookie broken in half to show a soft, chocolate-studded centre."
    ),
  },
  {
    slug: "cream-puff-pastry",
    name: "Blueberry Cream Puff Pastry",
    category: "Pastry & Classics",
    description:
      "Flaky, buttery puff pastry filled with a swirl of cream, dusted with sugar and finished with a fresh blueberry.",
    image: photo(
      "cream-puff-pastry",
      "Layered puff pastry with a cream swirl, powdered sugar and a single blueberry on top."
    ),
  },
  {
    slug: "classic-tiramisu",
    name: "Classic Tiramisu",
    category: "Pastry & Classics",
    description:
      "Coffee-soaked sponge fingers layered with airy mascarpone cream and a stencilled cocoa finish.",
    image: photo(
      "classic-tiramisu",
      "Square slice of layered tiramisu with a cocoa-dusted rose stencil on top."
    ),
  },
];

export const productCategories: ProductCategory[] = [
  "Cheesecakes",
  "Cupcakes",
  "Cakes & Bakes",
  "Pastry & Classics",
];

export const featuredSlugs = [
  "san-sebastian-cheesecake",
  "blue-velvet-cupcake",
  "classic-tiramisu",
  "fudge-brownie",
];

export const businessTypes = [
  "Café / coffee shop",
  "Restaurant",
  "Hotel",
  "Catering / events",
  "Corporate office",
  "Retail / grocery",
  "Other",
] as const;

export const segments = [
  {
    title: "Cafés & coffee shops",
    copy: "A rotating dessert counter without a pastry kitchen. Individually portioned and ready to plate next to the coffee.",
  },
  {
    title: "Restaurants",
    copy: "Dessert menus that hold their own, plated in seconds, so your kitchen can stay focused on service.",
  },
  {
    title: "Hotels & catering",
    copy: "Consistent, presentable desserts for lounges, buffets, room service and events, supplied at volume.",
  },
  {
    title: "Corporate & events",
    copy: "Meetings, launches and staff celebrations, with desserts that look as good as they taste.",
  },
];
