"use client";

/* eslint-disable @next/next/no-img-element -- existing remote Hero studio looks & product cut-outs */

import { LOOKS, PRODUCTS } from "@/components/hero/data";

interface OrbitNode {
  src: string;
  alt: string;
  isLook?: boolean;
}

const INNER_NODES: OrbitNode[] = [
  { src: PRODUCTS[0].image, alt: PRODUCTS[0].name },
  { src: PRODUCTS[4].image, alt: PRODUCTS[4].name },
  { src: PRODUCTS[3].image, alt: PRODUCTS[3].name },
  { src: PRODUCTS[1].image, alt: PRODUCTS[1].name },
];

const OUTER_NODES: OrbitNode[] = [
  { src: LOOKS[0].src640, alt: LOOKS[0].name, isLook: true },
  { src: PRODUCTS[5].image, alt: PRODUCTS[5].name },
  { src: LOOKS[2].src640, alt: LOOKS[2].name, isLook: true },
  { src: PRODUCTS[2].image, alt: PRODUCTS[2].name },
  { src: LOOKS[4].src640, alt: LOOKS[4].name, isLook: true },
];

interface OrbitingCirclesProps {
  centerImage?: string;
  centerTag?: string;
}

/**
 * Dual concentric Orbital Circles showcase for inner-page banners.
 * Uses existing VESTRA looks & pieces on VESTRA's ice-stone palette.
 */
export default function OrbitingCircles({
  centerImage,
  centerTag = "VESTRA",
}: OrbitingCirclesProps) {
  return (
    <div
      aria-label="VESTRA archive orbital showcase"
      className="relative mx-auto flex h-[340px] w-[340px] items-center justify-center sm:h-[420px] sm:w-[420px] lg:h-[460px] lg:w-[460px]"
    >
      {/* Subtle concentric hairline orbital tracks */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 360 360"
        fill="none"
      >
        <circle cx="180" cy="180" r="150" stroke="#18222D" strokeOpacity="0.14" strokeWidth="1" />
        <circle cx="180" cy="180" r="92" stroke="#18222D" strokeOpacity="0.14" strokeWidth="1" />
      </svg>

      {/* Center studio core */}
      <div className="relative z-10 flex h-24 w-24 flex-col items-center justify-center overflow-hidden rounded-full border border-ink/15 bg-ink text-white shadow-[0_14px_30px_-14px_rgba(24,34,45,0.45)] sm:h-28 sm:w-28">
        {centerImage ? (
          <img
            src={centerImage}
            alt=""
            draggable={false}
            className="h-full w-full bg-bg object-contain object-bottom pt-2"
          />
        ) : (
          <span className="font-wordmark text-xs tracking-[0.08em]">{centerTag}</span>
        )}
      </div>

      {/* INNER ORBIT (counter-clockwise, 22s) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ animation: "vestra-orbit-reverse 22s linear infinite" }}
      >
        {INNER_NODES.map((node, i) => {
          const angle = (i / INNER_NODES.length) * Math.PI * 2 - Math.PI / 4;
          const xPct = 50 + Math.cos(angle) * 25.5;
          const yPct = 50 + Math.sin(angle) * 25.5;
          return (
            <div
              key={node.alt}
              style={{ left: `${xPct.toFixed(2)}%`, top: `${yPct.toFixed(2)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              {/* Counter-rotate inner icon so it stays upright */}
              <div
                style={{ animation: "vestra-orbit 22s linear infinite" }}
                className="flex h-13 w-13 items-center justify-center overflow-hidden rounded-full border border-ink/12 bg-white p-2 shadow-[0_8px_20px_-10px_rgba(24,34,45,0.28)] sm:h-16 sm:w-16"
              >
                <img
                  src={node.src}
                  alt={node.alt}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="h-full w-full object-contain"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* OUTER ORBIT (clockwise, 34s) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ animation: "vestra-orbit 34s linear infinite" }}
      >
        {OUTER_NODES.map((node, i) => {
          const angle = (i / OUTER_NODES.length) * Math.PI * 2 - Math.PI / 2;
          const xPct = 50 + Math.cos(angle) * 41.7;
          const yPct = 50 + Math.sin(angle) * 41.7;
          return (
            <div
              key={node.alt}
              style={{ left: `${xPct.toFixed(2)}%`, top: `${yPct.toFixed(2)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
            >
              {/* Counter-rotate outer icon so it stays upright */}
              <div
                style={{ animation: "vestra-orbit-reverse 34s linear infinite" }}
                className={`flex h-15 w-15 items-center justify-center overflow-hidden rounded-full border border-ink/12 bg-white shadow-[0_10px_24px_-10px_rgba(24,34,45,0.3)] sm:h-[72px] sm:w-[72px] ${
                  node.isLook ? "items-end px-1.5 pt-2" : "p-2.5"
                }`}
              >
                <img
                  src={node.src}
                  alt={node.alt}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className={`h-full w-full object-contain ${
                    node.isLook ? "object-bottom" : "object-center"
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
