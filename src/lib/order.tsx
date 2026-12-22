import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { products } from "../data/site";
import { linePrice } from "../data/prices";

// The individual customer's order: product + quantity (pieces or grams).
// Stored on this device only until they place the order.
const STORAGE_KEY = "dessora-order-v1";
const validSlugs = new Set(products.map((p) => p.slug));

export type OrderLine = { slug: string; quantity: number };

type OrderContextValue = {
  lines: OrderLine[];
  add: (slug: string, quantity: number) => void;
  setQuantity: (slug: string, quantity: number) => void;
  remove: (slug: string) => void;
  clear: () => void;
  /** Known total, and whether any line is still missing a price. */
  subtotal: number;
  hasUnpriced: boolean;
};

const OrderContext = createContext<OrderContextValue | null>(null);

function readStored(): OrderLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (l): l is OrderLine =>
        typeof l === "object" && l !== null && validSlugs.has((l as OrderLine).slug) && Number((l as OrderLine).quantity) > 0
    );
  } catch {
    return [];
  }
}

export function OrderProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<OrderLine[]>(readStored);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // storage unavailable: the order just won't survive a reload
    }
  }, [lines]);

  let subtotal = 0;
  let hasUnpriced = false;
  for (const line of lines) {
    const price = linePrice(line.slug, line.quantity);
    if (price === null) hasUnpriced = true;
    else subtotal += price;
  }

  const value: OrderContextValue = {
    lines,
    add: (slug, quantity) =>
      setLines((current) => {
        const existing = current.find((l) => l.slug === slug);
        if (existing) return current.map((l) => (l.slug === slug ? { ...l, quantity: l.quantity + quantity } : l));
        return [...current, { slug, quantity }];
      }),
    setQuantity: (slug, quantity) =>
      setLines((current) => current.map((l) => (l.slug === slug ? { ...l, quantity } : l))),
    remove: (slug) => setLines((current) => current.filter((l) => l.slug !== slug)),
    clear: () => setLines([]),
    subtotal,
    hasUnpriced,
  };

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export function useOrder(): OrderContextValue {
  const ctx = useContext(OrderContext);
  if (!ctx) throw new Error("useOrder must be used within an OrderProvider");
  return ctx;
}
