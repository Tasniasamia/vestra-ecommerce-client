"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

function buildPageItems(current: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

export interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  limitOptions?: number[];
  itemLabel?: string;
  className?: string;
}

/**
 * Shared list pagination with page-size ("rows per page") controls.
 * Purely presentational — the parent owns the page/limit state (URL or local).
 */
export function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 15, 25, 50],
  itemLabel = "items",
  className,
}: PaginationProps) {
  const safeTotal = Number.isFinite(total) ? total : 0;
  if (safeTotal <= 0) return null;

  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const from = (safePage - 1) * limit + 1;
  const to = Math.min(safeTotal, safePage * limit);
  const pageItems = buildPageItems(safePage, safeTotalPages);
  const label = safeTotal === 1 ? itemLabel.replace(/s$/, "") : itemLabel;

  return (
    <div
      className={cn(
        "mt-4 flex flex-col gap-3 border-t border-border pt-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular-nums">
          Showing {from}–{to} of {safeTotal} {label}
        </span>
        {onLimitChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows per page</span>
            <select
              aria-label="Rows per page"
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="cursor-pointer rounded-md border border-ink/15 bg-white px-2 py-1 text-xs font-medium text-ink focus:border-ink focus:outline-none"
            >
              {Array.from(new Set([...limitOptions, limit]))
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <span className="mr-1 tabular-nums">
          Page {safePage} of {safeTotalPages}
        </span>
        <button
          type="button"
          aria-label="Previous page"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-white text-ink transition-colors hover:bg-nav disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="size-3.5" />
        </button>

        {pageItems.map((item, idx) =>
          item === "ellipsis" ? (
            <span key={`ellipsis-${idx}`} className="px-1 text-muted">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              aria-current={item === safePage ? "page" : undefined}
              onClick={() => onPageChange(item)}
              className={cn(
                "inline-flex size-7 cursor-pointer items-center justify-center rounded-md border text-xs font-medium tabular-nums transition-colors",
                item === safePage
                  ? "border-ink bg-ink text-white"
                  : "border-ink/15 bg-white text-ink hover:bg-nav",
              )}
            >
              {item}
            </button>
          ),
        )}

        <button
          type="button"
          aria-label="Next page"
          disabled={safePage >= safeTotalPages}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-white text-ink transition-colors hover:bg-nav disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
