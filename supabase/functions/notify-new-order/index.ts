// Emails admin@umzainab.shop when a new order comes in.
// Called by a database webhook on INSERT into public.orders.
// Needs the RESEND_API_KEY secret, which Khalifa adds in Supabase himself.
const ADMIN_EMAIL = "admin@umzainab.shop";
const FROM = "Dessora orders <orders@umzainab.shop>";

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

Deno.serve(async (req) => {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return new Response("RESEND_API_KEY not set", { status: 500 });
  const payload = await req.json().catch(() => null);
  const o = payload?.record;
  if (payload?.type !== "INSERT" || !o) return new Response("ignored", { status: 200 });

  const ref = o.order_ref ? `${o.order_ref} · ` : "";
  const kind = o.account_type === "business" ? "Business inquiry" : "New order";
  const rows: [string, unknown][] = [
    ["Name", o.customer_name],
    ["Phone", o.phone],
    ["Pickup or delivery", o.delivery_method === "delivery" ? `Delivery: ${o.delivery_address ?? ""}` : "Pickup"],
    ["Needed on", o.needed_by],
    ["Payment", o.payment_method === "benefitpay" ? "BenefitPay" : "Cash"],
    ["Items", o.items_requested],
    ["Notes", o.notes],
  ];
  const html =
    `<h2>${esc(kind)} ${esc(o.order_ref ?? "")}</h2><table cellpadding="6">` +
    rows
      .filter(([, v]) => v)
      .map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td style="white-space:pre-wrap">${esc(v)}</td></tr>`)
      .join("") +
    `</table><p><a href="https://umzainab.shop/admin">Open the dashboard</a> to confirm it and message the customer.</p>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [ADMIN_EMAIL], subject: `${kind}: ${ref}${o.customer_name}`, html }),
  });
  return new Response(await res.text(), { status: res.ok ? 200 : 502 });
});
