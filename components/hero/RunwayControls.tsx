"use client";

import { ArrowLeft, ArrowRight, Pause, Play } from "./icons";
import { pad2, type Look } from "./data";

interface RunwayControlsProps {
  looks: Look[];
  index: number;
  playing: boolean;
  /** Bumps whenever the autoplay bar must restart. */
  cycle: number;
  onPrev: () => void;
  onNext: () => void;
  onTick: (i: number) => void;
  onToggle: () => void;
}

export default function RunwayControls({ looks, index, playing, cycle, onPrev, onNext, onTick, onToggle }: RunwayControlsProps) {
  return (
    <div className="rw__controls">
      <button type="button" className="rw__icon rw__icon--prev" data-rw-prev="" aria-label="Previous look" onClick={onPrev}>
        <ArrowLeft />
      </button>

      <div className="rw__ticks">
        {looks.map((look, i) => {
          const current = i === index;
          return (
            <button
              key={look.key}
              type="button"
              className={`rw__tick${i < index ? " is-past" : ""}${current && playing ? " is-run" : ""}`}
              data-rw-tick={i}
              aria-current={current ? "true" : "false"}
              aria-label={`Look ${i + 1}: ${look.name}`}
              onClick={() => onTick(i)}
            >
              {/* Re-keyed to restart the 5 s fill animation. */}
              <span key={current ? `run-${cycle}` : "idle"} className="rw__tick-bar" />
              <span className="rw__tick-label">
                {pad2(i + 1)}
                <span className="rw__tick-name">{"\u00a0\u00a0"}{look.name}</span>
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="rw__icon rw__auto"
        data-rw-auto=""
        aria-pressed={playing}
        aria-label="Autoplay"
        onClick={onToggle}
      >
        <Play className="rw__auto-play" />
        <Pause className="rw__auto-pause" />
      </button>

      <button type="button" className="rw__icon rw__icon--next" data-rw-next="" aria-label="Next look" onClick={onNext}>
        <ArrowRight />
      </button>
    </div>
  );
}
