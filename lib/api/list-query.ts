/**
 * Shared list-query helpers — mirrors backend QueryBuilder param names
 * so any page can build consistent API query objects from URL / local state.
 */

export type SortDir = "asc" | "desc";

export interface ListQueryBase {
  page?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  sort_dir?: SortDir;
  min_price?: number;
  max_price?: number;
  from_date?: string;
  to_date?: string;
  [key: string]: string | number | boolean | undefined;
}

/** Drop empty values so axios does not send `search=` etc. */
export function cleanListParams<T extends Record<string, unknown>>(params: T): Partial<T> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    out[k] = v;
  }
  return out as Partial<T>;
}

/**
 * Build product list params (public + admin) from a loose object / URL snapshot.
 */
export function buildProductListParams(input: {
  page?: number;
  limit?: number;
  search?: string;
  category_id?: number | string;
  category?: string;
  type?: string;
  subcategory?: string;
  sort_by?: string;
  sort_dir?: SortDir;
  min_price?: number;
  max_price?: number;
  rating?: number;
}): ListQueryBase {
  return cleanListParams({
    page: input.page,
    limit: input.limit,
    search: input.search?.trim() || undefined,
    category_id:
      input.category_id !== undefined && input.category_id !== ""
        ? Number(input.category_id)
        : undefined,
    category: input.category || undefined,
    type: input.type || undefined,
    subcategory: input.subcategory || undefined,
    sort_by: input.sort_by,
    sort_dir: input.sort_dir,
    min_price: input.min_price,
    max_price: input.max_price,
    rating: input.rating,
  });
}

export function buildFaqListParams(input: {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  active_only?: boolean;
  sort_by?: string;
  sort_dir?: SortDir;
}): ListQueryBase {
  return cleanListParams({
    page: input.page,
    limit: input.limit,
    search: input.search?.trim() || undefined,
    category: input.category || undefined,
    active_only: input.active_only,
    sort_by: input.sort_by,
    sort_dir: input.sort_dir,
  });
}
