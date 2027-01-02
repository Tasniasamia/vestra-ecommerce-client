"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useCurrencies, useLanguages, useTranslationsGroup } from "@/hooks/api/use-i18n";
import type { CurrencyRecord, LanguageRecord, LocalizedString, TranslationDict } from "@/lib/api/types";
import {
  BASE_CURRENCY,
  FALLBACK_LANGUAGE,
  convertCurrencyAmount,
  formatCurrencyMoney,
  pickLocalized,
  translateKey,
} from "@/lib/i18n/localized";

const LANG_STORAGE_KEY = "vestra_language";
const CURRENCY_STORAGE_KEY = "vestra_currency";

function subscribeStorage(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

const getSavedLang = () => readStorage(LANG_STORAGE_KEY);
const getSavedCurrency = () => readStorage(CURRENCY_STORAGE_KEY);
const getServerStorageSnapshot = () => null;

interface PreferencesContextValue {
  languages: LanguageRecord[];
  currencies: CurrencyRecord[];
  translations: TranslationDict;
  language: string;
  currency: string;
  defaultLanguage: string;
  defaultCurrency: string;
  setLanguage: (code: string) => void;
  setCurrency: (code: string) => void;
  /** Translate a UI string key via backend `/translations/group` dict. */
  t: (key: string, values?: Record<string, string | number>) => string;
  /** Extract localized text from a `{ en, bn, ... }` JSONB object (FAQ, Product, etc.). */
  localize: (value: LocalizedString | string | null | undefined, fallback?: string) => string;
  /** Convert and format a numeric amount from `from` currency (default BDT) to the active currency. */
  formatPrice: (amount: number, from?: string) => string;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { data: languages = [] } = useLanguages(true);
  const { data: currencies = [] } = useCurrencies("enable");
  const { data: translations = {} } = useTranslationsGroup();

  const defaultLanguage = useMemo(
    () => languages.find((l) => l.is_default)?.code ?? languages[0]?.code ?? FALLBACK_LANGUAGE,
    [languages],
  );

  const defaultCurrency = useMemo(
    () => currencies.find((c) => c.is_default)?.code ?? currencies[0]?.code ?? BASE_CURRENCY,
    [currencies],
  );

  const [selectedLang, setSelectedLang] = useState<string | null>(null);
  const [selectedCurrency, setSelectedCurrency] = useState<string | null>(null);
  // Saved preferences live in localStorage; useSyncExternalStore reads them after hydration
  // (server snapshot is null) and keeps tabs in sync without a setState-in-effect cascade.
  const savedLang = useSyncExternalStore(
    subscribeStorage,
    getSavedLang,
    getServerStorageSnapshot,
  );
  const savedCurrency = useSyncExternalStore(
    subscribeStorage,
    getSavedCurrency,
    getServerStorageSnapshot,
  );

  const preferredLanguage = selectedLang ?? savedLang;
  const language = useMemo(() => {
    if (
      preferredLanguage &&
      (languages.length === 0 || languages.some((l) => l.code === preferredLanguage))
    ) {
      return preferredLanguage;
    }
    return defaultLanguage;
  }, [preferredLanguage, languages, defaultLanguage]);

  const preferredCurrency = selectedCurrency ?? savedCurrency;
  const currency = useMemo(() => {
    if (
      preferredCurrency &&
      (currencies.length === 0 || currencies.some((c) => c.code === preferredCurrency))
    ) {
      return preferredCurrency;
    }
    return defaultCurrency;
  }, [preferredCurrency, currencies, defaultCurrency]);

  // Keep <html lang dir> synchronized with the active language's RTL flag
  useEffect(() => {
    const active = languages.find((l) => l.code === language);
    document.documentElement.lang = language;
    document.documentElement.dir = active?.rtl ? "rtl" : "ltr";
  }, [language, languages]);

  const setLanguage = useCallback((code: string) => {
    const normalized = code.trim().toLowerCase();
    setSelectedLang(normalized);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LANG_STORAGE_KEY, normalized);
      document.cookie = `${LANG_STORAGE_KEY}=${encodeURIComponent(normalized)}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    }
  }, []);

  const setCurrency = useCallback((code: string) => {
    const normalized = code.trim().toUpperCase();
    setSelectedCurrency(normalized);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, normalized);
      document.cookie = `${CURRENCY_STORAGE_KEY}=${encodeURIComponent(normalized)}; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    }
  }, []);

  const t = useCallback(
    (key: string, values?: Record<string, string | number>) =>
      translateKey(translations, key, language, defaultLanguage, values),
    [translations, language, defaultLanguage],
  );

  const localize = useCallback(
    (value: LocalizedString | string | null | undefined, fallback = "") =>
      pickLocalized(value, language, defaultLanguage, fallback),
    [language, defaultLanguage],
  );

  const formatPrice = useCallback(
    (amount: number, from: string = BASE_CURRENCY) => {
      const numeric = Number(amount);
      if (!Number.isFinite(numeric)) return "—";
      const fromCode = (from || BASE_CURRENCY).toUpperCase();
      const target = currencies.find((c) => c.code.toUpperCase() === currency.toUpperCase());
      const source = currencies.find((c) => c.code.toUpperCase() === fromCode);
      const sourceRate = Number(source?.rate_to_bdt ?? 0);
      const targetRate = Number(target?.rate_to_bdt ?? 0);
      // Unavailable / invalid rate: never invent a conversion; show the stored
      // amount in its own currency so the value stays truthful.
      if (!target || !source || !(sourceRate > 0) || !(targetRate > 0)) {
        const symbol = source?.symbol ?? `${fromCode} `;
        return formatCurrencyMoney(numeric, symbol, language);
      }
      const converted = convertCurrencyAmount(numeric, source, target);
      return formatCurrencyMoney(converted, target.symbol, language);
    },
    [currencies, currency, language],
  );

  const value = useMemo<PreferencesContextValue>(
    () => ({
      languages,
      currencies,
      translations,
      language,
      currency,
      defaultLanguage,
      defaultCurrency,
      setLanguage,
      setCurrency,
      t,
      localize,
      formatPrice,
    }),
    [
      languages,
      currencies,
      translations,
      language,
      currency,
      defaultLanguage,
      defaultCurrency,
      setLanguage,
      setCurrency,
      t,
      localize,
      formatPrice,
    ],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used inside <PreferencesProvider>");
  }
  return ctx;
}

export function useT() {
  return usePreferences().t;
}
