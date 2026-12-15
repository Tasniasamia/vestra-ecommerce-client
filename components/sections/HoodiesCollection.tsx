"use client";

/* eslint-disable @next/next/no-img-element -- studio model try-on plates & Cloudinary hoodie thumbnails */

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import SectionHeader from "@/components/ui/SectionHeader";
import { useLooks, useProducts } from "@/hooks/api/use-catalog";
import { useBag } from "@/lib/bag";
import { easeVestra } from "@/lib/motion";

const CF = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/";
const higgs = (file: string, width: number) =>
  `https://images.higgs.ai/?default=1&output=webp&url=${encodeURIComponent(CF + file)}&w=${width}&q=85`;

const BASE_FILE = "hf_20261115_071307_1d0f42d5-b05f-4e21-bf76-f52fb4b12bb5.png";
const WEAR_PLATES: Record<string, string> = {
  "alpine-puffer": "hf_20261115_071402_80cf9c12-dd74-45cf-a639-1f8580543ff3.png",
  "ridge-fleece": "hf_20261115_071402_63307d14-96fd-4b18-bae5-034018df0692.png",
  "drift-shell": "hf_20261115_071402_01ef6ea1-a2e6-4d0d-83ce-cbae31202ccc.png",
  "harbor-parka": "hf_20261115_071400_47a4d43c-8f7c-4f0a-b860-1dc753202b92.png",
};

interface HoodieStudioItem {
  id: string;
  title: string;
  price: number;
  pillName: string;
  subLabel: string;
  badge: string;
  thumbnailUrl: string;
  productImageUrl: string;
  wearFile: string | null;
  lookImageUrl: string | null;
  productSlug: string;
  variantId: number;
}

const mod = (v: number, n: number) => ((v % n) + n) % n;

interface StageMetrics {
  vw: number;
  vh: number;
  isCompact: boolean;
  isNarrowPhone: boolean;
  hideRightRail: boolean;
  ps: number;
  ox: number;
  oy: number;
  railCardW: number;
  railCardH: number;
  slot0Left: number;
  slot1Left: number;
  railCy: number;
}

/*
 * FIX 1 — Side rail: FIXED SQUARE size.
 * Before: railCardH = W * 1.12 / 1.15 (tall rectangle) and the <img> filled
 * whatever box it got, so a hoodie photo with more white padding looked
 * smaller than the next one. Now width === height always (square), both
 * slots share the exact same value, and the image sits inside with the
 * same padding on every card — so slot 0 and slot 1 look identical in size.
 * Desktop cap: 188px, narrow phone cap: 132px (still square, just smaller).
 */
function measureStage(vw: number, vh: number): StageMetrics {
  const isCompact = vw < 1024;
  const isNarrowPhone = vw < 560;
  const hideRightRail = vw <= 430;

  if (isCompact) {
    const stageTop = isNarrowPhone ? 162 : 172;
    const stageHeight = Math.max(260, vh - stageTop - 84);
    const ps = Math.min(
      stageHeight / 1040,
      (vw * (hideRightRail ? 0.68 : isNarrowPhone ? 0.56 : 0.44)) / 600,
    );
    const modelCenterX = vw * 0.5;
    const ox = modelCenterX - 1012 * ps;
    const oy = stageTop - 100 * ps;

    const rightStart = modelCenterX + 275 * ps + (isNarrowPhone ? 8 : 20);
    const availRight = Math.max(90, vw - rightStart - 16);
    const railCardW = isNarrowPhone ? Math.min(availRight, 132) : Math.min((availRight - 16) / 1.85, 156);
    const railCardH = railCardW; // <-- square: height locked to width
    const slot0Left = rightStart;
    const slot1Left = slot0Left + railCardW + 16;

    return {
      vw,
      vh,
      isCompact,
      isNarrowPhone,
      hideRightRail,
      ps,
      ox,
      oy,
      railCardW,
      railCardH,
      slot0Left,
      slot1Left,
      railCy: stageTop + stageHeight * 0.48,
    };
  }

  const ps = Math.min((vh * 0.96) / 1040, (vw * 0.35) / 600);
  const modelCenterX = vw * 0.49;
  const ox = modelCenterX - 1012 * ps;
  const oy = vh * 0.54 - 575 * ps;

  const rightStart = modelCenterX + 250 * ps + 20;
  const availRight = Math.max(200, vw - rightStart - 36);
  const railCardW = Math.min((availRight - 20) / 2, 188);
  const railCardH = railCardW; // <-- square: height locked to width
  const slot0Left = rightStart;
  const slot1Left = slot0Left + railCardW + 20;

  return {
    vw,
    vh,
    isCompact,
    isNarrowPhone,
    hideRightRail,
    ps,
    ox,
    oy,
    railCardW,
    railCardH,
    slot0Left,
    slot1Left,
    railCy: vh * 0.47,
  };
}

export default function HoodiesCollection() {
  const bag = useBag();
  const { formatPrice, localize } = usePreferences();
  const { data: hoodiesData, isLoading } = useProducts({ type: "Hoodie", limit: 12 }, false);
  const { data: looks = [] } = useLooks(false);
  const reduced = !!useReducedMotion();

  const items: HoodieStudioItem[] = useMemo(() => {
    const dbHoodies = hoodiesData?.products ?? [];
    return dbHoodies.map((p) => {
      const name = localize(p.name) || p.slug;
      const matchingLook = looks.find((l) => l.products.some((lp) => lp.id === p.id));
      const sourceUrl = (p as { source_image_url?: string }).source_image_url || "";
      const galleryUrls = (p.images ?? [])
        .map((img) => img.url)
        .filter((url): url is string => Boolean(url) && url !== p.thumbnail_url && url !== sourceUrl);
      const productImageUrl = sourceUrl || galleryUrls[0] || p.thumbnail_url || "";
      const extraGallery = galleryUrls[0] || null;
      return {
        id: String(p.id),
        title: name,
        price: p.discount_price ?? p.price,
        pillName: localize(p.title) || name,
        subLabel: p.subcategory || p.product_type || "Hoodie",
        badge: p.detailed_info?.badge || "NEW SEASON",
        thumbnailUrl: p.thumbnail_url || productImageUrl,
        productImageUrl,
        wearFile: WEAR_PLATES[p.slug] ?? null,
        lookImageUrl: matchingLook?.image_url || extraGallery || null,
        productSlug: p.slug,
        variantId: p.id * 100,
      };
    });
  }, [hoodiesData, looks, localize]);

  const N = items.length;
  const [active, setActive] = useState(0);
  // FIX 2 — slide direction: +1 = next (comes from right), -1 = prev (from left)
  const [direction, setDirection] = useState(1);
  const [prevActive, setPrevActive] = useState<number | null>(null);
  const [flyingIdx, setFlyingIdx] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [metrics, setMetrics] = useState<StageMetrics>(() => measureStage(1440, 620));

  const stageRef = useRef<HTMLDivElement>(null);
  const slot0Ref = useRef<HTMLButtonElement>(null);
  const slot1Ref = useRef<HTMLButtonElement>(null);

  const activeRef = useRef(0);
  const metricsRef = useRef(metrics);
  const swappingRef = useRef(false);
  const pausedRef = useRef(false);
  const userHoldUntilRef = useRef(0);
  const dragRef = useRef<{ x: number; y: number } | null>(null);

  const safeActive = N > 0 ? mod(active, N) : 0;

  useEffect(() => {
    activeRef.current = safeActive;
  }, [safeActive]);

  useEffect(() => {
    metricsRef.current = metrics;
  }, [metrics]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const sync = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setMetrics(measureStage(r.width, r.height));
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [N]);

  const launchFlyer = useCallback(
    (targetIdx: number, fromSlot: 0 | 1) => {
      if (reduced || !items[targetIdx]) return;
      const stage = stageRef.current;
      const m = metricsRef.current;
      if (!stage || m.hideRightRail) return;

      const item = items[targetIdx];
      if (!item.thumbnailUrl) return;

      const sr = stage.getBoundingClientRect();
      const slotEl = fromSlot === 1 ? slot1Ref.current : slot0Ref.current;
      const startLeft = slotEl ? slotEl.getBoundingClientRect().left - sr.left : m.slot0Left;
      const startTop = slotEl ? slotEl.getBoundingClientRect().top - sr.top : m.railCy - m.railCardH / 2;

      // Square flyer end-size to match the square rail card it flies from
      const endW = 580 * m.ps;
      const endH = 580 * m.ps;
      const endLeft = m.ox + 1012 * m.ps - endW / 2;
      const endTop = m.oy + 710 * m.ps - endH / 2;

      const flyer = document.createElement("img");
      flyer.src = item.productImageUrl || item.thumbnailUrl;
      flyer.alt = "";
      flyer.style.position = "absolute";
      flyer.style.left = `${startLeft}px`;
      flyer.style.top = `${startTop}px`;
      flyer.style.width = `${m.railCardW}px`;
      flyer.style.height = `${m.railCardH}px`;
      flyer.style.objectFit = "contain";
      flyer.style.mixBlendMode = "multiply";
      flyer.style.pointerEvents = "none";
      flyer.style.zIndex = "30";
      stage.appendChild(flyer);

      const dx = endLeft - startLeft;
      const dy = endTop - startTop;
      const sx = endW / Math.max(1, m.railCardW);
      const sy = endH / Math.max(1, m.railCardH);

      const anim = flyer.animate(
        [
          { transform: "translate3d(0,0,0) scale(1,1)", opacity: 1 },
          { transform: `translate3d(${dx}px,${dy}px,0) scale(${sx},${sy})`, opacity: 0.92 },
        ],
        { duration: 480, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" },
      );

      anim.onfinish = () => {
        flyer.remove();
      };
    },
    [items, reduced],
  );

  const swapTo = useCallback(
    (targetIdx: number, isUser = false) => {
      if (N <= 1) return;
      const next = mod(targetIdx, N);
      const curr = activeRef.current;
      if (next === curr || swappingRef.current) return;

      if (isUser) userHoldUntilRef.current = Date.now() + 7000;
      swappingRef.current = true;

      // FIX 2 — direction (handles wrap-around: last -> first is still "next")
      let dir = next > curr ? 1 : -1;
      if (Math.abs(next - curr) > N / 2) dir = -dir;
      setDirection(dir);

      setPrevActive(curr);

      const s0 = mod(curr + 1, N);
      const s1 = mod(curr + 2, N);
      if (next === s0 || next === s1) {
        setFlyingIdx(next);
        launchFlyer(next, next === s1 ? 1 : 0);
      }

      window.setTimeout(
        () => {
          setActive(next);
          setFlyingIdx(null);
          swappingRef.current = false;
        },
        reduced ? 0 : 420,
      );
    },
    [N, launchFlyer, reduced],
  );

  const step = useCallback(
    (delta: number, isUser = false) => {
      swapTo(activeRef.current + delta, isUser);
    },
    [swapTo],
  );

  useEffect(() => {
    if (reduced || N <= 1) return;
    const id = window.setInterval(() => {
      if (!pausedRef.current && !document.hidden && Date.now() > userHoldUntilRef.current) {
        step(1, false);
      }
    }, 5200);
    return () => window.clearInterval(id);
  }, [reduced, N, step]);

  // FIX 2 — center slide variants. Entering image starts offset in the
  // travel direction and glides to 0; exiting one glides the opposite way.
  // Values are in the 2048px plate space (scaled down by `ps` on screen).
  const centerVariants = {
    enter: (d: number) => ({ x: d >= 0 ? 220 : -220, opacity: 0, scale: 0.985 }),
    center: { x: 0, opacity: 1, scale: 1 },
    exit: (d: number) => ({ x: d >= 0 ? -160 : 160, opacity: 0, scale: 0.985 }),
  };

  if (isLoading || N === 0) return null;

  const plateWidth = metrics.isCompact ? 1280 : 2048;
  const current = items[safeActive];
  const slot0Idx = mod(safeActive + 1, N);
  const slot1Idx = mod(safeActive + 2, N);
  const slot0 = N > 1 ? items[slot0Idx] : null;
  const slot1 = N > 2 ? items[slot1Idx] : null;

  const handleAdd = async () => {
    if (adding) return;
    setAdding(true);
    try {
      await bag.add([{ id: current.variantId, quantity: 1 }]);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    } catch {
      /* handled by bag context */
    } finally {
      setAdding(false);
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("button, a")) return;
    pausedRef.current = true;
    dragRef.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pausedRef.current = false;
    const start = dragRef.current;
    dragRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      step(dx < 0 ? 1 : -1, true);
    }
  };

  return (
    <section
      id="hoodies"
      aria-label="Hoodies & Outerwear Collection — Virtual Try-On"
      className="w-full bg-bg pt-20 text-ink md:pt-28"
    >
      <SectionHeader
        eyebrow="Hoodies Collection"
        title="Hoodies & Outerwear."
        subtitle="Click any silhouette on the rail or drag across the studio to try it on — engineered for cold-weather stillness."
        className="pb-10 md:pb-12"
      />

      <div
        ref={stageRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Hoodies collection virtual try-on — use arrow keys or drag to switch garments"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => {
          pausedRef.current = false;
          dragRef.current = null;
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1, true);
          if (e.key === "ArrowLeft") step(-1, true);
        }}
        className="relative h-[600px] w-full overflow-hidden bg-bg select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:h-[640px] lg:h-[640px]"
      >
        {/* PLATES LAYER */}
        <div
          aria-hidden="true"
          style={{
            width: "2048px",
            height: "1360px",
            position: "absolute",
            left: `${metrics.ox.toFixed(1)}px`,
            top: `${metrics.oy.toFixed(1)}px`,
            transform: `scale(${metrics.ps.toFixed(5)})`,
            transformOrigin: "top left",
            pointerEvents: "none",
            WebkitMaskImage:
              "radial-gradient(ellipse 48% 54% at 50% 52%, #000 62%, transparent 100%)",
            maskImage:
              "radial-gradient(ellipse 48% 54% at 50% 52%, #000 62%, transparent 100%)",
          }}
        >
          <img
            src={higgs(BASE_FILE, plateWidth)}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
            style={{ opacity: current.wearFile ? 1 : 0 }}
          />

          {/* Pre-rendered wear plates — FIX 2: slide + fade instead of fade only.
              scale(1.03) hides the edge gap while it slides in. */}
          {items.map((item, idx) =>
            item.wearFile ? (
              <img
                key={item.id}
                src={higgs(item.wearFile, plateWidth)}
                alt=""
                draggable={false}
                style={{
                  opacity: idx === safeActive ? 1 : 0,
                  transform:
                    idx === safeActive
                      ? "translateX(0px) scale(1.03)"
                      : `translateX(${direction * 70}px) scale(1.03)`,
                  transition: reduced
                    ? "none"
                    : "opacity 550ms cubic-bezier(0.22, 1, 0.36, 1), transform 550ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="absolute inset-0 h-full w-full object-cover will-change-transform"
              />
            ) : null,
          )}

          {/* Dynamic hoodie without pre-rendered wear plate.
              FIX 2: mode="wait" REMOVED (it caused the sudden pop — old image
              faded out first, then the new one appeared from scale 0.97).
              Now mode="sync" + custom direction: new image slides in from
              the right (next) / left (prev) WHILE the old one slides out
              the opposite side, with a soft fade. No gap, no pop. */}
          <AnimatePresence initial={false} custom={direction}>
            {!current.wearFile && current.thumbnailUrl && (
              <motion.img
                key={`tryon-${current.id}`}
                src={current.thumbnailUrl}
                alt={current.title}
                draggable={false}
                custom={direction}
                variants={centerVariants}
                initial={reduced ? false : "enter"}
                animate="center"
                exit={reduced ? { opacity: 0 } : "exit"}
                transition={{ duration: 0.55, ease: easeVestra }}
                style={{
                  position: "absolute",
                  left: "420px",
                  top: "180px",
                  width: "1180px",
                  height: "1100px",
                  objectFit: "contain",
                  objectPosition: "center top",
                }}
                className="will-change-transform"
              />
            )}
          </AnimatePresence>
        </div>

        {/* LEFT EDITORIAL COPY */}
        <div className="pointer-events-none absolute inset-0 z-10 flex items-start pt-4 lg:items-center lg:pt-0">
          <div className="container-vestra">
            {/* Wider box + no whitespace-nowrap so long titles wrap instead of clipping */}
            <div className="pointer-events-auto flex max-w-[320px] flex-col items-start lg:max-w-[380px]">
              <span className="mb-2 text-[10px] font-medium tracking-[0.22em] text-muted uppercase">
                {current.badge}
              </span>

              <div className="relative overflow-hidden pb-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.h3
                    key={current.id}
                    initial={reduced ? false : { y: "105%" }}
                    animate={{ y: "0%" }}
                    exit={reduced ? { opacity: 0 } : { y: "-105%" }}
                    transition={{ duration: 0.45, ease: easeVestra }}
                    className="m-0 text-[28px] leading-[1.15] font-normal tracking-[-0.022em] text-ink sm:text-[36px] lg:text-[46px]"
                  >
                    {current.title}
                  </motion.h3>
                </AnimatePresence>
              </div>

              <div className="relative mt-1 overflow-hidden pb-0.5">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={`${current.id}-price`}
                    initial={reduced ? false : { y: "105%" }}
                    animate={{ y: "0%" }}
                    exit={reduced ? { opacity: 0 } : { y: "-105%" }}
                    transition={{ duration: 0.45, ease: easeVestra }}
                    className="m-0 text-[17px] leading-[1.2] font-normal tracking-[-0.01em] text-ink tabular-nums sm:text-[20px] lg:text-[22px]"
                  >
                    {formatPrice(current.price, "USD")}
                  </motion.p>
                </AnimatePresence>
              </div>

              <div
                className="mt-4 lg:mt-6"
                onMouseEnter={() => (pausedRef.current = true)}
                onMouseLeave={() => (pausedRef.current = false)}
              >
                <Link
                  href={`/product/${current.productSlug}`}
                  className="inline-flex h-[38px] items-center gap-2.5 border border-ink px-4 text-[13px] font-normal text-ink transition-colors duration-300 ease-vestra hover:bg-ink hover:text-white lg:h-[42px] lg:gap-3 lg:px-5 lg:text-[14px]"
                >
                  <span>Shop Now</span>
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M2 8h11M9 4l4 4-4 4" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PRODUCT RAIL — FIX 1: both cards fixed square, same size */}
        {!metrics.hideRightRail && (
          <div
            className="pointer-events-none absolute inset-0 z-10"
            onMouseEnter={() => (pausedRef.current = true)}
            onMouseLeave={() => (pausedRef.current = false)}
          >
            {slot0 && (
              <motion.button
                ref={slot0Ref}
                key={`s0-${slot0.id}`}
                type="button"
                initial={reduced ? false : { opacity: 0, x: 36 }}
                animate={{ opacity: flyingIdx === slot0Idx ? 0 : 1, x: 0 }}
                transition={{ duration: 0.35, ease: easeVestra }}
                onClick={() => swapTo(slot0Idx, true)}
                aria-label={`Try on ${slot0.title}`}
                style={{
                  position: "absolute",
                  left: `${metrics.slot0Left.toFixed(1)}px`,
                  top: `${(metrics.railCy - metrics.railCardH / 2).toFixed(1)}px`,
                  width: `${metrics.railCardW.toFixed(1)}px`,
                  height: `${metrics.railCardH.toFixed(1)}px`,
                }}
                className="pointer-events-auto flex aspect-square shrink-0 cursor-pointer items-center justify-center mix-blend-multiply"
              >
                {(slot0.productImageUrl || slot0.thumbnailUrl) && (
                  <img
                    src={slot0.productImageUrl || slot0.thumbnailUrl}
                    alt={slot0.title}
                    draggable={false}
                    className="h-full w-full object-contain p-3 transition-transform duration-500 ease-vestra hover:scale-105"
                  />
                )}
              </motion.button>
            )}

            {slot1 && !metrics.isNarrowPhone && (
              <motion.button
                ref={slot1Ref}
                key={`s1-${slot1.id}`}
                type="button"
                initial={reduced ? false : { opacity: 0, x: 36 }}
                animate={{ opacity: flyingIdx === slot1Idx ? 0 : 0.85, x: 0 }}
                transition={{ duration: 0.35, delay: 0.05, ease: easeVestra }}
                onClick={() => swapTo(slot1Idx, true)}
                aria-label={`Try on ${slot1.title}`}
                style={{
                  position: "absolute",
                  left: `${metrics.slot1Left.toFixed(1)}px`,
                  top: `${(metrics.railCy - metrics.railCardH / 2).toFixed(1)}px`,
                  width: `${metrics.railCardW.toFixed(1)}px`,
                  height: `${metrics.railCardH.toFixed(1)}px`,
                }}
                className="pointer-events-auto flex aspect-square shrink-0 cursor-pointer items-center justify-center mix-blend-multiply"
              >
                {(slot1.productImageUrl || slot1.thumbnailUrl) && (
                  <img
                    src={slot1.productImageUrl || slot1.thumbnailUrl}
                    alt={slot1.title}
                    draggable={false}
                    className="h-full w-full object-contain p-3 transition-transform duration-500 ease-vestra hover:scale-105"
                  />
                )}
              </motion.button>
            )}

            {/* Indicator bars below rail */}
            <div
              style={{
                position: "absolute",
                left: `${metrics.slot0Left.toFixed(1)}px`,
                top: `${(metrics.railCy + metrics.railCardH / 2 + 16).toFixed(1)}px`,
              }}
              className="pointer-events-auto flex items-center gap-1.5"
              role="tablist"
              aria-label="Choose hoodie"
            >
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeActive}
                  aria-label={`Try on ${item.title}`}
                  onClick={() => swapTo(idx, true)}
                  className={`h-[2px] cursor-pointer transition-all duration-300 ${
                    idx === safeActive ? "w-6 bg-ink" : "w-3 bg-ink/25 hover:bg-ink/50"
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* BOTTOM-CENTER FLOATING CART PILL */}
        <div
          className="pointer-events-none absolute right-0 bottom-6 left-0 z-20 flex justify-center px-4 sm:bottom-8"
          onMouseEnter={() => (pausedRef.current = true)}
          onMouseLeave={() => (pausedRef.current = false)}
        >
          <div className="pointer-events-auto flex w-full max-w-[460px] items-center rounded-[10px] border border-border bg-white/92 p-2 shadow-[0_18px_42px_-20px_rgba(24,34,45,0.28)] backdrop-blur-md">
            <div className="grid h-[42px] w-[42px] shrink-0 place-items-center overflow-hidden rounded-[6px] bg-bg">
              {current.thumbnailUrl && (
                <img
                  src={current.thumbnailUrl}
                  alt={current.title}
                  className="h-full w-full object-contain p-0.5"
                />
              )}
            </div>

            <div className="ml-2.5 min-w-0 flex-1 leading-[1.25] sm:ml-3.5">
              <p className="m-0 truncate text-[11px] font-medium tracking-[0.01em] text-ink uppercase sm:text-[13px]">
                {current.pillName}
              </p>
              <p className="mt-0.5 mb-0 truncate text-[10.5px] text-muted sm:text-[11.5px]">
                {current.subLabel}
              </p>
            </div>

            <span className="mr-2.5 text-[12px] font-normal text-ink tabular-nums sm:mr-5 sm:text-[14px]">
              {formatPrice(current.price, "USD")}
            </span>

            <button
              type="button"
              onClick={handleAdd}
              disabled={adding}
              className="btn-primary inline-flex h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[6px] bg-ink px-3 text-[12px] font-normal text-white disabled:opacity-60 sm:h-[40px] sm:gap-2 sm:px-3.5 sm:text-[14px]"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="hidden sm:block"
              >
                <path d="M3.5 5.5h9l-.7 8H4.2l-.7-8Z" />
                <path d="M6 7V4.6a2 2 0 0 1 4 0V7" />
              </svg>
              <span>{added ? "Added" : adding ? "Adding..." : "Add to cart"}</span>
            </button>
          </div>
        </div>

        {/* Bottom-right "Drag to explore →" */}
        {!metrics.isCompact && (
          <div className="pointer-events-none absolute right-10 bottom-14 z-10 flex items-center gap-3 text-[14px] text-ink">
            <span>Drag to explore</span>
            <svg
              width="15"
              height="15"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 8h11M9 4l4 4-4 4" />
            </svg>
          </div>
        )}
      </div>
    </section>
  );
}
