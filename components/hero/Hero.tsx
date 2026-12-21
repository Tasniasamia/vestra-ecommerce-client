"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useLooks } from "@/hooks/api/use-catalog";
import RunwayStage from "./RunwayStage";
import RunwayControls from "./RunwayControls";
import LookLightbox from "./LookLightbox";
import ProductRail, { type RevealRequest } from "./ProductRail";
import { RunwayEngine } from "./engine";
import { MSG_CHOOSE, MSG_ERROR, MSG_SOLDOUT, SECTION_ID, SPEED_MS, type Look } from "./data";
import "./runway.css";

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<RunwayEngine | null>(null);

  const reduced = !!useReducedMotion();
  const isPhone = useMediaQuery("(max-width: 749px)");
  const { localize } = usePreferences();
  const { data: dbLooks = [], isLoading: looksLoading } = useLooks(false);

  const looks: Look[] = useMemo(() => {
    return dbLooks.map((l) => ({
      key: `look-${l.id}`,
      name: localize(l.name) || `Look ${l.id}`,
      description: localize(l.title) || "",
      src640: l.image_url,
      src1080: l.image_url,
      pieces: (l.products ?? []).map((p) => ({
        product: {
          id: p.slug,
          dbId: p.id,
          name: localize(p.name) || p.slug,
          vendor: "VESTRA",
          type: p.subcategory || p.product_type || "Collection",
          price: p.discount_price ?? p.price,
          legend: p.product_type === "Shoes" ? "Shoe size" : "Size",
          image: p.thumbnail_url,
          h400: 520,
          h160: 208,
          url: `/product/${p.slug}`,
          variants: (p.variants?.length
            ? p.variants
            : [{ id: "m", size: "M", stock: 10, available: true }]
          ).map((v, vIdx) => ({
            id: p.id * 100 + vIdx,
            a: v.available,
            o: [v.size] as [string],
            variantId: v.id,
            ...(v.color ? { color: v.color } : {}),
          })),
        },
        left: p.pin_left ?? 50,
        top: p.pin_top ?? 50,
      })),
    }));
  }, [dbLooks, localize]);

  const looksSignature = useMemo(() => looks.map((l) => l.key).join("|"), [looks]);

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
  const [cycle, setCycle] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const [hot, setHot] = useState<number | null>(null);
  const [reveal, setReveal] = useState<RevealRequest | null>(null);
  const [live, setLive] = useState("");

  const playing = userPlaying ?? !reduced;
  const engaged = useRef(false);
  const panelHover = useRef(false);
  const zoomRef = useRef<number | null>(null);

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  /* Engine ---------------------------------------------------------- */
  useEffect(() => {
    const sticky = stickyRef.current;
    const stage = stageRef.current;
    if (!sticky || !stage || looks.length === 0) return;
    const engine = new RunwayEngine({
      root: sticky,
      stage,
      bodies: Array.from(sticky.querySelectorAll<HTMLElement>("[data-rw-model]")),
      heroes: Array.from(sticky.querySelectorAll<HTMLElement>("[data-rw-hero]")),
      looks: looks.length,
      probes: looks.map((l) => l.src640),
      reduced,
      onIndex: (i, silent) => {
        setIndex(i);
        if (silent) return;
        setZoom(null);
        setHot(null);
        setLive(`Look ${i + 1}: ${looks[i]?.name ?? ""}`);
        setCycle((c) => c + 1);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [reduced, looksSignature, looks]);

  /* Intro reveal ---------------------------------------------------- */
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (reduced) {
      const id = requestAnimationFrame(() => setRevealed(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        requestAnimationFrame(() => requestAnimationFrame(() => setRevealed(true)));
      },
      { threshold: 0, rootMargin: "0px 0px -22% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, looksSignature]);

  /* Autoplay -------------------------------------------------------- */
  useEffect(() => {
    if (!playing || looks.length === 0) return;
    const t = window.setTimeout(() => {
      const e = engineRef.current;
      const free =
        e && e.visible && !e.dragging && !document.hidden && !panelHover.current && zoomRef.current === null && !engaged.current;
      if (free) e.next();
      else setCycle((c) => c + 1);
    }, SPEED_MS);
    return () => window.clearTimeout(t);
  }, [playing, index, cycle, looks.length]);

  /* Actions --------------------------------------------------------- */
  const engage = useCallback(() => {
    engaged.current = true;
    setUserPlaying(false);
  }, []);

  const togglePlay = () => {
    if (!playing) engaged.current = false;
    setUserPlaying(!playing);
    setCycle((c) => c + 1);
  };

  const onHoverChange = useCallback((h: boolean) => {
    panelHover.current = h;
    if (!h) setCycle((c) => c + 1);
  }, []);

  const openZoom = () => {
    engage();
    setHot(null);
    setZoom(index);
  };

  const onBody = (a: number) => {
    const e = engineRef.current;
    if (e && !e.bringForward(a)) openZoom();
  };

  const onPin = (n: number) => {
    engage();
    setHot(n);
    setReveal({ n, id: Date.now() });
  };

  const getFrom = useCallback(
    (look: number) =>
      sectionRef.current?.querySelector<HTMLElement>(`[data-rw-hero][data-index="${look}"] .rw__figure`) ?? null,
    [],
  );
  const getFoot = useCallback((look: number) => engineRef.current?.feet[look] ?? 0, []);

  if (looksLoading || looks.length === 0) {
    return (
      <section className="flex min-h-[82vh] w-full items-center justify-center bg-bg pt-20 text-ink">
        <div className="container-vestra text-center">
          <h1 className="text-4xl font-normal tracking-tight text-ink sm:text-5xl">Try the Look.</h1>
          <p className="mt-3 text-sm text-muted">
            {looksLoading ? "Loading curated looks..." : "No active looks published yet."}
          </p>
        </div>
      </section>
    );
  }

  const safeIndex = Math.min(index, looks.length - 1);
  const className = [
    "rw rw-tokens rw--add-icon rw--popup rw--list has-dividers has-border rw--js",
    revealed && "is-revealed",
    playing && "is-playing",
    zoom !== null && "rw--zoom",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section
      ref={sectionRef}
      id={SECTION_ID}
      className={className}
      data-feel="balanced"
      data-blur="true"
      data-style="ring"
      data-mstyle="classic"
      data-fit="true"
      data-height-mode="original"
      data-mheight-mode="custom"
      data-mheight-vh="109"
      data-autoplay="true"
      data-speed={SPEED_MS}
      data-after-add="stay"
      data-msg-choose={MSG_CHOOSE}
      data-msg-error={MSG_ERROR}
      data-msg-soldout={MSG_SOLDOUT}
      style={{ "--rw-progress": ((safeIndex + 1) / looks.length).toFixed(3) } as CSSProperties}
      onKeyDown={(e) => {
        if (e.key === "Escape" && zoom !== null) setZoom(null);
      }}
    >
      <div ref={stickyRef} className="rw__sticky">
        <div className="rw__grid">
          <div className="rw__left">
            <div className="rw__head">
              <div className="rw__intro">
                <h1 className="rw__title">Try the Look.</h1>
                <p className="rw__sub">
                  {looks.length} {looks.length === 1 ? "look" : "looks"}, styled head to toe. Tap a pin to see the piece.
                </p>
              </div>
              <span className="rw__sr" aria-live="polite" aria-atomic="true" data-rw-live="">
                {live}
              </span>
            </div>

            <RunwayStage
              looks={looks}
              stageRef={stageRef}
              rootRef={stickyRef}
              index={safeIndex}
              reduced={reduced}
              onBody={onBody}
              onZoom={openZoom}
            />

            <RunwayControls
              looks={looks}
              index={safeIndex}
              playing={playing}
              cycle={cycle}
              onPrev={() => engineRef.current?.prev()}
              onNext={() => engineRef.current?.next()}
              onTick={(i) => engineRef.current?.go(i)}
              onToggle={togglePlay}
            />

            <LookLightbox
              looks={looks}
              look={zoom}
              getFrom={getFrom}
              getFoot={getFoot}
              hot={hot}
              reduced={reduced}
              onPin={onPin}
              onClose={() => setZoom(null)}
              onReturnFocus={() => stageRef.current?.focus({ preventScroll: true })}
            />
          </div>

          <ProductRail
            looks={looks}
            index={safeIndex}
            isPhone={isPhone}
            reduced={reduced}
            hot={hot}
            setHot={setHot}
            reveal={reveal}
            onEngage={engage}
            onHoverChange={onHoverChange}
          />
        </div>
      </div>
    </section>
  );
}
