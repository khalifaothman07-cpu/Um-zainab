import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";

// Trade prices: only business accounts that the shop has approved can read
// them (enforced by the database, not just hidden on the page).
export type TradePrice = { slug: string; price_bd: number; unit_label: string; min_qty: number | null };

type TradeContextValue = {
  approved: boolean;
  prices: TradePrice[];
  priceFor: (slug: string) => TradePrice | undefined;
};

const TradeContext = createContext<TradeContextValue>({ approved: false, prices: [], priceFor: () => undefined });

export function TradeProvider({ children }: { children: ReactNode }) {
  const { session, profile } = useAuth();
  const [approved, setApproved] = useState(false);
  const [prices, setPrices] = useState<TradePrice[]>([]);
  const userId = session?.user.id;
  const isBusiness = profile?.account_type === "business";

  useEffect(() => {
    let cancelled = false;
    if (!userId || !isBusiness) {
      setApproved(false);
      setPrices([]);
      return;
    }
    (async () => {
      const { data } = await supabase.rpc("is_approved_business");
      if (cancelled) return;
      const ok = data === true;
      setApproved(ok);
      if (ok) {
        const { data: rows } = await supabase.from("trade_prices").select("slug, price_bd, unit_label, min_qty");
        if (!cancelled) setPrices((rows as TradePrice[]) ?? []);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isBusiness]);

  return (
    <TradeContext.Provider value={{ approved, prices, priceFor: (slug) => prices.find((p) => p.slug === slug) }}>
      {children}
    </TradeContext.Provider>
  );
}

export function useTrade(): TradeContextValue {
  return useContext(TradeContext);
}
