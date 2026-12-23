/**
 * Opens WhatsApp straight from the tap that placed the order, before anything
 * is awaited, so the browser treats it as the customer's own tap and doesn't
 * block it. Returns false if the browser blocked it anyway.
 */
export function openWhatsApp(href: string): boolean {
  try {
    const win = window.open(href, "_blank");
    if (win) {
      win.opener = null;
      return true;
    }
  } catch {
    /* fall through */
  }
  return false;
}
