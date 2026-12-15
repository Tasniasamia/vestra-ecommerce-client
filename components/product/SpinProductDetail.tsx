"use client";

/* eslint-disable @next/next/no-img-element -- transparent remote cut-outs from Hero */

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useBag } from "@/lib/bag";
import type { ProductDetail } from "@/lib/product-details";
import "./spin-product.css";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mod1 = (v: number) => ((v % 1) + 1) % 1;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface SpinProductDetailProps {
  detail: ProductDetail;
}

export default function SpinProductDetail({ detail }: SpinProductDetailProps) {
  const { product, looks, categoryLabel, badge, fitNote, accordion, hotspots } = detail;
  const primaryLook = looks[0];
  const { formatPrice } = usePreferences();
  const bag = useBag();
  const reduced = !!useReducedMotion();

  // Interactive states
  const [openRow, setOpenRow] = useState<number>(0);
  const [sizeIdx, setSizeIdx] = useState<number>(() => Math.min(1, product.variants.length - 1));
  const [saved, setSaved] = useState(false);
  const [added, setAdded] = useState(false);
  const [frontFacing, setFrontFacing] = useState(true);
  const [activeThumb, setActiveThumb] = useState<0 | 1>(0);
  const [degText, setDegText] = useState("000°");

  // Refs for 60fps turntable physics without React re-renders
  const stageRef = useRef<HTMLDivElement>(null);
  const card3dRef = useRef<HTMLDivElement>(null);
  const frontFaceRef = useRef<HTMLDivElement>(null);
  const backFaceRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const addBtnRef = useRef<HTMLButtonElement>(null);

  // Size selector sliding highlight refs
  const sizesRef = useRef<HTMLDivElement>(null);
  const sizeBtnsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const [hl, setHl] = useState({ left: 0, top: 0, width: 0, height: 0, ready: false });

  // Physics mutable state
  const phys = useRef({
    ang: 0,
    vel: 0,
    idle: 0,
    dragging: false,
    lastX: 0,
    lastT: 0,
    estV: 0,
    tween: null as null | { start: number; from: number; delta: number; dur: number },
    lastFront: true,
    lastThumb: 0 as 0 | 1,
    lastDeg: 0,
  });

  const spinTo = useCallback(
    (targetAng: number) => {
      const p = phys.current;
      p.idle = 0;
      p.vel = 0;
      if (reduced) {
        p.ang = mod1(targetAng);
        p.tween = null;
        return;
      }
      let delta = mod1(targetAng) - mod1(p.ang);
      if (delta > 0.5) delta -= 1;
      if (delta < -0.5) delta += 1;
      p.tween = {
        start: performance.now(),
        from: p.ang,
        delta,
        dur: 900 + Math.abs(delta) * 900,
      };
    },
    [reduced],
  );

  // Position sliding ink highlight under active size button
  const syncHighlight = useCallback(() => {
    const wrap = sizesRef.current;
    const btn = sizeBtnsRef.current[sizeIdx];
    if (!wrap || !btn) return;
    setHl({
      left: btn.offsetLeft,
      top: btn.offsetTop,
      width: btn.offsetWidth,
      height: btn.offsetHeight,
      ready: true,
    });
  }, [sizeIdx]);

  useLayoutEffect(() => {
    syncHighlight();
    window.addEventListener("resize", syncHighlight);
    return () => window.removeEventListener("resize", syncHighlight);
  }, [syncHighlight]);

  // Turntable animation loop (drag inertia + 3s idle auto-spin + tween)
  useEffect(() => {
    let raf = 0;
    let prev = performance.now();

    const applyVisuals = (ang: number) => {
      const norm = mod1(ang);
      const rad = norm * Math.PI * 2;
      const cos = Math.cos(rad);
      const deg = Math.round(norm * 360) % 360;

      // Update degree dot + text
      if (dotRef.current) {
        dotRef.current.style.left = `${(norm * 100).toFixed(2)}%`;
      }
      if (deg !== phys.current.lastDeg) {
        phys.current.lastDeg = deg;
        setDegText(`${String(deg).padStart(3, "0")}°`);
      }

      // 3D turntable visual: smooth perspective turn between front look (0°) and piece view (180°)
      const frontOpacity = clamp((cos + 0.18) / 0.36, 0, 1);
      const backOpacity = 1 - frontOpacity;
      // Subtle 3D yaw angle so the cut-out turns naturally without flipping flat
      const yaw = Math.sin(rad) * 28;
      const depthScale = 0.94 + 0.06 * Math.abs(cos);

      if (card3dRef.current) {
        card3dRef.current.style.transform = `perspective(1200px) rotateY(${yaw.toFixed(2)}deg) scale(${depthScale.toFixed(4)})`;
      }
      if (frontFaceRef.current) {
        frontFaceRef.current.style.opacity = frontOpacity.toFixed(3);
      }
      if (backFaceRef.current) {
        backFaceRef.current.style.opacity = backOpacity.toFixed(3);
      }

      // Active thumbnail sync (front vs back/piece)
      const thumb: 0 | 1 = cos >= 0 ? 0 : 1;
      if (thumb !== phys.current.lastThumb) {
        phys.current.lastThumb = thumb;
        setActiveThumb(thumb);
      }

      // Facing front check: within ±3.5% of a turn, not dragging, not tweening, |vel| < 0.02
      const distFromFront = Math.min(norm, 1 - norm);
      const isFront =
        distFromFront <= 0.035 &&
        !phys.current.dragging &&
        !phys.current.tween &&
        Math.abs(phys.current.vel) < 0.02;

      if (isFront !== phys.current.lastFront) {
        phys.current.lastFront = isFront;
        setFrontFacing(isFront);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const p = phys.current;

      if (p.tween) {
        const u = clamp((now - p.tween.start) / p.tween.dur, 0, 1);
        p.ang = mod1(p.tween.from + p.tween.delta * easeInOutCubic(u));
        if (u >= 1) p.tween = null;
      } else if (!p.dragging) {
        p.idle += dt;
        const autoSpin = !reduced && p.idle > 3;
        const targetVel = autoSpin ? 0.045 : 0;
        const rate = autoSpin ? dt * 0.8 : dt * 2.2;
        p.vel += (targetVel - p.vel) * Math.min(1, rate);
        if (Math.abs(p.vel) < 0.0002 && targetVel === 0) p.vel = 0;
        p.ang = mod1(p.ang + p.vel * dt);
      }

      applyVisuals(p.ang);
      raf = requestAnimationFrame(tick);
    };

    applyVisuals(phys.current.ang);
    raf = requestAnimationFrame(tick);

    const resetIdle = () => {
      phys.current.idle = 0;
    };
    window.addEventListener("pointermove", resetIdle, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", resetIdle);
    };
  }, [reduced]);

  // Pointer drag handlers on the stage
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as Element).closest(".sp__hs")) return;
    const p = phys.current;
    p.dragging = true;
    p.tween = null;
    p.idle = 0;
    p.vel = 0;
    p.estV = 0;
    p.lastX = e.clientX;
    p.lastT = e.timeStamp;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add("is-dragging");
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = phys.current;
    if (!p.dragging) return;
    const dx = e.clientX - p.lastX;
    const dtMs = Math.max(8, e.timeStamp - p.lastT);
    const dAng = -dx / 900;
    p.ang = mod1(p.ang + dAng);
    p.estV = (dAng / dtMs) * 1000 * 0.6 + p.estV * 0.4;
    p.lastX = e.clientX;
    p.lastT = e.timeStamp;
    p.idle = 0;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = phys.current;
    if (!p.dragging) return;
    p.dragging = false;
    p.vel = clamp(p.estV, -2.5, 2.5);
    e.currentTarget.classList.remove("is-dragging");
  };

  // Fly-to-bag animation + add to styling bag
  const flyToBag = () => {
    const btn = addBtnRef.current;
    const target = document.getElementById("open-bag");
    if (!btn || !target || reduced) return;

    const a = btn.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const sx = a.left + a.width / 2 - 30;
    const sy = a.top + a.height / 2 - 40;
    const ex = b.left + b.width / 2 - 30;
    const ey = b.top + b.height / 2 - 40;
    const mx = (sx + ex) / 2;
    const my = Math.min(sy, ey) - 110;

    const flyer = document.createElement("div");
    flyer.className = "sp__fly";
    flyer.style.left = `${sx}px`;
    flyer.style.top = `${sy}px`;
    const img = document.createElement("img");
    img.src = product.image;
    img.alt = "";
    flyer.appendChild(img);
    document.body.appendChild(flyer);

    flyer.animate(
      [
        { transform: "translate(0px, 0px) scale(1) rotate(0deg)", opacity: 1 },
        { transform: `translate(${mx - sx}px, ${my - sy}px) scale(0.8) rotate(-8deg)`, opacity: 0.95, offset: 0.5 },
        { transform: `translate(${ex - sx}px, ${ey - sy}px) scale(0.18) rotate(-14deg)`, opacity: 0.25 },
      ],
      { duration: 900, easing: "cubic-bezier(0.5, 0, 0.3, 1)", fill: "forwards" },
    );

    window.setTimeout(() => {
      flyer.remove();
      target.classList.remove("is-bag-bump");
      void target.offsetWidth;
      target.classList.add("is-bag-bump");
      window.setTimeout(() => target.classList.remove("is-bag-bump"), 550);
    }, 900);
  };

  const handleAdd = async () => {
    if (added) return;
    const variant = product.variants[sizeIdx];
    if (!variant) return;
    setAdded(true);
    flyToBag();
    try {
      await bag.add([{ id: variant.id, quantity: 1 }]);
    } catch {
      /* handled by bag context */
    }
    window.setTimeout(() => setAdded(false), 1800);
  };

  const openSizeGuide = () => {
    const idx = accordion.findIndex((r) => r.title.toLowerCase().includes("size"));
    if (idx >= 0) setOpenRow(idx);
  };

  return (
    <section className={`sp${frontFacing ? " is-front" : ""}`} aria-label={product.name}>
      {/* Breadcrumb bar */}
      <nav aria-label="Breadcrumb" className="sp__crumb">
        <Link href="/">HOME</Link>
        <span aria-hidden="true">&gt;</span>
        <Link href="/">RUNWAY</Link>
        <span aria-hidden="true">&gt;</span>
        <span>{categoryLabel}</span>
      </nav>

      {/* Connector lines (desktop SVG linking the two notched cards to the figure) */}
      <svg className="sp__lines" viewBox="0 0 1500 900" preserveAspectRatio="none" aria-hidden="true">
        <path className="sp__line" pathLength={1} d="M438 355H562L592 322H618" />
        <path className="sp__line" pathLength={1} d="M1105 540H962L937 428H900" />
      </svg>

      <div className="sp__layout">
        {/* LEFT: Notched Product Info Card */}
        <article className="sp__card sp__info">
          <h1 className="sp__name">{product.name}</h1>

          <div className="sp__price-row">
            <span className="sp__price">{formatPrice(product.price, "USD")}</span>
            <span className="sp__badge">{badge}</span>
          </div>

          <div className="sp__acc">
            {accordion.map((row, idx) => {
              const open = openRow === idx;
              return (
                <div key={row.title} className={`sp__acc-item${open ? " is-open" : ""}`}>
                  <button
                    type="button"
                    className="sp__acc-btn"
                    aria-expanded={open}
                    onClick={() => setOpenRow(open ? -1 : idx)}
                  >
                    <span>{row.title}</span>
                    <span className="sp__acc-sym" aria-hidden="true">
                      {open ? "[−]" : "[+]"}
                    </span>
                  </button>
                  <div className="sp__acc-panel">
                    <div className="sp__acc-inner">
                      <p className="sp__acc-body">{row.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* CENTER: 360° Interactive Turntable Stage */}
        <div
          ref={stageRef}
          className="sp__stage"
          role="region"
          aria-label={`360 degree view of ${product.name}. Drag left or right to rotate.`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="sp__turntable">
            <div ref={card3dRef} className="sp__figure-3d">
              {/* Front angle (0°): full-body Hero runway look */}
              <div ref={frontFaceRef} className="sp__face sp__face--front">
                <img
                  src={primaryLook.src640}
                  srcSet={`${primaryLook.src640} 640w, ${primaryLook.src1080} 1080w`}
                  sizes="(min-width: 1024px) 460px, 80vw"
                  alt={`${product.name} styled in ${primaryLook.name}`}
                  draggable={false}
                />
              </div>
              {/* Back/Reverse angle (180°): isolated Hero product cut-out */}
              <div ref={backFaceRef} className="sp__face sp__face--back" style={{ opacity: 0 }}>
                <img
                  src={product.image}
                  alt={`${product.name} detail view`}
                  draggable={false}
                />
              </div>
            </div>
            <span className="sp__floor-shadow" aria-hidden="true" />
          </div>

          {/* Pulsing "+" hotspots (visible when facing front) */}
          <div className="sp__hotspots">
            {hotspots.map((hs, i) => (
              <div
                key={hs.title}
                className={`sp__hs${hs.x > 0.5 ? " sp__hs--right" : " sp__hs--left"}`}
                style={
                  {
                    left: `${hs.x * 100}%`,
                    top: `${hs.y * 100}%`,
                    "--hs-delay": `${i * 0.08}s`,
                  } as React.CSSProperties
                }
                tabIndex={frontFacing ? 0 : -1}
                aria-label={`${hs.title}: ${hs.body}`}
              >
                <span className="sp__hs-dot" aria-hidden="true">
                  +
                </span>
                <div className="sp__tip" role="tooltip">
                  <strong className="sp__tip-title">{hs.title}</strong>
                  <p className="sp__tip-body">{hs.body}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Degree readout */}
          <div className="sp__deg" aria-hidden="true">
            <span>DRAG TO ROTATE</span>
            <span className="sp__deg-bar">
              <span ref={dotRef} className="sp__deg-dot" />
            </span>
            <span className="sp__deg-val">{degText}</span>
          </div>
        </div>

        {/* RIGHT: Notched Size & Buy Card */}
        <aside className="sp__card sp__buy" aria-label="Select size and add to bag">
          <div className="sp__buy-head">
            <span className="sp__buy-label">{product.legend.toUpperCase()}</span>
            <span className="sp__buy-vendor">{product.vendor}</span>
          </div>

          <div
            ref={sizesRef}
            className="sp__sizes"
            style={
              {
                gridTemplateColumns: `repeat(${product.variants.length > 4 ? 4 : product.variants.length}, minmax(0, 1fr))`,
              } as React.CSSProperties
            }
          >
            <span
              className="sp__hl"
              aria-hidden="true"
              style={{
                opacity: hl.ready ? 1 : 0,
                transform: `translate3d(${hl.left}px, ${hl.top}px, 0)`,
                width: `${hl.width}px`,
                height: `${hl.height}px`,
              }}
            />
            {product.variants.map((v, idx) => (
              <button
                key={v.id}
                ref={(el) => {
                  sizeBtnsRef.current[idx] = el;
                }}
                type="button"
                className={`sp__size-btn${sizeIdx === idx ? " is-active" : ""}`}
                aria-pressed={sizeIdx === idx}
                onClick={() => setSizeIdx(idx)}
              >
                {v.o[0]}
              </button>
            ))}
          </div>

          <p className="sp__note">
            {fitNote}{" "}
            <button type="button" className="sp__note-link" onClick={openSizeGuide}>
              Size guide
            </button>
          </p>

          <div className="sp__actions">
            <button
              type="button"
              className={`sp__save${saved ? " is-saved" : ""}`}
              aria-pressed={saved}
              onClick={() => setSaved((s) => !s)}
            >
              {saved ? "Saved" : "Save"}
            </button>

            <button
              ref={addBtnRef}
              type="button"
              className={`sp__order${added ? " is-added" : ""}`}
              onClick={handleAdd}
            >
              <span className="sp__order-track">
                <span className="sp__order-label">Add to bag</span>
                <span className="sp__order-done">Added to bag</span>
              </span>
            </button>
          </div>

          <p className="sp__note sp__note--foot">
            Pay in 3 interest-free instalments at checkout.{" "}
            <Link href="/" className="sp__note-link">
              Back to runway
            </Link>
          </p>
        </aside>
      </div>

      {/* Bottom-left Look / Piece Thumbnails */}
      <div className="sp__looks" role="group" aria-label="View angle">
        <button
          type="button"
          className={`sp__thumb${activeThumb === 0 ? " is-active" : ""}`}
          aria-pressed={activeThumb === 0}
          aria-label={`Look view — ${primaryLook.name}`}
          onClick={() => spinTo(0)}
        >
          <img src={primaryLook.src640} alt="" />
          <span className="sp__brackets" aria-hidden="true" />
        </button>

        <button
          type="button"
          className={`sp__thumb${activeThumb === 1 ? " is-active" : ""}`}
          aria-pressed={activeThumb === 1}
          aria-label={`Piece view — ${product.name}`}
          onClick={() => spinTo(0.5)}
        >
          <img src={product.image} alt="" className="sp__thumb-piece" />
          <span className="sp__brackets" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
