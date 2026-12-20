"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { VARIANT_INDEX } from "@/components/hero/data";
import BagDialog from "@/components/BagDialog";
import CartPill from "@/components/hero/CartPill";

/* ------------------------------------------------------------------
   Local "styling bag" — a shortlist kept in localStorage.
   No order or payment is ever created.
------------------------------------------------------------------- */

export interface BagEntry {
  id: number;
  quantity: number;
}

const KEY = "runway-styling-bag-v3";
const MAX_QTY = 20;
const MAX_ENTRIES = 50;

function load(): BagEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(
        (e): e is BagEntry =>
          e &&
          Number.isSafeInteger(e.id) &&
          Number.isSafeInteger(e.quantity) &&
          e.quantity >= 1 &&
          e.quantity <= MAX_QTY,
      )
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

function save(entries: BagEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    /* storage unavailable */
  }
}

interface BagContextValue {
  entries: BagEntry[];
  count: number;
  add: (items: BagEntry[]) => Promise<void>;
  remove: (id: number) => void;
  clear: () => void;
  openBag: () => void;
  closeBag: () => void;
  isOpen: boolean;
}

const BagContext = createContext<BagContextValue | null>(null);

export function useBag() {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error("useBag must be used inside <BagProvider>");
  return ctx;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function BagProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<BagEntry[]>([]);
  const [isOpen, setOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const entriesRef = useRef(entries);
  const toastTimer = useRef(0);

  useEffect(() => {
    const stored = load();
    entriesRef.current = stored;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
    setEntries(stored);
  }, []);

  const commit = useCallback((next: BagEntry[]) => {
    entriesRef.current = next;
    setEntries(next);
    save(next);
  }, []);

  const showToast = useCallback((text: string) => {
    window.clearTimeout(toastTimer.current);
    setToast({ text, id: Date.now() });
    toastTimer.current = window.setTimeout(() => setToast(null), 2500);
  }, []);

  const add = useCallback(
    async (items: BagEntry[]) => {
      // Give the loading state a beat, like a real cart request.
      await wait(320);
      for (const item of items) {
        const hit = VARIANT_INDEX.get(item.id);
        if (!hit || !hit.variant.a) throw new Error("Please choose an available size.");
      }
      const next = entriesRef.current.map((e) => ({ ...e }));
      for (const item of items) {
        const existing = next.find((e) => e.id === item.id);
        if (existing) existing.quantity = Math.min(MAX_QTY, existing.quantity + 1);
        else if (next.length < MAX_ENTRIES) next.push({ id: item.id, quantity: 1 });
      }
      commit(next);
      showToast(items.length > 1 ? "Look saved to your styling bag" : "Piece saved to your styling bag");
    },
    [commit, showToast],
  );

  const remove = useCallback(
    (id: number) => commit(entriesRef.current.filter((e) => e.id !== id)),
    [commit],
  );

  const clear = useCallback(() => commit([]), [commit]);

  const value = useMemo<BagContextValue>(
    () => ({
      entries,
      count: entries.reduce((s, e) => s + e.quantity, 0),
      add,
      remove,
      clear,
      openBag: () => setOpen(true),
      closeBag: () => setOpen(false),
      isOpen,
    }),
    [entries, add, remove, clear, isOpen],
  );

  return (
    <BagContext.Provider value={value}>
      {children}
      <BagDialog open={isOpen} onClose={() => setOpen(false)} />
      <CartPill toast={toast} />
    </BagContext.Provider>
  );
}
