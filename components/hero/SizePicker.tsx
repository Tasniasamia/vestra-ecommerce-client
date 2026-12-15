"use client";

/* eslint-disable @next/next/no-img-element -- transparent remote cut-outs */

import { useEffect, useRef } from "react";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { Close } from "./icons";
import { MSG_SOLDOUT, optName, type Piece } from "./data";

interface SizePickerProps {
  piece: Piece;
  lookKey: string;
  n: number;
  sel: number;
  autoFocus: boolean;
  onFocused: () => void;
  onSelect: (vi: number) => void;
  onConfirm: () => void;
  onClose: () => void;
}

/** Size options + "Add to bag". Rendered inline (desktop) or inside the bottom sheet (phones). */
export default function SizePicker({ piece, lookKey, n, sel, autoFocus, onFocused, onSelect, onConfirm, onClose }: SizePickerProps) {
  const { formatPrice } = usePreferences();
  const ref = useRef<HTMLDivElement>(null);
  const p = piece.product;
  const variant = p.variants[sel];
  const available = !!variant?.a;

  useEffect(() => {
    if (!autoFocus) return;
    ref.current?.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true });
    onFocused();
  }, [autoFocus, onFocused]);

  // A value is available if some available variant carries it (single option here).
  const valueAvailable = (value: string) => p.variants.some((v) => v.a && v.o[0] === value);

  return (
    <div ref={ref} className="rw__picker-body">
      <div className="rw__picker-head">
        <img src={p.image} alt="" width={160} height={p.h160} loading="lazy" decoding="async" />
        <div className="rw__picker-meta">
          <span className="rw__picker-title">{p.name}</span>
          <span className="rw__picker-price">{formatPrice(p.price, "USD")}</span>
        </div>
        <button type="button" className="rw__pick-close" data-rw-pick-close="" aria-label={`Close: ${p.name}`} onClick={onClose}>
          <Close />
        </button>
      </div>

      <fieldset className="rw__opt">
        <legend className="rw__opt-name">{p.legend}</legend>
        <div className="rw__opt-values">
          {p.variants.map((v, vi) => (
            <label key={v.id} className={`rw__pill${valueAvailable(v.o[0]) ? "" : " is-unavailable"}`}>
              <input
                type="radio"
                name={optName(lookKey, n)}
                value={v.o[0]}
                data-rw-option="0"
                checked={sel === vi}
                onChange={() => onSelect(vi)}
              />
              <span className="rw__pill-label">{v.o[0]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="button" className="rw__confirm" data-rw-confirm="" disabled={!available} onClick={onConfirm}>
        <span data-rw-confirm-label="" data-add="Add to bag">
          {available ? "Add to bag" : MSG_SOLDOUT}
        </span>
        <span className="rw__sr"> — {p.name}</span>
      </button>
    </div>
  );
}
