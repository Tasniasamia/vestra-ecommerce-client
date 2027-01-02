"use client";

import { useCurrencies } from "@/hooks/api/use-i18n";
import { selectClass } from "@/components/hrm/ui";

export interface CurrencyOptionLike {
  code: string;
  name?: string;
  symbol?: string;
}

/**
 * Shared currency selector backed by the existing Get Currencies API.
 * Handles loading, empty and error states, and keeps a saved/legacy value
 * selectable even when it is not in the active list.
 */
export function CurrencySelect({
  value,
  onChange,
  disabled = false,
  id,
  className,
  activeOnly = true,
  includeEmpty = false,
}: {
  value: string;
  onChange: (code: string) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
  activeOnly?: boolean;
  includeEmpty?: boolean;
}) {
  const { data = [], isLoading, isError, refetch } = useCurrencies(
    activeOnly ? "enable" : undefined,
  );
  const current = (value || "").toUpperCase();
  const list: CurrencyOptionLike[] = data.map((c) => ({
    code: c.code.toUpperCase(),
    name: c.name,
    symbol: c.symbol,
  }));
  if (current && !list.some((c) => c.code === current)) {
    list.unshift({ code: current, name: current });
  }

  return (
    <div className="space-y-1">
      <select
        id={id}
        value={current}
        disabled={disabled || isLoading}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        className={className ?? selectClass}
        aria-busy={isLoading}
      >
        {includeEmpty ? <option value="">Select currency</option> : null}
        {isLoading ? <option value={current}>{current ? current : "Loading currencies..."}</option> : null}
        {isError ? <option value={current}>{current || "Unable to load currencies"}</option> : null}
        {!isLoading && !isError && list.length === 0 ? (
          <option value="">No currencies available</option>
        ) : null}
        {!isLoading
          ? list.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
                {c.name && c.name !== c.code ? ` — ${c.name}` : ""}
                {c.symbol && c.symbol !== c.code ? ` (${c.symbol})` : ""}
              </option>
            ))
          : null}
      </select>
      {isLoading ? <p className="text-[11px] text-muted">Loading currencies...</p> : null}
      {isError ? (
        <p className="text-[11px] text-red-600">
          Unable to load currencies.{" "}
          <button
            type="button"
            onClick={() => refetch()}
            className="font-medium underline underline-offset-2"
          >
            Retry
          </button>
        </p>
      ) : null}
      {!isLoading && !isError && data.length === 0 ? (
        <p className="text-[11px] text-amber-700">
          No active currencies found. Configure currencies in Settings first.
        </p>
      ) : null}
    </div>
  );
}
