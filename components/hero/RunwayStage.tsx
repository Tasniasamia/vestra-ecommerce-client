"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import ModelFigure from "./ModelFigure";
import type { Look } from "./data";

interface RunwayStageProps {
  looks: Look[];
  stageRef: RefObject<HTMLDivElement | null>;
  rootRef: RefObject<HTMLElement | null>;
  index: number;
  reduced: boolean;
  onBody: (a: number) => void;
  onZoom: () => void;
}

/** Custom "Drag / View" cursor with inertia (fine pointers only). */
function useStageCursor(
  stageRef: RefObject<HTMLDivElement | null>,
  rootRef: RefObject<HTMLElement | null>,
  cursorRef: RefObject<HTMLSpanElement | null>,
  enabled: boolean,
  reduced: boolean,
) {
  useEffect(() => {
    const stage = stageRef.current;
    const el = cursorRef.current;
    const root = rootRef.current;
    if (!enabled || !stage || !el || !root) return;

    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, on = false;
    const k = reduced ? 1 : 0.18;

    const loop = () => {
      x += (tx - x) * k;
      y += (ty - y) * k;
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      raf = Math.hypot(tx - x, ty - y) > 0.2 ? requestAnimationFrame(loop) : 0;
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = stage.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!on) {
        x = tx;
        y = ty;
        on = true;
        el.classList.add("is-on");
      }
      const t = document.elementFromPoint(e.clientX, e.clientY);
      const dragging = root.classList.contains("is-dragging");
      el.classList.toggle("is-view", !dragging && !!t?.closest(".rw__zoom"));
      el.classList.toggle("is-link", !dragging && !!t?.closest(".rw__pin, .rw__hit"));
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const leave = () => {
      on = false;
      el.classList.remove("is-on", "is-link", "is-view");
    };

    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
    };
  }, [stageRef, rootRef, cursorRef, enabled, reduced]);
}

export default function RunwayStage({ looks, stageRef, rootRef, index, reduced, onBody, onZoom }: RunwayStageProps) {
  const bodyCount = Math.max(looks.length, looks.length * Math.ceil(8 / Math.max(1, looks.length)));
  const cursorRef = useRef<HTMLSpanElement>(null);
  const [fine, setFine] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFine(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useStageCursor(stageRef, rootRef, cursorRef, fine, reduced);

  return (
    <div
      ref={stageRef}
      className={`rw__stage${fine ? " has-cursor" : ""}`}
      data-rw-stage=""
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Try the Look. — use arrow keys or swipe to change look"
    >
      <div className="rw__actors" data-rw-actors="">
        {Array.from({ length: bodyCount }, (_, a) => {
          const i = a % looks.length;
          const look = looks[i];
          return (
            <div key={`${look.key}-${a}`} className="rw__model" data-rw-model="" data-index={i} aria-hidden="true" data-rw-clone={a >= looks.length ? "" : undefined}>
              <ModelFigure look={look} lazy={a >= looks.length}>
                <button
                  type="button"
                  className="rw__hit"
                  data-rw-go={i}
                  aria-label={`Look ${i + 1}: ${look.name}`}
                  tabIndex={-1}
                  onClick={() => onBody(a)}
                />
              </ModelFigure>
            </div>
          );
        })}
      </div>

      <div className="rw__heroes" data-rw-heroes="">
        {looks.map((look, i) => (
          <div
            key={look.key}
            className={`rw__hero${i === index ? " is-on" : ""}`}
            data-rw-hero=""
            data-index={i}
            data-name={look.name}
            data-label={`Look ${i + 1}: ${look.name}`}
            data-probe={look.src640}
            aria-hidden={i === index ? "false" : "true"}
          >
            <div className="rw__morph">
              <ModelFigure look={look}>
                <button
                  type="button"
                  className="rw__zoom"
                  data-rw-zoom=""
                  aria-label={`View look: ${look.name}`}
                  tabIndex={i === index ? 0 : -1}
                  onClick={onZoom}
                />
              </ModelFigure>
            </div>
          </div>
        ))}
      </div>

      <span className="rw__sweep" aria-hidden="true" />

      {fine && (
        <span ref={cursorRef} className="rw__cursor" data-rw-cursor="" aria-hidden="true">
          <span className="rw__cursor-in">
            <span className="rw__cursor-label rw__cursor-drag">Drag</span>
            <span className="rw__cursor-label rw__cursor-view">View</span>
          </span>
        </span>
      )}

      <span className="rw__walk" aria-hidden="true">
        <span className="rw__walk-line" />
      </span>
    </div>
  );
}
