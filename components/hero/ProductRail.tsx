"use client";

/* eslint-disable @next/next/no-img-element -- transparent remote cut-outs */

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useBag } from "@/lib/bag";
import SizePicker from "./SizePicker";
import { Check, CtaArrow, Plus, Spinner } from "./icons";
import { MSG_CHOOSE, MSG_ERROR, bundleFor, pickerId, type Look } from "./data";

export interface RevealRequest {
  n: number;
  id: number;
}

interface CardState {
  sel: number;
  touched: boolean;
  added: boolean;
  loading: boolean;
}

interface SharedProps {
  isPhone: boolean;
  reduced: boolean;
  hot: number | null;
  setHot: (n: number | null) => void;
  reveal: RevealRequest | null;
}

/* ------------------------------------------------------------------ */
/* One look's panel                                                    */
/* ------------------------------------------------------------------ */

function LookPanel({ look, li, active, isPhone, reduced, hot, setHot, reveal }: SharedProps & { look: Look; li: number; active: boolean }) {
  const bag = useBag();
  const { formatPrice } = usePreferences();
  const [cards, setCards] = useState<CardState[]>(() =>
    look.pieces.map(() => ({ sel: 0, touched: false, added: false, loading: false })),
  );
  const [picking, setPicking] = useState<number[]>([]);
  const [focusN, setFocusN] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [ctaLoading, setCtaLoading] = useState(false);
  const [entrance, setEntrance] = useState(0);
  const [prevActive, setPrevActive] = useState(active);
  const listRef = useRef<HTMLUListElement>(null);
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
  const addRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Look became active → replay the entrance; left on phones → dock the sheet.
  if (active !== prevActive) {
    setPrevActive(active);
    if (active) setEntrance((e) => e + 1);
    else if (isPhone) setPicking([]);
  }

  const complete = cards.length >= 2 && cards.every((c) => c.added);
  const { total, bundle } = bundleFor(look);

  const patch = (ns: number[], p: Partial<CardState>) =>
    setCards((cs) => cs.map((c, i) => (ns.includes(i + 1) ? { ...c, ...p } : c)));

  const revealCard = useCallback(
    (n: number) => {
      const list = listRef.current;
      const card = cardRefs.current[n - 1];
      if (!list || !card) return;
      const behavior: ScrollBehavior = reduced ? "auto" : "smooth";
      const lr = list.getBoundingClientRect();
      const cr = card.getBoundingClientRect();
      if (list.scrollWidth > list.clientWidth + 1) {
        list.scrollTo({ left: list.scrollLeft + cr.left - lr.left - 20, behavior });
      } else if (list.scrollHeight > list.clientHeight + 1) {
        list.scrollTo({ top: list.scrollTop + cr.top - lr.top - 12, behavior });
      } else if (cr.top < 0 || cr.bottom > window.innerHeight - 140) {
        window.scrollBy({ top: cr.top - 0.3 * window.innerHeight, behavior });
      }
    },
    [reduced],
  );

  // Pin clicked → reveal the matching row.
  useEffect(() => {
    if (active && reveal) revealCard(reveal.n);
  }, [active, reveal, revealCard]);

  const togglePick = (n: number) => {
    if (cards[n - 1].added || cards[n - 1].loading) return;
    if (picking.includes(n)) {
      setPicking((p) => p.filter((x) => x !== n));
      return;
    }
    setPicking((p) => (isPhone ? [n] : [...p, n]));
    setFocusN(n);
    if (!isPhone) requestAnimationFrame(() => revealCard(n));
  };

  const closeSheet = (n: number) => {
    setPicking((p) => p.filter((x) => x !== n));
    addRefs.current[n - 1]?.focus({ preventScroll: true });
  };

  const addCards = async (ns: number[]) => {
    patch(ns, { loading: true });
    try {
      await bag.add(ns.map((n) => ({ id: look.pieces[n - 1].product.variants[cards[n - 1].sel].id, quantity: 1 })));
      patch(ns, { loading: false, added: true });
      setPicking((p) => p.filter((x) => !ns.includes(x)));
      if (!reduced && "vibrate" in navigator) navigator.vibrate?.(12);
      return true;
    } catch {
      patch(ns, { loading: false });
      setMsg(MSG_ERROR);
      return false;
    }
  };

  const confirm = (n: number) => {
    patch([n], { touched: true });
    setMsg("");
    void addCards([n]);
  };

  const addAll = async () => {
    if (complete || ctaLoading) return;
    setMsg("");
    const ready: number[] = [];
    const pending: number[] = [];
    cards.forEach((c, i) => {
      if (c.added) return;
      const n = i + 1;
      const v = look.pieces[i].product.variants[c.sel];
      // Sizes are never guessed: the pre-checked default only counts once touched.
      if (c.touched && v?.a) ready.push(n);
      else pending.push(n);
    });

    if (ready.length) {
      setCtaLoading(true);
      await addCards(ready);
      setCtaLoading(false);
    }
    if (pending.length) {
      setPicking((p) => (isPhone ? [pending[0]] : Array.from(new Set([...p, ...pending]))));
      setFocusN(pending[0]);
      if (!isPhone) requestAnimationFrame(() => revealCard(pending[0]));
      setMsg(MSG_CHOOSE.replace("[items]", pending.map((n) => look.pieces[n - 1].product.name).join(", ")));
    }
  };

  const onFocused = useCallback(() => setFocusN(null), []);

  const pickerFor = (n: number) => {
    const piece = look.pieces[n - 1];
    return (
      <SizePicker
        piece={piece}
        lookKey={look.key}
        n={n}
        sel={cards[n - 1].sel}
        autoFocus={focusN === n}
        onFocused={onFocused}
        onSelect={(vi) => patch([n], { sel: vi, touched: true })}
        onConfirm={() => confirm(n)}
        onClose={() => closeSheet(n)}
      />
    );
  };

  const sheetN = isPhone && active ? picking[0] : undefined;

  return (
    <div className={`rw__look-panel${complete ? " is-complete" : ""}`} data-rw-panel={li} hidden={!active}>
      <div key={entrance} className="rw__look-in is-in">
        <div className="rw__mhead">
          <span className="rw__mhead-title">{look.name}</span>
          <span className="rw__label">{look.pieces.length} pieces</span>
        </div>

        <ul ref={listRef} className="rw__items" role="list">
          {look.pieces.map((piece, idx) => {
            const n = idx + 1;
            const p = piece.product;
            const c = cards[idx];
            const isPicking = picking.includes(n);
            const id = pickerId(look.key, n);
            return (
              <li
                key={n}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className={[
                  "rw__item",
                  hot === n && active ? "is-hot" : "",
                  isPicking ? "is-picking" : "",
                  c.loading ? "is-loading" : "",
                  c.added ? "is-added" : "",
                ].join(" ")}
                data-rw-card={n}
                data-title={p.name}
                style={{ "--i": n } as CSSProperties}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHot(n)}
                onPointerLeave={(e) => e.pointerType === "mouse" && setHot(null)}
              >
                {piece.tag && (
                  <span className="rw__tag">
                    <span className="rw__tag-text">{piece.tag}</span>
                  </span>
                )}
                <Link className="rw__media" href={`/product/${p.id}`} tabIndex={-1} aria-hidden="true">
                  <img src={p.image} alt="" width={400} height={p.h400} loading="lazy" decoding="async" />
                  <span className="rw__num">{n}</span>
                </Link>
                <div className="rw__info">
                  <span className="rw__type">{p.vendor}</span>
                  <Link className="rw__name" href={`/product/${p.id}`}>
                    {p.name}
                  </Link>
                  <span className="rw__price">
                    <span>{formatPrice(p.price, "USD")}</span>
                  </span>
                </div>
                <button
                  ref={(el) => {
                    addRefs.current[idx] = el;
                  }}
                  type="button"
                  className="rw__add"
                  data-rw-add=""
                  aria-expanded={c.added ? undefined : isPicking}
                  aria-controls={id}
                  aria-label={c.added ? `Added to bag: ${p.name}` : `Add to bag: ${p.name}`}
                  onClick={() => togglePick(n)}
                >
                  <Plus className="rw__i-plus" />
                  <Check className="rw__i-check" />
                  <Spinner className="rw__i-spin" />
                </button>
                {isPicking && !isPhone && (
                  <div className="rw__picker" id={id} data-rw-picker="">
                    {pickerFor(n)}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="rw__bundle has-rule">
          <p className="rw__msg" data-rw-msg="" role="status" aria-live="polite" hidden={!msg || complete}>
            {complete ? "" : msg}
          </p>
          <div className="rw__bundle-row">
            <div className="rw__bundle-copy">
              <span className="rw__bundle-title">Complete the look</span>
              <span className="rw__bundle-note">Bundle all {look.pieces.length} and save 10%</span>
            </div>
            <div className="rw__bundle-price">
              <s>{formatPrice(total, "USD")}</s>
              <strong>{formatPrice(bundle, "USD")}</strong>
            </div>
          </div>
          <button
            type="button"
            className={`rw__cta${ctaLoading ? " is-loading" : ""}`}
            data-rw-all=""
            aria-disabled={complete || undefined}
            onClick={addAll}
          >
            <span className="rw__cta-add">Add full look to bag</span>
            <span className="rw__cta-m">Add full look — {formatPrice(bundle, "USD")}</span>
            <span className="rw__cta-done">Full look in your bag</span>
            <CtaArrow className="rw__cta-arrow" />
            <Spinner className="rw__cta-spin" size={16} width={1.8} />
          </button>
        </div>
      </div>

      {/* Phone size sheet — portalled so fixed positioning can't be trapped. */}
      {isPhone &&
        typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {sheetN !== undefined && (
              <div
                key={`sheet-${look.key}-${sheetN}`}
                className="rw-tokens rw-sheet-host is-open"
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.stopPropagation();
                    closeSheet(sheetN);
                  }
                }}
              >
                <motion.button
                  type="button"
                  className="rw__pick-scrim"
                  data-rw-pick-close=""
                  tabIndex={-1}
                  aria-hidden="true"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => closeSheet(sheetN)}
                />
                <motion.div
                  className="rw__picker rw__picker--sheet"
                  id={pickerId(look.key, sheetN)}
                  data-rw-picker=""
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Choose a size: ${look.pieces[sheetN - 1].product.name}`}
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ duration: reduced ? 0 : 0.65, ease: [0.32, 0.72, 0, 1] }}
                >
                  {pickerFor(sheetN)}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Panel shell                                                         */
/* ------------------------------------------------------------------ */

interface ProductRailProps extends SharedProps {
  looks: Look[];
  index: number;
  onEngage: () => void;
  onHoverChange: (hovering: boolean) => void;
}

/** "In this look" — the right-hand product rail (docked bottom card on phones). */
export default function ProductRail({ looks, index, onEngage, onHoverChange, ...shared }: ProductRailProps) {
  const activeLook = looks[index] ?? looks[0];
  return (
    <aside
      className="rw__panel has-rule"
      aria-label="In this look"
      onPointerEnter={(e) => e.pointerType === "mouse" && onHoverChange(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHoverChange(false)}
      onClickCapture={(e) => {
        if ((e.target as Element).closest("button, a, input, select, label")) onEngage();
      }}
      onChangeCapture={onEngage}
    >
      <div className="rw__panel-inner">
        <div className="rw__panel-head">
          <h3 className="rw__panel-title">In this look</h3>
          <span key={index} className="rw__label is-swap" data-rw-pieces="">
            {activeLook?.pieces.length ?? 0} pieces
          </span>
        </div>
        {looks.map((look, li) => (
          <LookPanel key={look.key} look={look} li={li} active={li === index} {...shared} />
        ))}
      </div>
    </aside>
  );
}
