import type { CurrencyRecord, LocalizedString, TranslationDict } from "@/lib/api/types";

export const BASE_CURRENCY = "BDT";
export const FALLBACK_LANGUAGE = "en";

/**
 * Extract the localized text from a `{ en, bn, ... }` object.
 * Lookup order: active language → site default → "en" → first non-empty value → fallback.
 */
export function pickLocalized(
  value: LocalizedString | string | null | undefined,
  language: string,
  defaultLanguage?: string,
  fallback = "",
): string {
  if (typeof value === "string") return value.trim() || fallback;
  if (!value || typeof value !== "object") return fallback;

  for (const code of [language, defaultLanguage, "en"]) {
    const v = code ? value[code] : undefined;
    if (typeof v === "string" && v.trim()) return v.trim();
  }

  for (const v of Object.values(value)) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }

  return fallback;
}

/** Translate a UI key from the backend `/translations/group` dictionary. */
export function translateKey(
  dict: TranslationDict,
  key: string,
  language: string,
  defaultLanguage?: string,
  values?: Record<string, string | number>,
): string {
  const entry = dict[key];
  let resolved = pickLocalized(entry, language, defaultLanguage, key);

  if (values) {
    resolved = resolved.replace(/\{(\w+)\}/g, (match, token: string) =>
      token in values ? String(values[token]) : match,
    );
  }
  return resolved;
}

/** Convert an amount from `source` currency to `target` currency using BDT as base. */
export function convertCurrencyAmount(
  amount: number,
  source: CurrencyRecord,
  target: CurrencyRecord,
): number {
  if (!source.rate_to_bdt || !target.rate_to_bdt) return amount;
  const inBdt = amount * source.rate_to_bdt;
  return inBdt / target.rate_to_bdt;
}

/** Format a numeric amount with currency symbol using the active locale. */
export function formatCurrencyMoney(amount: number, symbol: string, locale = "en"): string {
  const rounded = Number.isInteger(amount) ? amount : Number(amount.toFixed(2));
  try {
    const formatted = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-US", {
      maximumFractionDigits: 2,
    }).format(rounded);
    return `${symbol}${formatted}`;
  } catch {
    return `${symbol}${rounded.toLocaleString()}`;
  }
}
