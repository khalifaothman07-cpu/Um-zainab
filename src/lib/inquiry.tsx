import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { products } from "../data/site";

// The "inquiry list": products a business has shortlisted while browsing,
// carried into the wholesale inquiry form. Stored on-device only.
const STORAGE_KEY = "dessora-inquiry-v1";
const QTY_KEY = "dessora-inquiry-qty-v2";
const validSlugs = new Set(products.map((p) => p.slug));

type InquiryContextValue = {
  selected: string[];
  isSelected: (slug: string) => boolean;
  toggle: (slug: string) => void;
  setSelected: (slugs: string[]) => void;
  clear: () => void;
  /** Pieces wanted per product (as typed). */
  quantities: Record<string, string>;
  setQuantityFor: (slug: string, quantity: string) => void;
};

const InquiryContext = createContext<InquiryContextValue | null>(null);

export function InquiryProvider({ children }: { children: ReactNode }) {
  const [selected, setSelectedState] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((s): s is string => validSlugs.has(s)) : [];
    } catch {
      return [];
    }
  });

  const [quantities, setQuantities] = useState<Record<string, string>>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(QTY_KEY) ?? "{}") as unknown;
      return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(QTY_KEY, JSON.stringify(quantities));
    } catch {
      // ignore
    }
  }, [quantities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
    } catch {
      // storage unavailable: selection just won't persist across reloads
    }
  }, [selected]);

  const value: InquiryContextValue = {
    selected,
    isSelected: (slug) => selected.includes(slug),
    toggle: (slug) =>
      setSelectedState((current) =>
        current.includes(slug) ? current.filter((s) => s !== slug) : [...current, slug]
      ),
    setSelected: (slugs) => setSelectedState(slugs.filter((s) => validSlugs.has(s))),
    clear: () => {
      setSelectedState([]);
      setQuantities({});
    },
    quantities,
    setQuantityFor: (slug, quantity) => setQuantities((q) => ({ ...q, [slug]: quantity })),
  };

  return <InquiryContext.Provider value={value}>{children}</InquiryContext.Provider>;
}

export function useInquiry(): InquiryContextValue {
  const ctx = useContext(InquiryContext);
  if (!ctx) throw new Error("useInquiry must be used within an InquiryProvider");
  return ctx;
}
