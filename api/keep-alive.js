// Keeps the free Supabase project awake. Supabase pauses a free project after
// a week with no activity, and orders fail until someone unpauses it.
// Vercel calls this on the schedule in vercel.json ("crons"). It only reads
// the public delivery fee list, with the same public key the site uses.
const SUPABASE_URL = "https://pqeapncozamqvxyqtdca.supabase.co";
const PUBLISHABLE_KEY = "sb_publishable_bjhw0C_1AQymjmfI4jJpXQ_v4DsF11b";

export async function GET() {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/delivery_fees?select=area&limit=1`, {
      headers: { apikey: PUBLISHABLE_KEY, Authorization: `Bearer ${PUBLISHABLE_KEY}` },
    });
    return Response.json(
      { ok: res.ok, status: res.status, at: new Date().toISOString() },
      { status: res.ok ? 200 : 502 }
    );
  } catch (error) {
    return Response.json({ ok: false, error: String(error) }, { status: 502 });
  }
}
