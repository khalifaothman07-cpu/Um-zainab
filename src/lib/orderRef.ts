// Short order numbers customers can read out, like DS-7K3QP.
// No 0/O or 1/I/L, so nobody misreads them.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function newOrderRef(): string {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  return "DS-" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** wa.me link that opens a chat with a customer's number, message filled in. */
export function customerWhatsAppLink(phone: string, message: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 8) digits = "973" + digits; // Bahraini number typed without the country code
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
