import { useEffect, useState } from "react";
import { products } from "../data/site";
import { pricingFor } from "../data/prices";
import { supabase } from "../lib/supabase";
import { isPreview } from "../lib/env";
import { sampleApproved, sampleBusinesses } from "../data/adminSample";

type BusinessRow = {
  id: string;
  business_name: string | null;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  business_type: string | null;
  location: string | null;
};

// Approve business accounts so they can see their trade prices.
export function BusinessAccounts() {
  const [rows, setRows] = useState<BusinessRow[]>([]);
  const [approved, setApproved] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  async function load() {
    if (isPreview) {
      setRows(sampleBusinesses);
      setApproved((a) => (a.size ? a : new Set(sampleApproved)));
      setLoading(false);
      return;
    }
    setLoading(true);
    const [{ data: profiles }, { data: approvals }] = await Promise.all([
      supabase
        .from("customer_profiles")
        .select("id, business_name, full_name, phone, email, business_type, location")
        .eq("account_type", "business"),
      supabase.from("approved_businesses").select("user_id"),
    ]);
    setRows((profiles as BusinessRow[]) ?? []);
    setApproved(new Set(((approvals as { user_id: string }[]) ?? []).map((a) => a.user_id)));
    setLoading(false);
  }

  useEffect(() => {
    void load();
  }, []);

  async function setApproval(id: string, on: boolean) {
    if (isPreview) {
      setApproved((a) => {
        const next = new Set(a);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      });
      return;
    }
    if (on) await supabase.from("approved_businesses").insert({ user_id: id });
    else await supabase.from("approved_businesses").delete().eq("user_id", id);
    await load();
  }

  if (loading) return <p>Loading business accounts…</p>;
  if (!rows.length) return <p>No business accounts yet. They appear here when a business signs up.</p>;

  return (
    <div className="admin-order-list">
      {rows.map((b) => {
        const on = approved.has(b.id);
        return (
          <article className="admin-order-card" key={b.id}>
            <div className="admin-order-top">
              <div>
                <h3>{b.business_name || "Unnamed business"}</h3>
                <p className="admin-order-meta">
                  {[b.full_name, b.phone, b.email, b.business_type, b.location].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className={`admin-status-pill ${on ? "status-confirmed" : "status-new"}`}>
                {on ? "Approved" : "Not approved"}
              </span>
            </div>
            <div className="admin-order-actions">
              <button type="button" className="button button-primary" onClick={() => void setApproval(b.id, !on)}>
                {on ? "Remove approval" : "Approve to see prices"}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

type PriceRow = { slug: string; price_bd: string; unit_label: string; min_qty: string };

// Trade prices, visible only to approved business accounts.
export function TradePricesEditor() {
  const [rows, setRows] = useState<Record<string, PriceRow>>({});
  const [status, setStatus] = useState<"loading" | "idle" | "saving" | "saved" | "error">("loading");

  useEffect(() => {
    if (isPreview) {
      const map: Record<string, PriceRow> = {};
      for (const p of products)
        map[p.slug] = {
          slug: p.slug,
          price_bd: "",
          unit_label: pricingFor(p.slug).unit === "piece" ? "per piece" : "per kg",
          min_qty: "",
        };
      setRows(map);
      setStatus("idle");
      return;
    }
    supabase
      .from("trade_prices")
      .select("slug, price_bd, unit_label, min_qty")
      .then(({ data }) => {
        const map: Record<string, PriceRow> = {};
        for (const p of products)
          map[p.slug] = {
            slug: p.slug,
            price_bd: "",
            unit_label: pricingFor(p.slug).unit === "piece" ? "per piece" : "per kg",
            min_qty: "",
          };
        for (const r of (data as { slug: string; price_bd: number; unit_label: string; min_qty: number | null }[]) ??
          []) {
          map[r.slug] = {
            slug: r.slug,
            price_bd: String(r.price_bd),
            unit_label: r.unit_label,
            min_qty: r.min_qty ? String(r.min_qty) : "",
          };
        }
        setRows(map);
        setStatus("idle");
      });
  }, []);

  const set = (slug: string, key: keyof PriceRow, value: string) => {
    setRows((r) => ({ ...r, [slug]: { ...r[slug], [key]: value } }));
    setStatus("idle");
  };

  async function save() {
    if (isPreview) {
      setStatus("saved");
      return;
    }
    setStatus("saving");
    const filled = Object.values(rows).filter((r) => r.price_bd.trim() !== "");
    const empty = Object.values(rows)
      .filter((r) => r.price_bd.trim() === "")
      .map((r) => r.slug);
    const { error } = filled.length
      ? await supabase.from("trade_prices").upsert(
          filled.map((r) => ({
            slug: r.slug,
            price_bd: Number(r.price_bd),
            unit_label: r.unit_label || "per piece",
            min_qty: r.min_qty ? Number(r.min_qty) : null,
            updated_at: new Date().toISOString(),
          }))
        )
      : { error: null };
    if (!error && empty.length) await supabase.from("trade_prices").delete().in("slug", empty);
    setStatus(error ? "error" : "saved");
  }

  if (status === "loading") return <p>Loading prices…</p>;

  return (
    <div className="trade-editor">
      <p>
        Approved business accounts see these on each product and in their inquiry. Leave a price empty to show "on
        request".
      </p>
      <div className="trade-rows">
        {products.map((p) => {
          const r = rows[p.slug];
          return (
            <div className="trade-row" key={p.slug}>
              <strong>{p.name}</strong>
              <label>
                <span>Price (BD)</span>
                <input
                  type="number"
                  step="0.001"
                  min="0"
                  value={r.price_bd}
                  onChange={(e) => set(p.slug, "price_bd", e.target.value)}
                />
              </label>
              <label>
                <span>Unit</span>
                <input value={r.unit_label} onChange={(e) => set(p.slug, "unit_label", e.target.value)} />
              </label>
              <label>
                <span>Minimum</span>
                <input
                  type="number"
                  min="1"
                  value={r.min_qty}
                  onChange={(e) => set(p.slug, "min_qty", e.target.value)}
                />
              </label>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="button button-primary"
        onClick={() => void save()}
        disabled={status === "saving"}
      >
        {status === "saving" ? "Saving…" : status === "saved" ? "✓ Saved" : "Save prices"}
      </button>
      {status === "error" ? <p className="order-form-error">Couldn't save. Please try again.</p> : null}
    </div>
  );
}
