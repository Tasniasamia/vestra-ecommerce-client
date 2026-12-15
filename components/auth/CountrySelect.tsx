"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { getCountries, type Country } from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import en from "react-phone-number-input/locale/en";

export interface CountryOption {
  code: Country;
  name: string;
}

const ALL_COUNTRIES: CountryOption[] = getCountries()
  .map((code) => ({
    code,
    name: (en as Record<string, string>)[code] ?? code,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export function findCountryByName(name?: string | null): CountryOption | undefined {
  if (!name?.trim()) return undefined;
  const target = name.trim().toLowerCase();
  return ALL_COUNTRIES.find(
    (c) => c.name.toLowerCase() === target || c.code.toLowerCase() === target,
  );
}

export function CountryFlag({ code }: { code?: Country }) {
  if (!code) return null;
  const Flag = flags[code];
  if (!Flag) return null;
  return (
    <span className="inline-flex h-[15px] w-[22px] shrink-0 overflow-hidden rounded-[2px] shadow-[0_0_0_1px_rgba(24,34,45,0.14)]">
      <Flag title={code} />
    </span>
  );
}

interface CountrySelectProps {
  id?: string;
  value: string;
  onChange: (countryName: string) => void;
  placeholder?: string;
  state?: "error" | "success";
}

export function CountrySelect({
  id = "country",
  value,
  onChange,
  placeholder = "Select country",
  state,
}: CountrySelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(() => findCountryByName(value), [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_COUNTRIES;
    return ALL_COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [query]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();

    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const triggerBorder =
    state === "error"
      ? "border-red-500 bg-red-50/40"
      : state === "success"
        ? "border-emerald-500 bg-emerald-50/30"
        : open
          ? "border-ink bg-white"
          : "border-ink/15 bg-nav/60 hover:border-ink/30";

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex min-h-[42px] w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors focus:border-ink focus:bg-white focus:outline-none ${triggerBorder}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selected ? (
            <>
              <CountryFlag code={selected.code} />
              <span className="truncate text-ink">{selected.name}</span>
            </>
          ) : value?.trim() ? (
            <span className="truncate text-ink">{value}</span>
          ) : (
            <span className="text-muted/70">{placeholder}</span>
          )}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-muted transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-lg border border-ink/15 bg-white shadow-[0_14px_38px_rgba(24,34,45,0.14)]"
        >
          <div className="border-b border-border bg-nav/60 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country..."
                className="w-full rounded-md border border-ink/15 bg-white py-1.5 pr-2.5 pl-8 text-xs text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <ul className="max-h-56 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-muted">No country found</li>
            ) : (
              filtered.map((country) => {
                const isSelected = selected?.code === country.code;
                return (
                  <li key={country.code}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(country.name);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                        isSelected
                          ? "bg-nav font-medium text-ink"
                          : "text-ink/85 hover:bg-nav/70 hover:text-ink"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <CountryFlag code={country.code} />
                        <span className="truncate">{country.name}</span>
                      </span>
                      {isSelected && <Check className="size-3.5 shrink-0 text-ink" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
