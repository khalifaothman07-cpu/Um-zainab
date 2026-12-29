# Dessora

Website for Dessora, a home dessert business in Bahrain. Live at umzainab.shop.

There are two sides to the site, picked on the start page:

- **Individuals** order by the piece or by weight. They get an order number on the spot, and Dessora confirms on WhatsApp.
- **Businesses** send a wholesale inquiry. Approved business accounts see their trade prices.

English and Arabic are both supported. Arabic switches the whole page to right-to-left.

## Stack

- React 19, React Router 7, TypeScript (strict), Vite 6, Tailwind 4 plus plain CSS in `src/index.css`.
- Supabase for the database, customer accounts and the admin dashboard.
- Hosted on Vercel. Every push to `main` goes live. `vercel.json` sends every page address to the app and sets the security headers.

## Getting started

```bash
npm install
npm run dev            # local site at http://localhost:5173
npm run check          # types, lint, formatting and a production build; run before every push
```

Other scripts:

| Script                  | What it does                                                                      |
| ----------------------- | --------------------------------------------------------------------------------- |
| `npm run build`         | Production build to `dist/`                                                       |
| `npm run build:preview` | Demo build to `dist-preview/`: sample prices, sample admin data, nothing is saved |
| `npm run typecheck`     | TypeScript only                                                                   |
| `npm run lint`          | ESLint                                                                            |
| `npm run format`        | Prettier, rewrites files                                                          |

No environment variables are needed. The Supabase address and publishable key in `src/lib/supabase.ts` are public by design; the database rules below are what protect the data.

## Where things live

| To change                                         | Edit                                         |
| ------------------------------------------------- | -------------------------------------------- |
| Prices, minimum order, delivery fees, VAT, notice | `src/data/prices.ts`                         |
| Products, photos, WhatsApp number, Instagram      | `src/data/site.ts`                           |
| Allergens and product details                     | `src/data/details.ts`                        |
| Arabic text                                       | `src/i18n/ar.ts` (keyed by the English)      |
| Pages                                             | `src/pages/`                                 |
| Shared pieces (header, forms, cards)              | `src/components/`                            |
| Cart, inquiry, login, language state              | `src/lib/`                                   |
| Database changes                                  | `supabase/migrations/` (one file per change) |

**Prices.** `null` means "Price coming soon", and the order still goes through with the total confirmed on WhatsApp. Set a number to show a price. The preview build uses made-up sample prices from the same file; the live build never does.

**VAT.** `vatLive` in `prices.ts` turns the 10% VAT line on for the live site. It stays off until the business is VAT-registered.

**Arabic.** The Arabic is applied to the page after it renders, by matching the English text. When you add or change English text, add the same text as a key in `src/i18n/ar.ts`. Text with a number or name inside it uses the patterns at the bottom of that file. Keep dynamic text in one string (``{`Delivery to ${area}`}``) so it can be matched.

## Database (Supabase)

Project: `um-zainab-confectionery`. Every table has row-level security on.

- `orders`: anyone can place an order. Customers see only their own; admins see and manage all. A trigger sets status, payment status and fees on the server, so a customer can't mark their own order paid. Another trigger allows at most 3 orders per phone number and 30 in total per 10 minutes.
- `customer_profiles`: each signed-in customer reads and edits only their own.
- `approved_businesses`, `trade_prices`: managed by admins; approved businesses read trade prices.
- `admins`: who can use `/admin`. Add someone by their user id after they sign up.

Migrations up to and including `20261225000000_order_hardening.sql` are applied to the live database. **Apply these when the new site launches, not before:**

- `20261223000000_delivery_fees_by_area.sql`: delivery fee by area, and the 24-hour notice check
- `20261225000100_order_reference.sql`: order numbers like DS-7K3QP

`supabase/functions/notify-new-order` is an email alert that isn't switched on.

## Going live checklist

1. Merge the work branch into `main` (Vercel deploys it).
2. Apply the two pending migrations above.
3. In Supabase, Authentication, URL Configuration: set the Site URL to `https://umzainab.shop`.
4. The owner signs up at `/account` with admin@umzainab.shop; insert her user id into `public.admins`.
5. Fill in real prices in `src/data/prices.ts` and the BenefitPay details in `src/data/site.ts`.
6. Place a test order and check it shows in `/admin`.

## Known limits

- The order total is worked out in the browser. The server checks the delivery fee but trusts the dessert subtotal, so prices should also go into the database once they're final.
- There is no automatic alert to the owner for a new order yet; she checks `/admin`.
- No automated tests. `npm run check` catches type, lint and build errors only.
- If Instagram posts are added to `instagramPosts`, check the browser console for blocked content and widen `script-src` and `frame-src` in `vercel.json` if needed.
