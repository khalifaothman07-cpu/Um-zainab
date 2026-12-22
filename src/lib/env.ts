// Set by `npm run build:preview`. A preview build never writes to the live
// Supabase database; orders and inquiries still hand off to WhatsApp.
export const isPreview = import.meta.env.VITE_PREVIEW === "1";
