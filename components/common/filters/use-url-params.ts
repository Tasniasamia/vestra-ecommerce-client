"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * List page state (page, search, filters) lives in the URL.
 * Refresh / back / shareable links work; changing a filter resets page to 1
 * unless page is included in the patch.
 */
export function useUrlParams() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const update = useCallback(
    (patch: Record<string, string | number | boolean | undefined | null>) => {
      const q = new URLSearchParams(sp.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === null || v === "") q.delete(k);
        else q.set(k, String(v));
      }
      // Any filter/search change (without explicit page) resets to page 1
      if (!("page" in patch)) q.delete("page");
      const qs = q.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, sp],
  );

  const get = useCallback(
    (key: string, fallback = "") => sp.get(key) ?? fallback,
    [sp],
  );

  const getNumber = useCallback(
    (key: string, fallback: number) => {
      const raw = sp.get(key);
      if (raw === null || raw === "") return fallback;
      const n = Number(raw);
      return Number.isFinite(n) ? n : fallback;
    },
    [sp],
  );

  /** Snapshot of common list query fields from the URL. */
  const listQuery = useMemo(() => {
    const page = Math.max(1, getNumber("page", 1));
    const limit = Math.min(100, Math.max(1, getNumber("limit", 20)));
    const search = (sp.get("search") ?? "").trim();
    const sort_by = sp.get("sort_by") ?? undefined;
    const sortDirRaw = sp.get("sort_dir");
    const sort_dir =
      sortDirRaw === "asc" ? "asc" : sortDirRaw === "desc" ? "desc" : undefined;
    const minRaw = sp.get("min_price");
    const maxRaw = sp.get("max_price");
    const min_price = minRaw ? Number(minRaw) : undefined;
    const max_price = maxRaw ? Number(maxRaw) : undefined;
    return {
      page,
      limit,
      search: search || undefined,
      sort_by,
      sort_dir: sort_dir as "asc" | "desc" | undefined,
      min_price: Number.isFinite(min_price as number) ? min_price : undefined,
      max_price: Number.isFinite(max_price as number) ? max_price : undefined,
    };
  }, [sp, getNumber]);

  return { sp, update, get, getNumber, listQuery };
}
