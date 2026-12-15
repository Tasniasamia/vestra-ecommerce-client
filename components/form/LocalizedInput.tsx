"use client";

import type { LanguageRecord, LocalizedString } from "@/lib/api/types";
import { authFieldErrorClass, authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";

interface LocalizedInputProps {
  label: string;
  languages: LanguageRecord[];
  value: LocalizedString;
  onChange: (next: LocalizedString) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  error?: string;
}

/**
 * Renders one input/textarea per active language from `/api/v1/languages`.
 * Outputs a `LocalizedString` object `{ en: "...", bn: "..." }` for PostgreSQL JSONB columns.
 */
export function LocalizedInput({
  label,
  languages,
  value,
  onChange,
  multiline = false,
  rows = 3,
  placeholder,
  error,
}: LocalizedInputProps) {
  const activeLanguages =
    languages.length > 0
      ? languages
      : [
          {
            id: 1,
            name: "English",
            code: "en",
            rtl: false,
            is_active: true,
            is_default: true,
            flag: "GB",
            created_at: "",
            updated_at: "",
          },
        ];

  const handleLangChange = (code: string, text: string) => {
    onChange({
      ...value,
      [code]: text,
    });
  };

  return (
    <div className="space-y-3 rounded-lg border border-ink/10 bg-nav/40 p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-[0.04em] text-ink uppercase">
          {label}
        </span>
        <span className="text-[11px] text-muted">
          {activeLanguages.length} language{activeLanguages.length === 1 ? "" : "s"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {activeLanguages.map((lang) => {
          const fieldVal = value[lang.code] ?? "";
          return (
            <div key={lang.code} className={multiline ? "md:col-span-2" : ""}>
              <label className={authLabelClass}>
                {label}{" "}
                <span className="font-normal text-muted">
                  ({lang.name} · {lang.code.toUpperCase()})
                </span>
              </label>
              {multiline ? (
                <textarea
                  rows={rows}
                  dir={lang.rtl ? "rtl" : "ltr"}
                  value={fieldVal}
                  onChange={(e) => handleLangChange(lang.code, e.target.value)}
                  placeholder={lang.code === "en" ? placeholder : `${label} in ${lang.name}`}
                  className={getAuthInputClass(error ? "error" : undefined)}
                />
              ) : (
                <input
                  type="text"
                  dir={lang.rtl ? "rtl" : "ltr"}
                  value={fieldVal}
                  onChange={(e) => handleLangChange(lang.code, e.target.value)}
                  placeholder={lang.code === "en" ? placeholder : `${label} in ${lang.name}`}
                  className={getAuthInputClass(error ? "error" : undefined)}
                />
              )}
            </div>
          );
        })}
      </div>

      {error && <p className={authFieldErrorClass}>{error}</p>}
    </div>
  );
}
