"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import SectionHeader from "@/components/ui/SectionHeader";
import ProductCard, { type FeaturedProductItem } from "@/components/ProductCard";
import { pad2 } from "@/components/hero/data";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useProducts } from "@/hooks/api/use-catalog";
import { easeVestra } from "@/lib/motion";

export default function FeaturedProducts() {
  const { localize } = usePreferences();
  const { data: productsData, isLoading } = useProducts({ limit: 12 }, false);
  const [activeIndex, setActiveIndex] = useState(1);

  const FEATURED_ITEMS: FeaturedProductItem[] = useMemo(() => {
    const dbProducts = productsData?.products ?? [];
    return dbProducts.map((p) => ({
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
        variants: (p.variants?.length ? p.variants : [{ id: "m", size: "M", stock: 10, available: true }]).map(
          (v, vIdx) => ({
            id: p.id * 100 + vIdx,
            a: v.available,
            o: [v.size] as [string],
          }),
        ),
      },
      category_name:
        (p.category_name ? localize(p.category_name) : "") || p.product_type || "Collection",
      short_description:
        localize(p.description) || localize(p.title) || `${p.product_type} · ${p.subcategory}`,
      stock_quantity: p.stock_quantity,
        dbProductId: p.id,
    }));
  }, [productsData, localize]);

  if (isLoading || FEATURED_ITEMS.length === 0) return null;

  const total = FEATURED_ITEMS.length;
  const safeActive = activeIndex % total;

  const prev = () => setActiveIndex((i) => (i - 1 + total) % total);
  const next = () => setActiveIndex((i) => (i + 1) % total);

  // 3 visible cards on desktop: left, center (highlighted), right
  const leftIdx = (safeActive - 1 + total) % total;
  const rightIdx = (safeActive + 1) % total;
  const slots = [
    { idx: leftIdx, role: "left" as const },
    { idx: safeActive, role: "center" as const },
    { idx: rightIdx, role: "right" as const },
  ];

  return (
    <section
      id="featured"
      aria-label="Featured Products"
      className="w-full bg-bg pt-20 text-ink md:pt-28"
    >
      {/* Unified section header + right-side View all button */}
      <SectionHeader
        eyebrow="Featured"
        title="Featured Pieces."
        subtitle="Signature outerwear, heavyweight knitwear, and architectural footwear from the current archive."
        className="pb-12 md:pb-16"
        action={
          <div className="flex items-center gap-3">
            <Link
              href="/product"
              className="btn-primary inline-flex h-11 items-center gap-2 rounded-full border border-ink/20 bg-nav px-6 text-xs font-medium tracking-[0.08em] text-ink uppercase transition-colors duration-300 ease-vestra hover:border-ink hover:bg-ink hover:text-white"
            >
              View all
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        }
      />

      {/* 3-up centered product slider */}
      <div className="container-vestra">
        <div
          className="relative"
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Featured products slider"
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") prev();
            if (e.key === "ArrowRight") next();
          }}
        >
          <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
            <AnimatePresence mode="popLayout" initial={false}>
              {slots.map(({ idx, role }) => {
                const isCenter = role === "center";
                return (
                  <motion.div
                    key={FEATURED_ITEMS[idx].product.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{
                      opacity: isCenter ? 1 : 0.92,
                      y: isCenter ? -10 : 0,
                    }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ duration: 0.55, ease: easeVestra }}
                    className={
                      role === "left"
                        ? "hidden lg:block"
                        : role === "right"
                          ? "hidden md:block"
                          : "block"
                    }
                  >
                    <ProductCard
                      item={FEATURED_ITEMS[idx]}
                      active={isCenter}
                      onSelect={
                        role === "left" ? prev : role === "right" ? next : undefined
                      }
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Bottom slider controls: prev/next arrows + progress indicator */}
          <div className="mt-10 flex items-center justify-between gap-4 md:mt-12">
            <span className="text-xs font-medium tracking-[0.14em] text-muted tabular-nums">
              {pad2(safeActive + 1)} / {pad2(total)}
            </span>

            <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose featured product">
              {FEATURED_ITEMS.map((item, i) => (
                <button
                  key={item.product.id}
                  type="button"
                  role="tab"
                  aria-selected={i === safeActive}
                  aria-label={`Show ${item.product.name}`}
                  onClick={() => setActiveIndex(i)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all duration-400 ease-vestra ${
                    i === safeActive ? "w-8 bg-ink" : "w-2 bg-ink/20 hover:bg-ink/45"
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prev}
                aria-label="Previous product"
                className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-ink/20 bg-nav text-ink transition-colors duration-300 ease-vestra hover:border-ink hover:bg-ink hover:text-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next product"
                className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-ink/20 bg-nav text-ink transition-colors duration-300 ease-vestra hover:border-ink hover:bg-ink hover:text-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
