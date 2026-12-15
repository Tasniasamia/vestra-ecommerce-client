"use client";

import { usePreferences } from "@/components/providers/PreferencesProvider";

export function PreferenceSwitchers({ compact = false }: { compact?: boolean }) {
  const { languages, currencies, language, currency, setLanguage, setCurrency } = usePreferences();

  if (languages.length === 0 && currencies.length === 0) return null;

  const selectCls = compact
    ? "cursor-pointer rounded-md border border-ink/12 bg-nav/70 px-2 py-1 text-xs font-medium text-ink transition-colors hover:bg-bg focus:border-ink focus:outline-none"
    : "cursor-pointer rounded-md border border-ink/12 bg-white/80 px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink/30 focus:border-ink focus:outline-none";

  return (
    <div className="flex items-center gap-1.5">
      {languages.length > 0 && (
        <select
          aria-label="Select language"
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className={selectCls}
        >
          {languages.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {compact ? lang.code.toUpperCase() : lang.name}
            </option>
          ))}
        </select>
      )}

      {currencies.length > 0 && (
        <select
          aria-label="Select currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className={selectCls}
        >
          {currencies.map((cur) => (
            <option key={cur.code} value={cur.code}>
              {cur.symbol} {cur.code}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
