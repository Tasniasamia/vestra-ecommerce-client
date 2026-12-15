"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUrlParams } from "./use-url-params";

export type BarFilter = {
  /** URL / backend query key, e.g. "category_id", "type", "status" */
  key: string;
  label: string;
  options: { value: string; label: string }[];
};

type Props = {
  placeholder?: string;
  filters?: BarFilter[];
  className?: string;
  /** Debounce ms for search typing (default 400) */
  debounceMs?: number;
  /** Show clear-all when any filter/search is active */
  showClear?: boolean;
};

/**
 * Reusable search + chip filters for any list page.
 * Does not fetch data - only updates the URL. Parent reads URL and calls the API.
 */
export function SearchFilterBar({
  placeholder = "Search...",
  filters = [],
  className,
  debounceMs = 400,
  showClear = true,
}: Props) {
  const { sp, update } = useUrlParams();
  const urlSearch = sp.get("search") ?? "";
  const [text, setText] = useState(urlSearch);
  const [seen, setSeen] = useState(urlSearch);

  // Sync input when URL changes externally (e.g. Clear filters)
  if (seen !== urlSearch) {
    setSeen(urlSearch);
    if (text.trim() !== urlSearch) setText(urlSearch);
  }

  useEffect(() => {
    const t = setTimeout(() => {
      const next = text.trim();
      if (next === urlSearch) return;
      update({ search: next || undefined });
    }, debounceMs);
    return () => clearTimeout(t);
  }, [text, urlSearch, update, debounceMs]);

  const hasActive =
    Boolean(urlSearch) ||
    filters.some((f) => {
      const v = sp.get(f.key);
      return v !== null && v !== "";
    });

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-[#DCE3E8] bg-white p-4 shadow-xs",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A8792]" />
          <input
            type="search"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] py-2 pr-3 pl-9 text-sm text-[#18222D] outline-none focus:border-[#18222D]"
            aria-label={placeholder}
          />
        </div>

        {showClear && hasActive ? (
          <button
            type="button"
            onClick={() => {
              const patch: Record<string, string | undefined> = {
                search: undefined,
              };
              for (const f of filters) {
                patch[f.key] = undefined;
              }
              update(patch);
              setText("");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE3E8] px-3 py-2 text-xs font-medium text-[#56616A] hover:bg-[#F5F7F8]"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </button>
        ) : null}
      </div>

      {filters.length > 0 ? (
        <div className="flex flex-col gap-2">
          {filters.map((f) => {
            const current = sp.get(f.key) ?? "";
            return (
              <div
                key={f.key}
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label={f.label}
              >
                <span className="text-xs font-medium text-[#7A8792]">{f.label}:</span>
                <button
                  type="button"
                  onClick={() => update({ [f.key]: undefined })}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    current === ""
                      ? "bg-[#18222D] text-white"
                      : "bg-[#F0F3F5] text-[#56616A] hover:bg-[#E5EAEF]",
                  )}
                >
                  All
                </button>
                {f.options.map((opt) => {
                  const active = current === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        update({ [f.key]: active ? undefined : opt.value })
                      }
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                        active
                          ? "bg-[#18222D] text-white"
                          : "bg-[#F0F3F5] text-[#56616A] hover:bg-[#E5EAEF]",
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
