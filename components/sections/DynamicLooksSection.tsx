"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import SectionHeader from "@/components/ui/SectionHeader";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useLooks } from "@/hooks/api/use-catalog";

export default function DynamicLooksSection() {
  const { localize, formatPrice } = usePreferences();
  const { data: looks = [], isLoading } = useLooks(false);
  const [selectedLookIdx, setSelectedLookIdx] = useState(0);
  const [activeProductId, setActiveProductId] = useState<number | null>(null);

  if (isLoading || looks.length === 0) return null;

  const currentLook = looks[selectedLookIdx] ?? looks[0];
  const products = currentLook.products ?? [];

  return (
    <section
      id="looks"
      aria-label="Shop the Look"
      className="w-full bg-bg pt-20 text-ink md:pt-28"
    >
      <SectionHeader
        eyebrow="Curated Looks"
        title="Shop the Look."
        subtitle="Hover or select any numbered pin to inspect the individual pieces styled in each look."
        className="pb-10 md:pb-12"
        action={
          looks.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              {looks.map((look, idx) => (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => {
                    setSelectedLookIdx(idx);
                    setActiveProductId(null);
                  }}
                  className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                    idx === selectedLookIdx
                      ? "border-ink bg-ink text-white"
                      : "border-border bg-nav text-ink hover:border-ink/40"
                  }`}
                >
                  {localize(look.name)}
                </button>
              ))}
            </div>
          ) : undefined
        }
      />

      <div className="container-vestra">
        <div className="grid items-start gap-8 rounded-[16px] border border-border bg-nav p-5 shadow-xs sm:p-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Full Look Image with Numbered Interactive Pins (Image 1 Layout) */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[520px] overflow-hidden rounded-[12px] bg-[#DCE3E8]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentLook.image_url}
                alt={localize(currentLook.name)}
                className="h-full w-full object-cover"
              />

              {products.map((prod, idx) => {
                const isActive =
                  activeProductId === prod.id || (activeProductId === null && idx === 0);
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onMouseEnter={() => setActiveProductId(prod.id)}
                    onClick={() => setActiveProductId(prod.id)}
                    style={{ left: `${prod.pin_left}%`, top: `${prod.pin_top}%` }}
                    aria-label={`${idx + 1}: ${localize(prod.name)}`}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer"
                  >
                    <span className="relative flex items-center">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold shadow-md ring-6 transition-all duration-300 ${
                          isActive
                            ? "scale-105 bg-ink text-white ring-white/50"
                            : "bg-white text-ink ring-white/35 hover:scale-105"
                        }`}
                      >
                        {idx + 1}
                      </span>

                      {isActive && (
                        <span className="ml-2.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-medium whitespace-nowrap text-ink shadow-lg backdrop-blur-xs">
                          {localize(prod.name)}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Associated Populated Products */}
          <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
                <Sparkles className="h-3 w-3 text-ink" />
                {localize(currentLook.title) || "Featured Look"}
              </div>
              <h3 className="mt-3 text-2xl font-medium tracking-tight text-ink sm:text-3xl">
                {localize(currentLook.name)}
              </h3>
              <p className="mt-1 text-sm text-muted">
                {products.length} {products.length === 1 ? "piece" : "pieces"} featured in this
                look
              </p>
            </div>

            <div className="space-y-3">
              {products.map((prod, idx) => {
                const isActive =
                  activeProductId === prod.id || (activeProductId === null && idx === 0);
                return (
                  <Link
                    key={prod.id}
                    href={`/product/${prod.slug}`}
                    onMouseEnter={() => setActiveProductId(prod.id)}
                    className={`group flex items-center justify-between gap-4 rounded-xl border p-3.5 transition-all duration-300 ${
                      isActive
                        ? "border-ink bg-white shadow-sm"
                        : "border-border bg-white/70 hover:border-ink/40 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition ${
                          isActive ? "bg-ink text-white" : "bg-[#E6ECF0] text-ink"
                        }`}
                      >
                        {idx + 1}
                      </span>

                      <div className="h-16 w-13 shrink-0 overflow-hidden rounded-lg bg-[#E9EEF2]">
                        {prod.thumbnail_url && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prod.thumbnail_url}
                            alt={localize(prod.name)}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {localize(prod.name)}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {localize(prod.title) || `${prod.product_type}${prod.subcategory ? ` · ${prod.subcategory}` : ""}`}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-xs">
                          {prod.discount_price != null ? (
                            <>
                              <span className="font-semibold text-ink">
                                {formatPrice(prod.discount_price, "USD")}
                              </span>
                              <span className="text-muted line-through">
                                {formatPrice(prod.price, "USD")}
                              </span>
                            </>
                          ) : (
                            <span className="font-semibold text-ink">
                              {formatPrice(prod.price, "USD")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-nav text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-white">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
