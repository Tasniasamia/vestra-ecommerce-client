"use client";

/* eslint-disable @next/next/no-img-element -- existing remote Hero studio looks & shoe cut-outs */

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useLooks, useProducts } from "@/hooks/api/use-catalog";
import { easeVestra } from "@/lib/motion";

interface ShoeCategory {
  id: string;
  label: string;
  productName: string;
  price: number;
  slug: string;
  /** Large right-side editorial look image */
  mainImage: string;
  /** Overlapping square close-up shoe cut-out on the left edge of mainImage */
  insetImage: string;
}

export default function ShoeShowcase() {
  const reduced = !!useReducedMotion();
  const { formatPrice, localize } = usePreferences();
  const { data: shoesData, isLoading } = useProducts({ type: "Shoes", limit: 6 }, false);
  const { data: looks = [] } = useLooks(false);
  const [active, setActive] = useState(0);

  const SHOE_CATEGORIES: ShoeCategory[] = useMemo(() => {
    const dbShoes = shoesData?.products ?? [];
    return dbShoes.map((shoe, idx) => {
      const matchingLook =
        looks.find((l) => l.products.some((p) => p.id === shoe.id)) ??
        looks[idx % Math.max(1, looks.length)];
      const extraImg = shoe.images?.find((img) => img.url && img.url !== shoe.thumbnail_url)?.url;
      return {
        id: `shoe-${shoe.id}`,
        label: (localize(shoe.name) || shoe.subcategory || "FOOTWEAR").toUpperCase(),
        productName: localize(shoe.title) || localize(shoe.name),
        price: shoe.discount_price ?? shoe.price,
        slug: shoe.slug,
        mainImage: matchingLook?.image_url || extraImg || shoe.thumbnail_url,
        insetImage: shoe.thumbnail_url,
      };
    });
  }, [shoesData, looks, localize]);

  if (isLoading || SHOE_CATEGORIES.length === 0) return null;

  const safeActive = active < SHOE_CATEGORIES.length ? active : 0;
  const current = SHOE_CATEGORIES[safeActive];

  return (
    <section
      id="footwear"
      aria-label="Footwear Categories"
      className="w-full bg-bg pt-20 text-ink md:pt-28"
    >
      <div className="container-vestra">
        <div className="rounded-[12px] bg-nav p-6 sm:p-10 md:p-12 lg:p-16">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* LEFT: Pill badge + interactive Shoe Categories list + Shop All CTA */}
            <div className="flex flex-col items-start lg:col-span-5">
              <span className="inline-flex items-center rounded-full border border-ink/25 bg-white px-5 py-1.5 text-[10.5px] font-medium tracking-[0.16em] text-ink uppercase">
                Categories
              </span>

              <div className="mt-8 w-full lg:mt-10" role="tablist" aria-label="Shoe categories">
                {SHOE_CATEGORIES.map((cat, idx) => {
                  const isActive = idx === active;
                  return (
                    <div
                      key={cat.id}
                      onMouseEnter={() => setActive(idx)}
                      className="flex items-center justify-between gap-4 border-b border-ink/12 py-4 transition-colors duration-300 last:border-b-0 sm:py-5"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActive(idx)}
                        className={`cursor-pointer text-left text-[20px] leading-none tracking-[0.02em] uppercase transition-all duration-350 ease-vestra sm:text-[24px] md:text-[26px] ${
                          isActive
                            ? "translate-x-1.5 font-medium text-ink"
                            : "font-normal text-ink/50 hover:translate-x-1 hover:text-ink"
                        }`}
                      >
                        {cat.label}
                      </button>

                      <Link
                        href={`/product/${cat.slug}`}
                        tabIndex={isActive ? 0 : -1}
                        className={`shrink-0 text-[12px] font-medium text-muted underline underline-offset-4 transition-all duration-300 ease-vestra hover:text-ink ${
                          isActive
                            ? "pointer-events-auto translate-x-0 opacity-100"
                            : "pointer-events-none -translate-x-2 opacity-0"
                        }`}
                      >
                        View More
                      </Link>
                    </div>
                  );
                })}
              </div>

              <Link
                href="/product"
                className="btn-primary mt-8 inline-flex h-11 items-center gap-2.5 rounded-full bg-ink px-6 text-xs font-medium tracking-[0.06em] text-white lg:mt-10"
              >
                <span>Shop All Categories</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            {/* RIGHT: Large rounded look image + overlapping square shoe cut-out card */}
            <div className="relative lg:col-span-7 lg:pl-14">
              <div className="relative mx-auto max-w-[520px] lg:ml-auto">
                {/* Main large rounded image */}
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[12px] bg-bg">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={current.id}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.55, ease: easeVestra }}
                      className="flex h-full w-full items-end justify-center px-6 pt-8"
                    >
                      <img
                        src={current.mainImage}
                        alt={`${current.label} — ${current.productName}`}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className="h-full w-full object-contain object-bottom"
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Quiet category caption bottom-right */}
                  <div className="pointer-events-none absolute right-4 bottom-4 rounded-full border border-border bg-white/85 px-3.5 py-1.5 text-[10.5px] font-medium tracking-[0.14em] text-ink uppercase backdrop-blur-md">
                    {current.productName} · {formatPrice(current.price, "USD")}
                  </div>
                </div>

                {/* Overlapping square inset shoe card (breaks out to left-center on desktop) */}
                <Link
                  href={`/product/${current.slug}`}
                  aria-label={`Inspect ${current.productName}`}
                  className="group absolute bottom-5 left-4 z-20 block h-32 w-32 overflow-hidden rounded-[12px] border border-border bg-white p-3 shadow-[0_22px_48px_-18px_rgba(24,34,45,0.28)] transition-transform duration-500 ease-vestra hover:scale-105 sm:h-44 sm:w-44 sm:p-4 lg:top-1/2 lg:bottom-auto lg:-left-20 lg:h-48 lg:w-48 lg:-translate-y-1/2"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={`${current.id}-inset`}
                      src={current.insetImage}
                      alt={current.productName}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.94 }}
                      transition={{ duration: 0.45, ease: easeVestra }}
                      className="h-full w-full object-contain drop-shadow-[0_12px_18px_rgba(24,34,45,0.16)]"
                    />
                  </AnimatePresence>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
