"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import ModelFigure from "./ModelFigure";
import { Close } from "./icons";
import { pad2, type Look } from "./data";

const DURATION = 950;

interface LookLightboxProps {
  looks: Look[];
  /** Look to show, or null when closed. */
  look: number | null;
  /** Runway hero figure for a look — the FLIP origin. */
  getFrom: (look: number) => HTMLElement | null;
  getFoot: (look: number) => number;
  hot: number | null;
  reduced: boolean;
  onPin: (n: number) => void;
  onClose: () => void;
  onReturnFocus: () => void;
}

/** "View look" popup: the front model grows out of her runway spot and shows numbered pins. */
export default function LookLightbox({ looks, look, getFrom, getFoot, hot, reduced, onPin, onClose, onReturnFocus }: LookLightboxProps) {
  const [shown, setShown] = useState<number | null>(look);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [modelH, setModelH] = useState(0);

  // Adopt a newly opened look immediately (state adjustment during render).
  if (look !== null && look !== shown) setShown(look);

  const atTransform = (from: HTMLElement | null) => {
    const wrap = modelRef.current;
    const fig = wrap?.querySelector<HTMLElement>(".rw__figure");
    if (!from || !fig) return "";
    const a = from.getBoundingClientRect();
    const b = fig.getBoundingClientRect();
    if (!a.height || !b.height) return "";
    return `translate3d(${a.left - b.left}px,${a.bottom - b.bottom}px,0) scale(${a.height / b.height})`;
  };

  // Size the popup model to its stage.
  useLayoutEffect(() => {
    if (shown === null) return;
    const fit = () => {
      const s = stageRef.current?.getBoundingClientRect();
      if (s) setModelH(Math.round(Math.max(160, Math.min(s.height, s.width / 0.5625))));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [shown]);

  // Open: FLIP-grow from the runway hero.
  useLayoutEffect(() => {
    if (look === null || !modelH) return;
    const wrap = modelRef.current;
    if (!wrap) return;
    if (!reduced) {
      const at = atTransform(getFrom(look));
      if (at) {
        wrap.style.transition = "none";
        wrap.style.transform = at;
        void wrap.offsetWidth;
        wrap.style.transition = "";
        wrap.style.transform = "";
      }
    }
    closeRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open / first size
  }, [look, modelH > 0]);

  // Close: shrink back, then empty after the transition.
  useEffect(() => {
    if (look !== null || shown === null) return;
    const wrap = modelRef.current;
    if (wrap && !reduced) {
      const at = atTransform(getFrom(shown));
      if (at) wrap.style.transform = at;
    }
    if (rootRef.current?.contains(document.activeElement)) onReturnFocus();
    const t = window.setTimeout(() => {
      setShown(null);
      setModelH(0);
    }, reduced ? 0 : DURATION);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run on close only
  }, [look]);

  const data = shown !== null ? looks[shown] ?? null : null;
  const open = look !== null;

  return (
    <div
      ref={rootRef}
      className="rw__lb"
      data-rw-lb=""
      data-word="Look"
      role="region"
      aria-label="View look"
      aria-hidden={open ? "false" : "true"}
      onClick={(e) => {
        if (e.target === rootRef.current || e.target === stageRef.current) onClose();
      }}
    >
      <div ref={stageRef} className="rw__lb-stage" data-rw-lb-stage="">
        {data && shown !== null && modelH > 0 && (
          <div
            ref={modelRef}
            className="rw__lb-model"
            style={{ "--rw-model-h": `${modelH}px`, "--rw-foot": getFoot(shown), transformOrigin: "0 100%" } as CSSProperties}
          >
            <ModelFigure look={data} sizes={`${Math.round(modelH * 0.5625)}px`}>
              <div className="rw__pins">
                {data.pieces.map((p, idx) => {
                  const n = idx + 1;
                  return (
                    <button
                      key={n}
                      type="button"
                      className={`rw__pin${hot === n ? " is-hot" : ""}`}
                      data-rw-pin={n}
                      data-tip={p.product.name}
                      style={{ left: `${p.left}%`, top: `${p.top}%`, "--pi": n } as CSSProperties}
                      aria-label={`${n}: ${p.product.name}`}
                      tabIndex={open ? 0 : -1}
                      onClick={() => onPin(n)}
                    >
                      <span className="rw__pin-dot">{n}</span>
                    </button>
                  );
                })}
              </div>
            </ModelFigure>
          </div>
        )}
      </div>

      <div className="rw__lb-top">
        <p className="rw__lb-cap">
          <span className="rw__lb-kicker" data-rw-lb-kicker="">
            {shown !== null ? `Look ${pad2(shown + 1)}` : ""}
          </span>
          <span className="rw__lb-name" data-rw-lb-name="">
            {data?.name}
          </span>
        </p>
        <button
          ref={closeRef}
          type="button"
          className="rw__lb-close"
          data-rw-zoom-close=""
          aria-label="Close"
          tabIndex={open ? 0 : -1}
          onClick={onClose}
        >
          <Close />
        </button>
      </div>

      <p className="rw__lb-hint">Tap a dot to shop the piece</p>
    </div>
  );
}
