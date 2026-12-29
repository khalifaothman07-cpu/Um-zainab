import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { products } from "../data/site";
import { linePrice, mixPrice, mixedBoxSlug, quantityLabel } from "../data/prices";

// The individual customer's order: product + quantity (pieces or grams), or a
// mixed box with its contents. Stored on this device only until they order.
const STORAGE_KEY = "dessora-order-v2";
const validSlugs = new Set([...products.map((p) => p.slug), mixedBoxSlug]);

export type OrderLine = { id: string; slug: string; quantity: number; mix?: Record<string, number> };

type OrderContextValue = {
  lines: OrderLine[];
  add: (slug: string, quantity: number, mix?: Record<string, number>) => void;
  addMany: (lines: Omit<OrderLine, "id">[]) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  /** Known total, and whether any line is still missing a price. */
  subtotal: number;
  hasUnpriced: boolean;
};

const OrderContext = createContext<OrderContextValue | null>(null);

const newId = () => Math.random().toString(36).slice(2, 10);

export function priceOfLine(line: Omit<OrderLine, "id">): number | null {
  return line.slug === mixedBoxSlug ? mixPrice(line.mix ?? {}) : linePrice(line.slug, line.quantity);
}

export function nameOfLine(line: Omit<OrderLine, "id">): string {
  if (line.slug === mixedBoxSlug) return `Mixed box of ${line.quantity}`;
  return products.find((p) => p.slug === line.slug)?.name ?? line.slug;
}

export function describeLine(line: Omit<OrderLine, "id">): string {
  if (line.slug === mixedBoxSlug) {
    const parts = Object.entries(line.mix ?? {})
      .filter(([, n]) => n > 0)
      .map(([slug, n]) => `${n} ${products.find((p) => p.slug === slug)?.name ?? slug}`);
    return parts.join(" + ");
  }
  return quantityLabel(line.slug, line.quantity);
}

function readStored(): OrderLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (l): l is OrderLine => typeof l === "object" && l !== null && validSlugs.has(l.slug) && Number(l.quantity) > 0
      )
      .map((l) => ({ ...l, id: l.id ?? newId() }));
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
    const price = priceOfLine(line);
    if (price === null) hasUnpriced = true;
    else subtotal += price;
  }

  const addOne = (current: OrderLine[], slug: string, quantity: number, mix?: Record<string, number>) => {
    // One mixed box per order: a new box replaces the one already there.
    if (slug === mixedBoxSlug) {
      const existing = current.find((l) => l.slug === mixedBoxSlug);
      if (existing) return current.map((l) => (l.id === existing.id ? { ...l, quantity, mix } : l));
    }
    if (!mix) {
      const existing = current.find((l) => l.slug === slug && !l.mix);
      if (existing) return current.map((l) => (l.id === existing.id ? { ...l, quantity: l.quantity + quantity } : l));
    }
    return [...current, { id: newId(), slug, quantity, mix }];
  };

  const value: OrderContextValue = {
    lines,
    add: (slug, quantity, mix) => setLines((current) => addOne(current, slug, quantity, mix)),
    addMany: (items) =>
      setLines((current) =>
        items.filter((i) => validSlugs.has(i.slug)).reduce((acc, i) => addOne(acc, i.slug, i.quantity, i.mix), current)
      ),
    setQuantity: (id, quantity) => setLines((current) => current.map((l) => (l.id === id ? { ...l, quantity } : l))),
    remove: (id) => setLines((current) => current.filter((l) => l.id !== id)),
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
