"use client";

/* eslint-disable @next/next/no-img-element -- existing remote Hero studio cut-outs */

import Link from "next/link";
import { useState, type MouseEvent } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import SectionHeader from "@/components/ui/SectionHeader";
import { easeVestra } from "@/lib/motion";
import { useCategories } from "@/hooks/api/use-catalog";
import { usePreferences } from "@/components/providers/PreferencesProvider";

interface CategoryCardData {
  key: string;
  num: string;
  name: string;
  title?: string;
  count: string;
  tagline: string;
  image: string;
  alt: string;
  href: string;
}

function Category3DCard({
  category,
  featured,
  index,
  reduced,
}: {
  category: CategoryCardData;
  featured: boolean;
  index: number;
  reduced: boolean;
}) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);

  const smoothX = useSpring(mx, { stiffness: 160, damping: 22, mass: 0.6 });
  const smoothY = useSpring(my, { stiffness: 160, damping: 22, mass: 0.6 });

  // 3D card tilt
  const rotateX = useTransform(smoothY, [0, 1], [8, -8]);
  const rotateY = useTransform(smoothX, [0, 1], [-9, 9]);

  // Subtle counter-parallax on the floating model cut-out
  const modelX = useTransform(smoothX, [0, 1], [-10, 10]);
  const modelY = useTransform(smoothY, [0, 1], [-6, 6]);

  // Soft studio spotlight following cursor
  const spotX = useTransform(smoothX, (v) => `${(v * 100).toFixed(1)}%`);
  const spotY = useTransform(smoothY, (v) => `${(v * 100).toFixed(1)}%`);
  const spotlight = useMotionTemplate`radial-gradient(380px circle at ${spotX} ${spotY}, ${
    featured ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.75)"
  }, transparent 72%)`;

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width);
    my.set((e.clientY - rect.top) / rect.height);
  };

  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
  };

  return (
    <motion.div
      layout
      initial={reduced ? false : { opacity: 0, y: 26, rotateX: 6 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.65, delay: index * 0.08, ease: easeVestra }}
      style={{ perspective: 1100 }}
      className="h-full"
    >
      <motion.div
        onMouseMove={onMove}
        onMouseLeave={onLeave}
        style={
          reduced
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        className={`group relative flex min-h-[470px] flex-col justify-between overflow-hidden rounded-[12px] border p-7 transition-shadow duration-500 ease-vestra sm:min-h-[540px] sm:p-8 ${
          featured
            ? "border-ink bg-ink text-white shadow-[0_28px_60px_-28px_rgba(24,34,45,0.5)]"
            : "border-border bg-nav text-ink shadow-[0_20px_44px_-28px_rgba(24,34,45,0.22)] hover:border-ink/25 hover:shadow-[0_28px_56px_-26px_rgba(24,34,45,0.28)]"
        }`}
      >
        {/* Dynamic studio light sheen */}
        <motion.div
          aria-hidden="true"
          style={{ background: spotlight }}
          className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        />

        {/* Subtle architectural depth ring behind the model */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-transform duration-700 ease-vestra group-hover:scale-110 ${
            featured ? "border-white/10" : "border-ink/[0.07]"
          }`}
        />

        {/* Top row: index number + piece count (floating at Z=24px) */}
        <div
          style={reduced ? undefined : { transform: "translateZ(24px)" }}
          className="relative z-20 flex items-center justify-between gap-4"
        >
          <span
            className={`text-[11px] font-medium tracking-[0.18em] tabular-nums ${
              featured ? "text-bg/65" : "text-muted"
            }`}
          >
            {category.num}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-[10px] font-medium tracking-[0.14em] uppercase ${
              featured
                ? "border-white/15 bg-white/10 text-white/90"
                : "border-border bg-white/80 text-muted"
            }`}
          >
            {category.count}
          </span>
        </div>

        {/* Vertical category watermark along left edge (Z=18px) */}
        <h3
          style={{
            writingMode: "vertical-lr",
            transform: reduced ? undefined : "translateZ(18px)",
          }}
          className={`pointer-events-none absolute top-16 left-5 z-10 m-0 rotate-180 text-5xl font-medium tracking-[-0.03em] transition-transform duration-500 ease-vestra group-hover:-translate-y-2 sm:text-6xl ${
            featured ? "text-white/16" : "text-ink/[0.11]"
          }`}
        >
          {category.name}
        </h3>

        {/* Floating 3D studio model cut-out (Z=56px with parallax) */}
        <motion.div
          style={
            reduced
              ? undefined
              : {
                  x: modelX,
                  y: modelY,
                  transform: "translateZ(56px)",
                }
          }
          className="pointer-events-none relative z-20 mx-auto my-2 flex h-[300px] w-full items-end justify-center sm:h-[340px]"
        >
          <img
            src={category.image}
            alt={category.alt}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-full w-full object-contain object-bottom drop-shadow-[0_22px_26px_rgba(24,34,45,0.22)] transition-transform duration-700 ease-vestra group-hover:scale-105"
          />
        </motion.div>

        {/* Bottom glass/ink info + CTA bar (Z=40px) */}
        <div
          style={reduced ? undefined : { transform: "translateZ(40px)" }}
          className={`relative z-30 flex items-end justify-between gap-4 border-t pt-4 ${
            featured ? "border-white/12" : "border-border"
          }`}
        >
          <div className="min-w-0">
            <p
              className={`m-0 text-lg font-medium tracking-[-0.02em] capitalize ${
                featured ? "text-white" : "text-ink"
              }`}
            >
              {category.name}
            </p>
            {category.title && (
              <p
                className={`mt-0.5 mb-0 truncate text-[12px] font-medium ${
                  featured ? "text-white/85" : "text-ink/80"
                }`}
              >
                {category.title}
              </p>
            )}
            <p
              className={`mt-0.5 mb-0 truncate text-[12px] ${
                featured ? "text-bg/70" : "text-muted"
              }`}
            >
              {category.tagline}
            </p>
          </div>

          <Link
            href={category.href}
            aria-label={`Shop ${category.name}`}
            className={`btn-primary inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-5 text-[11px] font-medium tracking-[0.08em] uppercase transition-colors duration-300 ease-vestra ${
              featured
                ? "bg-white text-ink"
                : "bg-ink text-white"
            }`}
          >
            Shop
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Categories() {
  const reduced = !!useReducedMotion();
  const { localize } = usePreferences();
  const { data: dbCategories = [], isLoading } = useCategories(false);
  const [offset, setOffset] = useState(0);

  const items: CategoryCardData[] = dbCategories.map((cat, idx) => {
    const localizedName = localize(cat.name) || cat.slug;
    const localizedTitle = localize(cat.title);
    const localizedDesc = localize(cat.description);
    const count = cat.product_count ?? 0;
    return {
      key: `cat-${cat.id}`,
      num: String(idx + 1).padStart(2, "0"),
      name: localizedName,
      title: localizedTitle || undefined,
      count: `${count} ${count === 1 ? "Product" : "Products"}`,
      tagline: localizedDesc || localizedTitle || "Explore curated pieces in this category",
      image: cat.image_url,
      alt: `${localizedName} category`,
      href: `/product?category=${encodeURIComponent(cat.slug)}`,
    };
  });

  const visibleCount = Math.min(3, items.length);
  const prev = () => items.length > 0 && setOffset((o) => (o - 1 + items.length) % items.length);
  const next = () => items.length > 0 && setOffset((o) => (o + 1) % items.length);

  const visible = Array.from({ length: visibleCount }, (_, slot) => items[(offset + slot) % items.length]);

  if (!isLoading && items.length === 0) return null;

  return (
    <section
      id="categories"
      aria-label="Categories"
      className="flex w-full flex-col justify-center bg-bg pt-20 text-ink md:pt-28"
    >
      <SectionHeader
        eyebrow="Collections"
        title="Shop by Category."
        subtitle="Hover to tilt in 3D or cycle through our core menswear categories."
        className="pb-12 md:pb-14"
        action={
          <div className="flex items-center gap-2.5" role="group" aria-label="Browse categories">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous categories"
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-ink/20 bg-nav text-ink transition-colors duration-300 ease-vestra hover:border-ink hover:bg-ink hover:text-white"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next categories"
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-ink/20 bg-nav text-ink transition-colors duration-300 ease-vestra hover:border-ink hover:bg-ink hover:text-white"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        }
      />

      {/* 3D Interactive Category Cards inside container (1 mobile, 2 tablet 768px, 3 desktop 1024px+) */}
      <div className="container-vestra">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((category, index) => (
              <div
                key={category.key}
                className={
                  index === 2 ? "hidden lg:block" : index === 1 ? "hidden md:block" : "block"
                }
              >
                <Category3DCard
                  category={category}
                  featured={visible.length >= 2 && index === 1}
                  index={index}
                  reduced={reduced}
                />
              </div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
