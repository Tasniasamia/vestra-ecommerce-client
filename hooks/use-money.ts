"use client";

import { useCallback } from "react";
import { usePreferences } from "@/components/providers/PreferencesProvider";

/**
 * Format a stored amount in its original currency, converted into the active
 * app-wide display currency (from the navbar currency selector).
 * Returns "—" for missing/invalid values.
 */
export function useMoney() {
  const { formatPrice } = usePreferences();
  return useCallback(
    (value: string | number | null | undefined, currency = "BDT"): string => {
      if (value === null || value === undefined || value === "") return "—";
      const amount = Number(value);
      if (!Number.isFinite(amount)) return "—";
      return formatPrice(amount, currency || "BDT");
    },
    [formatPrice],
  );
}
