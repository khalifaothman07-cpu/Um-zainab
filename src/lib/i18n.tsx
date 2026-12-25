import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ar, arPatterns, arTitles } from "../i18n/ar";

// Arabic version. The site is written in English; when Arabic is on, every
// piece of text on the page is swapped for its Arabic wording from
// src/i18n/ar.ts as it appears, and the layout flips right-to-left.
export type Lang = "en" | "ar";
const STORAGE_KEY = "dessora-lang-v1";
const ATTRS = ["placeholder", "aria-label", "alt", "title"] as const;

function readInitial(): Lang {
  try {
    const param = new URLSearchParams(window.location.search).get("lang");
    if (param === "ar" || param === "en") return param;
    return localStorage.getItem(STORAGE_KEY) === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

export function translate(text: string): string | null {
  const t = text.trim();
  if (!t) return null;
  let hit: string | undefined = ar[t] ?? arTitles[t];
  if (hit === undefined) {
    for (const [re, fn] of arPatterns) {
      const m = t.match(re);
      if (m) {
        hit = fn(...m);
        break;
      }
    }
  }
  if (hit === undefined || hit === t) return null;
  return text.replace(t, hit);
}

const originals = new WeakMap<Node, string>();

function translateNode(node: Node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (node.parentElement?.closest("[data-no-translate], script, style")) return;
    const value = node.nodeValue ?? "";
    const out = translate(value);
    if (out !== null) {
      originals.set(node, value);
      node.nodeValue = out;
    }
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as Element;
  if (el.closest("[data-no-translate]")) return;
  translateAttrs(el);
  el.childNodes.forEach(translateNode);
}

function translateAttrs(el: Element) {
  if (el.nodeType !== Node.ELEMENT_NODE || el.closest("[data-no-translate]")) return;
  for (const attr of ATTRS) {
    const v = el.getAttribute(attr);
    if (v === null) continue;
    const out = translate(v);
    if (out !== null) {
      el.setAttribute(`data-en-${attr}`, v);
      el.setAttribute(attr, out);
    }
  }
}

function restore(root: Element) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const orig = originals.get(n);
    if (orig !== undefined) n.nodeValue = orig;
  }
  for (const attr of ATTRS) {
    root.querySelectorAll(`[data-en-${attr}]`).forEach((el) => {
      el.setAttribute(attr, el.getAttribute(`data-en-${attr}`) ?? "");
      el.removeAttribute(`data-en-${attr}`);
    });
  }
}

/** The page title in the current language. */
export function titleFor(title: string, lang: Lang): string {
  if (lang !== "ar") return title;
  const direct = translate(title);
  if (direct) return direct;
  const m = title.match(/^(.+) \| Dessora$/);
  return m && ar[m[1]] ? `${ar[m[1]]} | Dessora` : title;
}

type LangContextValue = { lang: Lang; setLang: (l: Lang) => void };
const LangContext = createContext<LangContextValue>({ lang: "en", setLang: () => undefined });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readInitial);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
    const root = document.body;
    if (lang !== "ar") {
      restore(root);
      return;
    }
    const opts: MutationObserverInit = {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS],
    };
    // The observer stops watching while it writes its own changes, so the
    // Arabic it puts in never sets it off again.
    const observer = new MutationObserver((records) => {
      observer.disconnect();
      try {
        for (const r of records) {
          if (r.type === "characterData") translateNode(r.target);
          else if (r.type === "attributes") translateAttrs(r.target as Element);
          else r.addedNodes.forEach(translateNode);
        }
      } finally {
        observer.observe(root, opts);
      }
    });
    translateNode(root);
    observer.observe(root, opts);
    return () => observer.disconnect();
  }, [lang]);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  return useContext(LangContext);
}

/** EN | عربي switch. Marked so the translator leaves its labels alone. */
export function LanguageSwitch({ onSwitch }: { onSwitch?: () => void }) {
  const { lang, setLang } = useLang();
  return (
    <button
      type="button"
      className="lang-switch"
      data-no-translate
      lang={lang === "ar" ? "en" : "ar"}
      aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
      onClick={() => {
        setLang(lang === "ar" ? "en" : "ar");
        onSwitch?.();
      }}
    >
      {lang === "ar" ? "English" : "عربي"}
    </button>
  );
}
