"use client";

/* eslint-disable @next/next/no-img-element -- transparent remote cut-outs with a hand-tuned srcset */

import { useCallback, type CSSProperties, type ReactNode } from "react";
import { MODEL_SIZES, type Look } from "./data";

/** Reveal a model image in one step once it is decoded (no fade). */
function useDecodeRef() {
  return useCallback((img: HTMLImageElement | null) => {
    if (!img) return;
    const done = () => img.classList.add("is-decoded");
    const run = () =>
      img.decode().then(done, () => {
        if (img.naturalWidth) done();
      });
    if (img.complete && img.naturalWidth) run();
    else img.addEventListener("load", run, { once: true });
  }, []);
}

interface ModelFigureProps {
  look: Look;
  lazy?: boolean;
  sizes?: string;
  children?: ReactNode;
}

/** Contact shadow + 9:16 figure box + feet-aligned art. */
export default function ModelFigure({ look, lazy, sizes = MODEL_SIZES, children }: ModelFigureProps) {
  const decodeRef = useDecodeRef();
  return (
    <>
      <span className="rw__shadow" aria-hidden="true" />
      <div className="rw__figure" style={{ "--rw-ar": 0.5625 } as CSSProperties}>
        <div className="rw__art">
          <img
            ref={decodeRef}
            className="rw__img"
            src={look.src640}
            srcSet={`${look.src640} 640w, ${look.src1080} 1080w`}
            sizes={sizes}
            loading={lazy ? "lazy" : "eager"}
            decoding="async"
            width={1100}
            height={1956}
            draggable={false}
            alt={look.name}
            data-model-image=""
          />
          {children}
        </div>
      </div>
    </>
  );
}
