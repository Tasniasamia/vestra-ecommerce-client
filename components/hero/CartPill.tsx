"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

/**
 * CartPill — the small status pill that confirms a bag action
 * ("Piece saved to your styling bag"). Always mounted so the live
 * region is announced reliably.
 */
export default function CartPill({ toast }: { toast: { text: string; id: number } | null }) {
  const reduced = useReducedMotion();

  return (
    <div
      id="bag-status"
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 left-1/2 z-[2147483002] -translate-x-1/2"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.p
            key={toast.id}
            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 6 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="m-0 flex items-center gap-2.5 rounded-full bg-ink py-3 pr-5 pl-4 text-xs whitespace-nowrap text-white shadow-[0_14px_34px_-18px_rgba(24,34,45,0.7)]"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4.5 12.5l5 5L19.5 7" />
            </svg>
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
