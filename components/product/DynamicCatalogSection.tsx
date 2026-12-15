"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Heart, MessageSquare, Package, X } from "lucide-react";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useCategories, useProducts } from "@/hooks/api/use-catalog";

export default function DynamicCatalogSection() {
  const searchParams = useSearchParams();
  const categorySlug = searchParams.get("category") || undefined;
  const productType = searchParams.get("type") || undefined;

  const { localize, formatPrice } = usePreferences();
  const { data: categories = [] } = useCategories(false);
  const { data: productsData, isLoading } = useProducts(
    {
      category: categorySlug,
      type: productType,
      limit: 24,
    },
    false,
  );

  const products = productsData?.products ?? [];
  const activeCategory = categories.find((c) => c.slug === categorySlug);

  if (!isLoading && products.length === 0 && !categorySlug && !productType) {
    return null;
  }

  return (
    <section className="w-full bg-bg pt-12 pb-6 text-ink">
      <div className="container-vestra">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
              Live Storefront Catalog
            </p>
            <h2 className="mt-1 text-2xl font-medium tracking-tight text-ink">
              {activeCategory
                ? localize(activeCategory.name)
                : productType
                  ? `${productType} Collection`
                  : "Latest Releases"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(categorySlug || productType) && (
              <Link
                href="/product"
                className="inline-flex items-center gap-1.5 rounded-full border border-ink bg-ink px-3.5 py-1.5 text-xs font-medium text-white"
              >
                <span>
                  {activeCategory ? localize(activeCategory.name) : categorySlug || productType}
                </span>
                <X className="h-3.5 w-3.5" />
              </Link>
            )}
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/product?category=${encodeURIComponent(cat.slug)}`}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  cat.slug === categorySlug
                    ? "border-ink bg-ink text-white"
                    : "border-border bg-nav text-ink hover:border-ink/40"
                }`}
              >
                {localize(cat.name)} ({cat.product_count})
              </Link>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[380px] animate-pulse rounded-[12px] border border-border bg-nav"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-nav py-14 text-center">
            <Package className="h-9 w-9 text-muted" />
            <p className="mt-3 text-sm font-medium text-ink">
              No enabled products found in this selection yet.
            </p>
            <Link
              href="/product"
              className="mt-4 rounded-full bg-ink px-4 py-2 text-xs font-medium text-white"
            >
              Clear Filter
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.slug}`}
                className="group flex flex-col overflow-hidden rounded-[12px] border border-border bg-nav transition hover:border-ink/35 hover:shadow-md"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#E6ECF0]">
                  {p.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.thumbnail_url}
                      alt={localize(p.name)}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted">
                      <Package className="h-8 w-8" />
                    </div>
                  )}
                  {p.detailed_info?.badge && (
                    <span className="absolute top-3 left-3 rounded-full bg-ink/90 px-2.5 py-1 text-[10px] font-medium tracking-wider text-white uppercase">
                      {p.detailed_info.badge}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p className="text-[11px] font-medium tracking-wider text-muted uppercase">
                      {p.product_type}
                      {p.subcategory ? ` · ${p.subcategory}` : ""}
                    </p>
                    <h3 className="mt-1 truncate text-sm font-medium text-ink">
                      {localize(p.name)}
                    </h3>
                    {localize(p.title) && (
                      <p className="mt-0.5 truncate text-xs text-muted">{localize(p.title)}</p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                    <div className="flex items-baseline gap-1.5 text-sm">
                      {p.discount_price != null ? (
                        <>
                          <span className="font-semibold text-ink">
                            {formatPrice(p.discount_price, "USD")}
                          </span>
                          <span className="text-xs text-muted line-through">
                            {formatPrice(p.price, "USD")}
                          </span>
                        </>
                      ) : (
                        <span className="font-semibold text-ink">
                          {formatPrice(p.price, "USD")}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3 w-3" />
                        {p.likes_count ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        {p.comments_count ?? 0}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
