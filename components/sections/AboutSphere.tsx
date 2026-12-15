"use client";

/* eslint-disable @next/next/no-img-element -- existing remote Hero studio cut-outs */

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useReducedMotion } from "framer-motion";
import SectionHeader from "@/components/ui/SectionHeader";
import { LOOKS, PRODUCTS } from "@/components/hero/data";
import "./about-sphere.css";

interface ArchiveFrame {
  id: string;
  src: string;
  full: string;
  title: string;
  place: string;
  note: string;
  tall?: boolean;
  isLook?: boolean;
}

/** 21 studio archive frames built strictly from existing Hero looks & pieces. */
const FRAMES: ArchiveFrame[] = [
  {
    id: "v-01",
    src: LOOKS[0].src640,
    full: LOOKS[0].src1080,
    title: "The City Edit",
    place: "Milan · Pattern Studio 01",
    note: "Outerwear rarely begins with decoration. Most of the work happens earlier — balancing shoulder drop, seam tension, and how wool settles over wide denim.",
    isLook: true,
  },
  {
    id: "v-02",
    src: PRODUCTS[4].image,
    full: PRODUCTS[4].image,
    title: "Obsidian Heavyweight",
    place: "Porto · Loopback Mill",
    note: "Knitted at 460 gsm on slow vintage circular machines so the fabric holds an architectural line without synthetic stiffeners.",
  },
  {
    id: "v-03",
    src: LOOKS[1].src640,
    full: LOOKS[1].src1080,
    title: "Gallery Opening",
    place: "Copenhagen · North Light",
    note: "Relaxed monochrome proportions tested in natural overcast daylight — the only honest light for muted stone and chalk tones.",
    isLook: true,
  },
  {
    id: "v-04",
    src: PRODUCTS[0].image,
    full: PRODUCTS[0].image,
    title: "Ice-Stone Runner",
    place: "Marche · Footwear Lab",
    note: "Matte nubuck and open-cell technical mesh bonded over a dual-density sole. Built to carry wide trousers cleanly.",
  },
  {
    id: "v-05",
    src: LOOKS[2].src640,
    full: LOOKS[2].src1080,
    title: "Grounded Palette",
    place: "Como · Dye Archive",
    note: "Deep olive knitwear washed in soft alpine water to mute saturation until it sits quietly beside ice-grey stone.",
    isLook: true,
  },
  {
    id: "v-06",
    src: PRODUCTS[5].image,
    full: PRODUCTS[5].image,
    title: "Botanical Terry",
    place: "Biella · Yarn Library",
    note: "Double-lined hood construction engineered to frame the collar upright even after years of daily wear.",
  },
  {
    id: "v-07",
    src: LOOKS[3].src640,
    full: LOOKS[3].src1080,
    title: "Studio Day",
    place: "Antwerp · Fitting Room",
    note: "High-contrast black jersey paired with pale washed denim. Every proportion is checked in motion, never on a static mannequin.",
    isLook: true,
  },
  {
    id: "v-08",
    src: PRODUCTS[1].image,
    full: PRODUCTS[1].image,
    title: "280gsm Jersey",
    place: "Braga · Jersey House",
    note: "Long-staple combed cotton with a dry, cool handfeel and a double-stitched rib neckline that refuses to curl.",
  },
  {
    id: "v-09",
    src: LOOKS[4].src640,
    full: LOOKS[4].src1080,
    title: "Tailored Layers",
    place: "Zurich · Winter Test",
    note: "Burgundy knitwear layered over crisp white cotton and charcoal wool — warmth calibrated for transitional weather.",
    isLook: true,
  },
  {
    id: "v-10",
    src: PRODUCTS[3].image,
    full: PRODUCTS[3].image,
    title: "Court Silhouette",
    place: "Veneto · Leather Atelier",
    note: "Full-grain tumbled leather paired with embossed stone overlays that age cleanly with every mile.",
  },
  {
    id: "v-11",
    src: LOOKS[5].src640,
    full: LOOKS[5].src1080,
    title: "Quiet Uniform",
    place: "Oslo · Studio Archive",
    note: "Heather-grey fleece and washed indigo. Designed to disappear into your routine while elevating every detail.",
    isLook: true,
  },
  {
    id: "v-12",
    src: PRODUCTS[2].image,
    full: PRODUCTS[2].image,
    title: "Stone Crewneck",
    place: "Porto · Finishing Room",
    note: "Garment-dyed in soft mineral beige with recessed shoulder seams for a calm, uncluttered drape.",
  },
  {
    id: "v-13",
    src: PRODUCTS[6].image,
    full: PRODUCTS[6].image,
    title: "Heather Fleece",
    place: "Milan · Material Desk",
    note: "Brushed interior warmth paired with a smooth exterior face that resists pilling season after season.",
  },
  {
    id: "v-14",
    src: PRODUCTS[7].image,
    full: PRODUCTS[7].image,
    title: "Monochrome Low",
    place: "Marche · Sole Moulding",
    note: "Matte obsidian calfskin set over a stitched chalk cupsole — stripped of all excess hardware.",
  },
  {
    id: "v-15",
    src: LOOKS[0].src640,
    full: LOOKS[0].src1080,
    title: "Proportion Study I",
    place: "Stockholm · Lookbook",
    note: "Crossed-arm stance testing sleeve pitch and cuff recovery across three weights of winter knitwear.",
    isLook: true,
  },
  {
    id: "v-16",
    src: LOOKS[2].src640,
    full: LOOKS[2].src1080,
    title: "Proportion Study II",
    place: "Reykjavik · Field Note",
    note: "Wide-leg wool trousers cut to break cleanly once over low-profile footwear.",
    isLook: true,
  },
  {
    id: "v-17",
    src: PRODUCTS[4].image,
    full: PRODUCTS[4].image,
    title: "Seam Discipline",
    place: "Antwerp · QC Bench",
    note: "Every internal seam is bound or flatlocked so the inside of the garment feels as considered as the outside.",
  },
  {
    id: "v-18",
    src: LOOKS[3].src640,
    full: LOOKS[3].src1080,
    title: "Shadow & Stone",
    place: "Berlin · Daylight Loft",
    note: "Tested under soft diffused studio light to ensure deep inks never flatten into harsh black.",
    isLook: true,
  },
  {
    id: "v-19",
    src: PRODUCTS[0].image,
    full: PRODUCTS[0].image,
    title: "Tread Geometry",
    place: "Milan · Lab 03",
    note: "Micro-lug rubber geometry carved for wet stone streets without adding visual bulk.",
  },
  {
    id: "v-20",
    src: LOOKS[4].src640,
    full: LOOKS[4].src1080,
    title: "Left in Stillness",
    place: "Studio · Archive 20",
    note: "The single portrait plate in the collection — capturing the quiet pause between fittings.",
    tall: true,
    isLook: true,
  },
  {
    id: "v-21",
    src: LOOKS[5].src640,
    full: LOOKS[5].src1080,
    title: "The Other Side",
    place: "VESTRA · Founding Notes",
    note: "Created for men who prefer lasting construction over seasonal noise. Every piece is numbered by edition.",
    isLook: true,
  },
];

const HEADLINE_WORDS = ["Crafted", "Through", "Quiet", "Stillness"];
const N = FRAMES.length;
const GA = Math.PI * (3 - Math.sqrt(5));

// Precompute Fibonacci unit sphere vectors
const SPHERE_POINTS = FRAMES.map((_, i) => {
  const y = 1 - (i / (N - 1)) * 2;
  const rad = Math.sqrt(Math.max(0, 1 - y * y));
  const theta = i * GA;
  const x = Math.cos(theta) * rad;
  const z = Math.sin(theta) * rad;
  const lat = (Math.asin(y) * 180) / Math.PI;
  const lon = (Math.atan2(x, z) * 180) / Math.PI;
  return { x, y, z, lat, lon };
});

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export default function AboutSphere() {
  const reduced = !!useReducedMotion();

  const [revealed, setRevealed] = useState(false);
  const [litIdx, setLitIdx] = useState<number | null>(null);
  const [finePointer, setFinePointer] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const plateRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  const litIdxRef = useRef<number | null>(null);
  const sourceRectRef = useRef<DOMRect | null>(null);

  useEffect(() => {
    litIdxRef.current = litIdx;
  }, [litIdx]);

  // Detect fine pointer for custom dot cursor
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFinePointer(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Reveal words when About section enters viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (reduced) {
      const id = requestAnimationFrame(() => setRevealed(true));
      return () => cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  // Open FLIP lightbox from a clicked card
  const openLightbox = useCallback(
    (idx: number, sourceEl: HTMLElement | null) => {
      sourceRectRef.current = sourceEl?.getBoundingClientRect() ?? null;
      setLitIdx(idx);
    },
    [],
  );

  const closeLightbox = useCallback(() => {
    const plate = plateRef.current;
    const idx = litIdxRef.current;
    if (plate && idx !== null && !reduced) {
      const targetEl = cardRefs.current[idx];
      const toRect = targetEl?.getBoundingClientRect();
      const fromRect = plate.getBoundingClientRect();
      if (toRect && fromRect.width > 0) {
        const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
        const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
        const s = Math.max(0.04, toRect.width / fromRect.width);
        plate.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${s})`;
        plate.style.opacity = "0";
      }
    }
    setLitIdx(null);
  }, [reduced]);

  // FLIP open animation when litIdx becomes non-null
  useEffect(() => {
    if (litIdx === null) return;
    const plate = plateRef.current;
    const fromRect = sourceRectRef.current;
    if (!plate || !fromRect || reduced) return;

    const toRect = plate.getBoundingClientRect();
    if (!toRect.width) return;
    const dx = fromRect.left + fromRect.width / 2 - (toRect.left + toRect.width / 2);
    const dy = fromRect.top + fromRect.height / 2 - (toRect.top + toRect.height / 2);
    const s = Math.max(0.04, fromRect.width / toRect.width);

    plate.style.transition = "none";
    plate.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${s})`;
    plate.style.opacity = "0";
    void plate.offsetWidth;
    plate.style.transition = "";
    plate.style.transform = "";
    plate.style.opacity = "";
  }, [litIdx, reduced]);

  // Escape key closes lightbox
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && litIdxRef.current !== null) closeLightbox();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeLightbox]);

  // 3D Fibonacci sphere layout, camera loop & drag-to-rotate
  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const world = worldRef.current;
    const headline = headlineRef.current;
    if (!section || !stage || !world || !headline) return;

    let R = 420;
    let persp = 1280;
    let inView = true;
    let raf = 0;
    let prevTime = performance.now();

    // Camera state — continuously spinning round 3D sphere
    let spin = 0;
    let autoSpeed = 8.5; // degrees per second
    const tilt = -5;
    let dragX = 0;
    let dragY = 0;
    let velX = 0;
    let velY = 0;
    let camZ = 0;
    let dragging = false;

    const prevCardOpacity = new Array<number>(N).fill(-1);
    const prevCardDim = new Array<number>(N).fill(-1);

    const layout = () => {
      const rect = stage.getBoundingClientRect();
      const w = rect.width || window.innerWidth;
      const h = rect.height || window.innerHeight;

      // True round 3D sphere sized generously to fill the rounded stage
      const minAxis = Math.min(w, h);
      const factor = w <= 380 ? 0.44 : w <= 640 ? 0.45 : 0.47;
      const floor = w <= 380 ? 130 : w <= 640 ? 165 : 240;
      R = Math.max(floor, Math.min(540, minAxis * factor));

      const cw = Math.round(
        w <= 380
          ? Math.max(82, R * 0.48)
          : w <= 640
            ? Math.max(104, R * 0.48)
            : Math.max(150, Math.min(230, R * 0.48)),
      );
      persp = w <= 380 ? 700 : w <= 640 ? 860 : w <= 900 ? 1050 : 1280;

      section.style.setProperty("--ab-cw", `${cw}px`);
      section.style.setProperty("--ab-persp", `${persp}px`);

      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const pt = SPHERE_POINTS[i];
        el.style.transform = `translate3d(${(pt.x * R).toFixed(1)}px, ${(-pt.y * R).toFixed(1)}px, ${(pt.z * R).toFixed(1)}px) rotateY(${pt.lon.toFixed(2)}deg) rotateX(${pt.lat.toFixed(2)}deg)`;
      }
    };

    const renderFrame = (now = performance.now()) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      const isLit = litIdxRef.current !== null;

      if (!dragging && !isLit) {
        // Smoothly ease continuous orbital spin back in after a drag
        const targetAuto = reduced ? 0 : 8.5;
        autoSpeed += (targetAuto - autoSpeed) * Math.min(1, dt * 2.5);
        spin = (spin + autoSpeed * dt) % 360;

        dragX += velX;
        dragY += velY;
        velX *= 0.94;
        velY *= 0.94;
        if (Math.abs(velX) < 0.002) velX = 0;
        if (Math.abs(velY) < 0.002) velY = 0;
        dragY = clamp(dragY, -32 - tilt, 32 - tilt);
      } else {
        autoSpeed = 0;
      }

      // Gentle dolly based on how centered the section is in viewport
      const sr = section.getBoundingClientRect();
      const centerProgress = clamp(1 - Math.abs(sr.top) / Math.max(1, window.innerHeight), 0, 1);
      const camZTarget = centerProgress * Math.min(64, R * 0.14);
      camZ += (camZTarget - camZ) * (reduced ? 1 : 0.075);

      const sx = tilt + dragY;
      const sy = spin + dragX;

      // Exact world transform — stays on the 0x0 viewport center
      world.style.transform = `translateZ(${camZ.toFixed(2)}px) rotateY(${sy.toFixed(2)}deg) rotateX(${sx.toFixed(2)}deg)`;

      // Exact headline counter-rotation — stays dead-center inside the round sphere
      headline.style.transform = `rotateX(${(-sx).toFixed(2)}deg) rotateY(${(-sy).toFixed(2)}deg) translateZ(${(R * 0.62).toFixed(1)}px)`;

      // Per-card depth wash & near-plane fade
      const rx = (sx * Math.PI) / 180;
      const ry = (sy * Math.PI) / 180;
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const near = persp * 0.66;

      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const pt = SPHERE_POINTS[i];
        // Rotate unit vector by rotateY(sy) then rotateX(sx)
        const x1 = pt.x * cosY + pt.z * sinY;
        const z1 = -pt.x * sinY + pt.z * cosY;
        const y2 = -pt.y * cosX - z1 * sinX;
        const zf = -pt.y * sinX + z1 * cosX;
        void x1;
        void y2;

        const base = 0.22 + 0.78 * Math.pow(clamp((zf + 1) / 2, 0, 1), 0.85);
        let dim = 1 - base;
        const absZ = zf * R + camZ;
        let fade = absZ > near ? Math.max(0, 1 - (absZ - near) / 190) : 1;

        if (isLit) {
          dim = Math.min(1, dim + 0.58);
          if (litIdxRef.current === i) fade = 0;
        }

        const rOp = Math.round(fade * 100) / 100;
        const rDim = Math.round(dim * 100) / 100;
        if (rOp !== prevCardOpacity[i]) {
          prevCardOpacity[i] = rOp;
          el.style.opacity = String(rOp);
        }
        if (rDim !== prevCardDim[i]) {
          prevCardDim[i] = rDim;
          el.style.setProperty("--d", String(rDim));
        }
      }

      if (inView) raf = requestAnimationFrame(renderFrame);
      else raf = 0;
    };

    // Pointer drag interaction (touch lets vertical scroll win)
    let ptrId = -1;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    let moved = 0;
    let captured = false;
    let downCard: HTMLElement | null = null;
    let isTouch = false;

    const onPointerDown = (e: PointerEvent) => {
      if (litIdxRef.current !== null) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if ((e.target as Element).closest("button, a")) return;

      ptrId = e.pointerId;
      startX = lastX = e.clientX;
      startY = lastY = e.clientY;
      moved = 0;
      captured = false;
      isTouch = e.pointerType === "touch";
      downCard = (e.target as Element).closest<HTMLElement>(".ab-card");

      if (!isTouch) {
        dragging = true;
        captured = true;
        try {
          stage.setPointerCapture(ptrId);
        } catch {
          /* ignore */
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerId !== ptrId) return;
      const dxTotal = e.clientX - startX;
      const dyTotal = e.clientY - startY;
      moved = Math.max(moved, Math.hypot(dxTotal, dyTotal));

      if (!captured && isTouch) {
        if (moved < 10) return;
        if (Math.abs(dyTotal) > Math.abs(dxTotal) * 1.15) {
          ptrId = -1;
          downCard = null;
          return;
        }
        dragging = true;
        captured = true;
        try {
          stage.setPointerCapture(ptrId);
        } catch {
          /* ignore */
        }
      }

      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;

      const vx = dx * 0.13;
      const vy = -dy * 0.13;
      dragX += vx;
      dragY = clamp(dragY + vy, -32 - tilt, 32 - tilt);
      velX = vx;
      velY = vy;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerId !== ptrId) return;
      const slop = isTouch ? 14 : 6;
      const clickedCard = moved <= slop ? downCard : null;

      ptrId = -1;
      dragging = false;
      captured = false;
      downCard = null;

      if (clickedCard) {
        const idx = Number(clickedCard.dataset.idx);
        if (Number.isInteger(idx)) openLightbox(idx, clickedCard);
      }
    };

    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointermove", onPointerMove);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointercancel", onPointerUp);

    layout();
    renderFrame();

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !raf) {
          prevTime = performance.now();
          raf = requestAnimationFrame(renderFrame);
        }
      },
      { threshold: 0 },
    );
    io.observe(section);

    let lastW = window.innerWidth;
    let lastH = window.innerHeight;
    const onResize = () => {
      if (Math.abs(window.innerWidth - lastW) < 20 && Math.abs(window.innerHeight - lastH) < 20) return;
      lastW = window.innerWidth;
      lastH = window.innerHeight;
      layout();
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointermove", onPointerMove);
      stage.removeEventListener("pointerup", onPointerUp);
      stage.removeEventListener("pointercancel", onPointerUp);
    };
  }, [openLightbox, reduced]);

  // Scoped custom dot cursor (fine pointers only)
  useEffect(() => {
    const section = sectionRef.current;
    const dot = dotRef.current;
    if (!finePointer || !section || !dot) return;

    let x = 0;
    let y = 0;
    let tx = 0;
    let ty = 0;
    let active = false;
    let raf = 0;

    const loop = () => {
      x += (tx - x) * (reduced ? 1 : 0.2);
      y += (ty - y) * (reduced ? 1 : 0.2);
      dot.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      raf = active ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX;
      ty = e.clientY;
      if (!active) {
        x = tx;
        y = ty;
        active = true;
        dot.classList.add("is-on");
        if (!raf) raf = requestAnimationFrame(loop);
      }
      const target = e.target as Element | null;
      const wide = !!target?.closest(".ab-card, button, a, .ab-grid-fig");
      dot.classList.toggle("is-wide", wide);
    };

    const onLeave = () => {
      active = false;
      dot.classList.remove("is-on", "is-wide");
    };

    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
    };
  }, [finePointer, reduced]);

  const activeFrame = litIdx !== null ? FRAMES[litIdx] : null;

  return (
    <section
      ref={sectionRef}
      id="gallery"
      aria-label="VESTRA — Studio Gallery"
      className={[
        "ab-sec",
        revealed && "is-revealed",
        litIdx !== null && "is-lit",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Unified section header with top breathing room */}
      <SectionHeader
        eyebrow="Gallery"
        title="Studio Gallery."
        subtitle="Twenty-one frames from the VESTRA archive — drag the sphere to explore and click any frame to inspect."
        className="pb-10 md:pb-12"
      />

      {/* Borderless interactive 3D sphere viewport */}
      <div className="ab-canvas">
        {/* 3D Fibonacci Sphere Stage */}
        <div ref={stageRef} className="ab-stage" role="region" aria-label="Interactive 3D archive sphere — drag to rotate">
          <div ref={worldRef} className="ab-world">
            <div className="ab-orb">
              {FRAMES.map((frame, i) => (
                <div
                  key={frame.id}
                  ref={(el) => {
                    cardRefs.current[i] = el;
                  }}
                  data-idx={i}
                  className={`ab-card${frame.tall ? " is-tall" : ""}`}
                >
                  <figure className={frame.isLook ? "is-look" : ""}>
                    <img src={frame.src} alt={frame.title} loading="lazy" decoding="async" draggable={false} />
                  </figure>
                </div>
              ))}
            </div>

            <h3 ref={headlineRef} className="ab-headline">
              <span className="ab-headline-inner">
                {HEADLINE_WORDS.map((word, idx) => (
                  <span key={word}>
                    <span className="ab-word" style={{ "--i": idx } as CSSProperties}>
                      {word}
                    </span>
                    {idx < HEADLINE_WORDS.length - 1 ? " " : ""}
                  </span>
                ))}
              </span>
            </h3>
          </div>
        </div>
      </div>

      {/* FLIP Lightbox */}
      <div className="ab-lit" role="dialog" aria-modal="true" aria-hidden={litIdx === null} aria-label={activeFrame?.title ?? "Archive frame"}>
        <div className="ab-scrim" onClick={closeLightbox} />
        <div ref={plateRef} className="ab-plate">
          {activeFrame && (
            <>
              <div className={`ab-shot${activeFrame.isLook ? " is-look" : ""}`}>
                <img src={activeFrame.full} alt={activeFrame.title} />
                <button type="button" className="ab-close" onClick={closeLightbox}>
                  Close
                </button>
              </div>
              <div className="ab-meta">
                <div>
                  <h3 className="ab-lit-title">{activeFrame.title}</h3>
                  <p className="ab-lit-where">{activeFrame.place}</p>
                </div>
                <p className="ab-lit-note">{activeFrame.note}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Scoped custom cursor dot (desktop fine pointer) */}
      {finePointer && <div ref={dotRef} className="ab-dot" aria-hidden="true" />}
    </section>
  );
}
