# Dessora

Marketing site for Dessora, a wholesale dessert supplier in Bahrain ("Sweetness, Supplied.").

- `npm run dev`: local dev server
- `npm run build`: production build to `dist/`

Product range lives in `src/data/site.ts`; photos in `public/images/products/`; brand assets in `public/brand/`.
Wholesale inquiries are saved to the Supabase `orders` table (shown in `/admin`) and handed off to WhatsApp.
