"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import SectionHeader from "@/components/ui/SectionHeader";
import ProductCard from "@/components/ProductCard";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useCategories, useProducts } from "@/hooks/api/use-catalog";
import { buildProductListParams } from "@/lib/api/list-query";
import { useUrlParams } from "@/components/common/filters/use-url-params";
import {
  PRICE_MAX,
  PRICE_MIN,
  type CatalogItem,
} from "@/lib/catalog";
import { easeVestra } from "@/lib/motion";

type SortKey = "best" | "new" | "price-asc" | "price-desc" | "rating-desc";

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "best", label: "Best Seller" },
  { value: "new", label: "New Released" },
  { value: "price-asc", label: "Price - Low to High" },
  { value: "price-desc", label: "Price - High to Low" },
  { value: "rating-desc", label: "Rating - High to Low" },
];

const RATING_LEVELS = [5, 4, 3, 2, 1] as const;
const PAGE_SIZE = 6;

function Stars({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-ink" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.5 14.9 8.4l6.5.95-4.7 4.58 1.11 6.47L12 17.34 6.19 20.4l1.11-6.47-4.7-4.58 6.5-.95L12 2.5Z" />
        </svg>
      ))}
    </span>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`text-muted transition-transform duration-300 ease-vestra ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export default function ProductCatalog() {
  const searchParams = useSearchParams();
  const { update, listQuery } = useUrlParams();
  const urlCategory = searchParams.get("category") || "";
  const urlType = searchParams.get("type") || "";
  const urlSearch = listQuery.search ?? "";

  const { localize, formatPrice } = usePreferences();
  const { data: dbCategories = [] } = useCategories(false);

  const [sort, setSort] = useState<SortKey>("best");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [newOnly, setNewOnly] = useState(false);
  const [selectedCategoriesState, setSelectedCategoriesState] = useState<{
    source: string;
    values: string[];
  }>({ source: urlCategory, values: [] });
  const [selectedRatings, setSelectedRatings] = useState<number[]>([]);
  const [minPrice, setMinPrice] = useState(listQuery.min_price ?? PRICE_MIN);
  const [maxPrice, setMaxPrice] = useState(listQuery.max_price ?? Math.max(PRICE_MAX, 500));
  // Local search input state, tagged with the URL type it was seeded from so a new
  // `?type=` in the URL replaces it without an effect.
  const [queryState, setQueryState] = useState({ type: urlType, value: urlSearch || urlType });
  const setQuery = (value: string) => setQueryState({ type: urlType, value });
  // Page is tagged with the URL filter combination; changing URL filters starts at page 1.
  const filterKey = `${urlCategory}|${urlType}|${urlSearch}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: listQuery.page });
  const page = pageState.key === filterKey ? pageState.page : 1;
  const setPage = (next: number) => setPageState({ key: filterKey, page: next });

  const resolvedUrlCategory = useMemo(() => {
    if (!urlCategory) return "";
    const match = dbCategories.find(
      (c) => c.slug.toLowerCase() === urlCategory.toLowerCase(),
    );
    return match ? localize(match.name) || match.slug : urlCategory;
  }, [urlCategory, dbCategories, localize]);

  const selectedCategories = useMemo(
    () =>
      selectedCategoriesState.source === urlCategory
        ? selectedCategoriesState.values
        : resolvedUrlCategory
          ? [resolvedUrlCategory]
          : [],
    [selectedCategoriesState, urlCategory, resolvedUrlCategory],
  );

  const query =
    queryState.type === urlType ? queryState.value : urlType || urlSearch;

  // Map UI sort → backend query-builder sort (server-side where possible)
  const apiSort =
    sort === "price-asc"
      ? { sort_by: "price", sort_dir: "asc" as const }
      : sort === "price-desc"
        ? { sort_by: "price", sort_dir: "desc" as const }
        : sort === "new"
          ? { sort_by: "created_at", sort_dir: "desc" as const }
          : { sort_by: "created_at", sort_dir: "desc" as const };

  const apiRating =
    selectedRatings.length === 1 ? selectedRatings[0] : undefined;

  const productFilters = buildProductListParams({
    search: query.trim() || undefined,
    category: selectedCategories.length === 1
      ? dbCategories.find((c) => (localize(c.name) || c.slug) === selectedCategories[0])?.slug
      : urlCategory || undefined,
    type: urlType || undefined,
    page: 1,
    limit: 100,
    min_price: minPrice > PRICE_MIN ? minPrice : undefined,
    max_price: maxPrice < Math.max(PRICE_MAX, 500) ? maxPrice : undefined,
    ...apiSort,
    rating: apiRating,
  });

  const { data: dbProductsData } = useProducts(productFilters, false);

  // Live items from NeonDB ONLY
  const items: CatalogItem[] = useMemo(() => {
    const dbProducts = dbProductsData?.products ?? [];
    return dbProducts.map((p) => {
      const catLabel =
        (p.category_name ? localize(p.category_name) : "") || p.product_type || "Collection";
      const badge = (p.detailed_info?.badge ?? "").toLowerCase();
      return {
        product: {
          id: p.slug,
          name: localize(p.name) || p.slug,
          vendor: "VESTRA",
          type: p.subcategory || p.product_type,
          price: p.discount_price ?? p.price,
          legend: p.product_type === "Shoes" ? "Shoe size" : "Size",
          image: p.thumbnail_url,
          h400: 520,
          h160: 208,
          url: `/product/${p.slug}`,
          variants: (p.variants?.length
            ? p.variants
            : [{ id: "m", size: "M", stock: 10, available: true }]
          ).map((v, idx) => ({
            id: p.id * 100 + idx,
            a: v.available,
            o: [v.size] as [string],
          })),
        },
        category_name: catLabel,
        short_description:
          localize(p.description) || localize(p.title) || `${p.product_type} · ${p.subcategory}`,
        stock_quantity: p.stock_quantity,
        rating: Number(p.rating ?? 0),
        reviews: Number(p.reviews_count ?? 0),
        dbProductId: p.id,
        isNew: badge.includes("new") || badge.includes("season") || badge.includes("winter"),
        isBestSeller: (p.likes_count ?? 0) > 0 || p.stock_quantity >= 30,
      };
    });
  }, [dbProductsData, localize]);

  const categoryOptions: string[] = useMemo(() => {
    return dbCategories.map((c) => localize(c.name) || c.slug);
  }, [dbCategories, localize]);

  const dynamicMaxPrice = useMemo(() => {
    const highest = items.reduce((max, i) => Math.max(max, i.product.price), PRICE_MAX);
    return Math.max(PRICE_MAX, Math.ceil(highest / 50) * 50);
  }, [items]);

  // Collapsible filter accordions
  const [catOpen, setCatOpen] = useState(true);
  const [ratingOpen, setRatingOpen] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const toggleCategory = (cat: string) => {
    setPage(1);
    setSelectedCategoriesState((prev) => {
      const current =
        prev.source === urlCategory
          ? prev.values
          : resolvedUrlCategory
            ? [resolvedUrlCategory]
            : [];
      return {
        source: urlCategory,
        values: current.includes(cat)
          ? current.filter((c) => c !== cat)
          : [...current, cat],
      };
    });
  };

  const toggleRating = (r: number) => {
    setPage(1);
    setSelectedRatings((prev) =>
      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r],
    );
  };

  const resetAll = () => {
    setSort("best");
    setInStockOnly(false);
    setNewOnly(false);
    setSelectedCategoriesState({ source: "", values: [] });
    setSelectedRatings([]);
    setMinPrice(PRICE_MIN);
    setMaxPrice(dynamicMaxPrice);
    setQuery("");
    setPage(1);
    update({ category: undefined, type: undefined, search: undefined });
  };

  const hasFilters =
    inStockOnly ||
    newOnly ||
    selectedCategories.length > 0 ||
    selectedRatings.length > 0 ||
    minPrice > PRICE_MIN ||
    maxPrice < dynamicMaxPrice ||
    query.trim().length > 0 ||
    Boolean(urlCategory || urlType || urlSearch);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (inStockOnly && item.stock_quantity <= 0) return false;
      if (newOnly && !item.isNew) return false;
      if (
        selectedCategories.length > 0 &&
        !selectedCategories.some(
          (sel) => sel.toLowerCase() === item.category_name.toLowerCase(),
        )
      ) {
        return false;
      }
      if (selectedRatings.length > 0) {
        // Exact star match: 3 stars = only items rated 3 (not "3 & up")
        const stars = Math.floor(item.rating);
        if (!selectedRatings.includes(stars)) return false;
      }
      if (item.product.price < minPrice || item.product.price > maxPrice) return false;
      if (
        q &&
        !item.product.name.toLowerCase().includes(q) &&
        !item.product.type.toLowerCase().includes(q) &&
        !item.category_name.toLowerCase().includes(q) &&
        !item.short_description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "best":
          return Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)) || b.reviews - a.reviews;
        case "new":
          return Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)) || b.rating - a.rating;
        case "price-asc":
          return a.product.price - b.product.price;
        case "price-desc":
          return b.product.price - a.product.price;
        case "rating-desc":
          return b.rating - a.rating;
      }
    });
  }, [items, sort, inStockOnly, newOnly, selectedCategories, selectedRatings, minPrice, maxPrice, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const paginated = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const goToPage = (nextPage: number) => {
    const clamped = Math.min(totalPages, Math.max(1, nextPage));
    setPage(clamped);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clampedMax = Math.min(maxPrice, dynamicMaxPrice);
  const minPct = ((minPrice - PRICE_MIN) / Math.max(1, dynamicMaxPrice - PRICE_MIN)) * 100;
  const maxPct = ((clampedMax - PRICE_MIN) / Math.max(1, dynamicMaxPrice - PRICE_MIN)) * 100;

  const sidebarContent = (
    <div className="flex flex-col gap-4">
      {/* 1. Sort card */}
      <div className="rounded-[12px] border border-border bg-nav p-5">
        <div className="mb-3.5 flex items-center justify-between">
          <h2 className="m-0 text-[13px] font-medium tracking-[0.02em] text-ink">Sort</h2>
          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="cursor-pointer text-[11px] font-medium text-muted underline underline-offset-4 transition-colors hover:text-ink"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Sort products">
          {SORT_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-ink/85 transition-colors hover:text-ink"
            >
              <input
                type="radio"
                name="catalog-sort"
                value={opt.value}
                checked={sort === opt.value}
                onChange={() => setSort(opt.value)}
                className="h-3.5 w-3.5 accent-ink"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 2. Availability card */}
      <div className="rounded-[12px] border border-border bg-nav p-5">
        <div className="flex flex-col gap-2.5">
          <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-ink/85 hover:text-ink">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded-[3px] accent-ink"
            />
            <span>In Stock</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 text-[12.5px] text-ink/85 hover:text-ink">
            <input
              type="checkbox"
              checked={newOnly}
              onChange={(e) => setNewOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded-[3px] accent-ink"
            />
            <span>New Season</span>
          </label>
        </div>
      </div>

      {/* 3. Filters card (collapsible Categories + Ratings) */}
      <div className="rounded-[12px] border border-border bg-nav p-5">
        <h2 className="m-0 pb-3 text-[13px] font-medium tracking-[0.02em] text-ink">Filters</h2>

        {/* Categories accordion */}
        <div className="border-t border-border py-3">
          <button
            type="button"
            onClick={() => setCatOpen((v) => !v)}
            aria-expanded={catOpen}
            className="flex w-full cursor-pointer items-center justify-between text-[12.5px] font-medium text-ink"
          >
            <span>Categories</span>
            <Chevron open={catOpen} />
          </button>

          {catOpen && (
            <div className="mt-3 flex flex-col gap-2.5">
              {categoryOptions.map((cat) => {
                const count = items.filter(
                  (i) => i.category_name.toLowerCase() === cat.toLowerCase(),
                ).length;
                const checked = selectedCategories.includes(cat);
                return (
                  <label
                    key={cat}
                    className="flex cursor-pointer items-center justify-between text-[12.5px] text-ink/85 hover:text-ink"
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(cat)}
                        className="h-3.5 w-3.5 rounded-[3px] accent-ink"
                      />
                      <span>{cat}</span>
                    </span>
                    <span className="text-[11px] text-muted tabular-nums">{count}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Ratings accordion */}
        <div className="border-t border-border pt-3">
          <button
            type="button"
            onClick={() => setRatingOpen((v) => !v)}
            aria-expanded={ratingOpen}
            className="flex w-full cursor-pointer items-center justify-between text-[12.5px] font-medium text-ink"
          >
            <span>Ratings</span>
            <Chevron open={ratingOpen} />
          </button>

          {ratingOpen && (
            <div className="mt-3 flex flex-col gap-2.5">
              {RATING_LEVELS.map((stars) => {
                const checked = selectedRatings.includes(stars);
                return (
                  <label
                    key={stars}
                    className="flex cursor-pointer items-center gap-2.5 text-[12px] text-ink/85 hover:text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRating(stars)}
                      aria-label={`${stars} star${stars === 1 ? "" : "s"}`}
                      className="h-3.5 w-3.5 rounded-[3px] accent-ink"
                    />
                    <Stars count={stars} />
                    <span className="text-[11px] text-muted">
                      {stars} star{stars === 1 ? "" : "s"}
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 4. Shop by Price (dual range slider) */}
      <div className="rounded-[12px] border border-border bg-nav p-5">
        <h2 className="m-0 mb-4 text-[13px] font-medium tracking-[0.02em] text-ink">
          Shop by Price
        </h2>

        <div className="relative flex h-6 items-center">
          {/* Track background */}
          <div className="h-[3px] w-full rounded-full bg-ink/15" />
          {/* Active range fill */}
          <div
            className="pointer-events-none absolute h-[3px] rounded-full bg-ink"
            style={{ left: `${minPct}%`, right: `${100 - maxPct}%` }}
          />
          {/* Min range input */}
          <input
            type="range"
            min={PRICE_MIN}
            max={dynamicMaxPrice}
            step={5}
            value={minPrice}
            aria-label="Minimum price"
            onChange={(e) => setMinPrice(Math.min(Number(e.target.value), clampedMax - 10))}
            className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-ink [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-ink [&::-webkit-slider-thumb]:shadow"
          />
          {/* Max range input */}
          <input
            type="range"
            min={PRICE_MIN}
            max={dynamicMaxPrice}
            step={5}
            value={clampedMax}
            aria-label="Maximum price"
            onChange={(e) => setMaxPrice(Math.max(Number(e.target.value), minPrice + 10))}
            className="pointer-events-none absolute inset-0 h-full w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-ink [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-ink [&::-webkit-slider-thumb]:shadow"
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[12px] font-medium text-ink tabular-nums">
          <span>{formatPrice(minPrice, "USD")}</span>
          <span>{formatPrice(clampedMax, "USD")}</span>
        </div>
      </div>
    </div>
  );

  return (
    <section className="w-full bg-bg py-14 text-ink md:py-20">
      <SectionHeader
        eyebrow="Catalog"
        title="All Pieces."
        subtitle="Explore the full VESTRA archive — filter by category, price range, availability, and rating."
        className="pb-10 md:pb-12"
        action={
          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            <div className="relative flex-1 sm:w-60">
              <input
                type="search"
                value={query}
                onChange={(e) => {setQuery(e.target.value); update({ search: e.target.value.trim() || undefined })}}
                placeholder="Search pieces..."
                aria-label="Search pieces"
                className="h-11 w-full rounded-full border border-border bg-nav pr-4 pl-10 text-xs text-ink placeholder:text-muted focus:border-ink focus:outline-none"
              />
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
              >
                <circle cx="11" cy="11" r="6.5" />
                <path d="m20 20-4.2-4.2" />
              </svg>
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-ink/20 bg-nav px-4 text-xs font-medium text-ink lg:hidden"
            >
              Filters
            </button>
          </div>
        }
      />

      <div className="container-vestra">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[270px_minmax(0,1fr)]">
          {/* Desktop sticky sidebar */}
          <aside className="hidden lg:sticky lg:top-24 lg:block" aria-label="Product filters">
            {sidebarContent}
          </aside>

          {/* Mobile collapsible filter drawer */}
          <AnimatePresence>
            {mobileFiltersOpen && (
              <motion.aside
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35, ease: easeVestra }}
                className="overflow-hidden lg:hidden"
                aria-label="Product filters"
              >
                <div className="pb-4">{sidebarContent}</div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Main product cards column */}
          <div className="min-w-0">
            {/* Result count & active chips */}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <p className="m-0 text-xs font-medium tracking-[0.06em] text-muted uppercase tabular-nums">
                {filtered.length === 0
                  ? "Showing 0 pieces"
                  : `Showing ${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, filtered.length)} of ${filtered.length} ${
                      filtered.length === 1 ? "piece" : "pieces"
                    }`}
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetAll}
                  className="cursor-pointer text-xs font-medium text-ink underline underline-offset-4"
                >
                  Clear all filters
                </button>
              )}
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[12px] border border-border bg-nav px-6 py-20 text-center">
                <p className="m-0 text-base font-medium text-ink">No pieces match your filters.</p>
                <p className="mt-1.5 text-xs text-muted">
                  Try widening your price range or clearing a category filter.
                </p>
                <button
                  type="button"
                  onClick={resetAll}
                  className="btn-primary mt-6 cursor-pointer rounded-full bg-ink px-6 py-2.5 text-xs font-medium tracking-[0.06em] text-white uppercase"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
                  {paginated.map((item) => (
                    <ProductCard key={item.product.id} item={item} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <nav
                    aria-label="Pagination"
                    className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8"
                  >
                    <span className="text-xs font-medium tracking-[0.12em] text-muted uppercase tabular-nums">
                      Page {String(currentPage).padStart(2, "0")} of{" "}
                      {String(totalPages).padStart(2, "0")}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => goToPage(currentPage - 1)}
                        disabled={currentPage <= 1}
                        aria-label="Previous page"
                        className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-ink/20 bg-nav text-ink transition-colors duration-300 ease-vestra hover:border-ink hover:bg-ink hover:text-white disabled:cursor-default disabled:opacity-35 disabled:hover:border-ink/20 disabled:hover:bg-nav disabled:hover:text-ink"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M19 12H5M11 6l-6 6 6 6" />
                        </svg>
                      </button>

                      {Array.from({ length: totalPages }, (_, i) => {
                        const p = i + 1;
                        const active = p === currentPage;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => goToPage(p)}
                            aria-current={active ? "page" : undefined}
                            aria-label={`Page ${p}`}
                            className={`grid h-10 min-w-10 cursor-pointer place-items-center rounded-full border px-3 text-xs font-medium tabular-nums transition-colors duration-300 ease-vestra ${
                              active
                                ? "border-ink bg-ink text-white"
                                : "border-border bg-nav text-ink hover:border-ink/40 hover:bg-white"
                            }`}
                          >
                            {String(p).padStart(2, "0")}
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => goToPage(currentPage + 1)}
                        disabled={currentPage >= totalPages}
                        aria-label="Next page"
                        className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-ink/20 bg-nav text-ink transition-colors duration-300 ease-vestra hover:border-ink hover:bg-ink hover:text-white disabled:cursor-default disabled:opacity-35 disabled:hover:border-ink/20 disabled:hover:bg-nav disabled:hover:text-ink"
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M5 12h14M13 6l6 6-6 6" />
                        </svg>
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
