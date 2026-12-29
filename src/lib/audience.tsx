import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

// Who the visitor is shopping as. Chosen on the start page each visit (kept
// while the tab stays open), and switchable from the header at any time.
export type Audience = "individual" | "business";
const STORAGE_KEY = "dessora-audience-v1";

function readInitial(): Audience | null {
  try {
    // ?for=business or ?for=individual skips the start page (handy for links
    // shared on Instagram or sent to a café).
    const param = new URLSearchParams(window.location.search).get("for");
    if (param === "business" || param === "individual") return param;
    const stored = sessionStorage.getItem(STORAGE_KEY);
    return stored === "business" || stored === "individual" ? stored : null;
  } catch {
    return null;
  }
}

type AudienceContextValue = {
  audience: Audience | null;
  setAudience: (a: Audience) => void;
};

const AudienceContext = createContext<AudienceContextValue | null>(null);

export function AudienceProvider({ children }: { children: ReactNode }) {
  const [audience, setAudienceState] = useState<Audience | null>(readInitial);

  useEffect(() => {
    if (!audience) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, audience);
    } catch {
      // storage unavailable: they'll just be asked again next visit
    }
  }, [audience]);

  return (
    <AudienceContext.Provider value={{ audience, setAudience: setAudienceState }}>{children}</AudienceContext.Provider>
  );
}

export function useAudience(): AudienceContextValue {
  const ctx = useContext(AudienceContext);
  if (!ctx) throw new Error("useAudience must be used within an AudienceProvider");
  return ctx;
}

/** Audience for rendering: falls back to business, the site's original mode. */
export function useMode(): Audience {
  return useAudience().audience ?? "business";
}
