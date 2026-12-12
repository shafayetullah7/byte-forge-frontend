import { createSignal, createContext, useContext, Accessor, createMemo, untrack, Context } from "solid-js";
import * as en from "./en";
import * as bn from "./bn";
import { translator, resolveTemplate, Flatten, flatten } from "@solid-primitives/i18n";

export type Locale = "en" | "bn";
export type RawDictionary = typeof en.dict;
export type Dictionary = Flatten<RawDictionary>;

/** Values passed as positional args to dictionary template functions. */
export type TranslatorArg = string | number | boolean | Record<string, string | number | boolean>;
export type Translator = (key: string, ...args: TranslatorArg[]) => string;

// Interface for what our context provides
export interface I18nContextInterface {
  t: Translator;
  locale: Accessor<Locale>;
  setLocale: (newLocale: Locale) => void;
  toggleLocale: () => void;
}

export const dictionaries = {
  en: en.dict,
  bn: bn.dict,
};

const CONTEXT_ID = "byteforge_i18n_context";
type I18nGlobal = typeof globalThis & { [CONTEXT_ID]?: Context<I18nContextInterface> };

function getContext(): Context<I18nContextInterface> {
  if (import.meta.env.DEV) {
    const registry = globalThis as I18nGlobal;
    const globalContext = registry[CONTEXT_ID];
    if (globalContext) return globalContext;
    
    const newContext = createContext<I18nContextInterface>();
    registry[CONTEXT_ID] = newContext;
    return newContext;
  }
  return createContext<I18nContextInterface>();
}

export const I18nContext = getContext();

// Helper to create the i18n implementation (state + translator)
export function createI18n(initialLocale: Locale = "en"): I18nContextInterface {
  const [locale, setLocale] = createSignal<Locale>(initialLocale);
  
  // Memoize the flattened dictionary based on locale
  const dict = createMemo(() => flatten(dictionaries[locale()]));
  
  // The translator retains the dictionary accessor and reads it on each translation.
  // @ts-ignore - types can be tricky with the potentially deep dictionary
  const t = untrack(() => translator(dict, resolveTemplate));

  const toggleLocale = () => {
    setLocale((prev) => (prev === "en" ? "bn" : "en"));
  };

  return {
    t: t as any, // casting for simpler usage in components
    locale,
    setLocale,
    toggleLocale,
  };
}

// Hook to use the context
export const useI18n = () => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
};
