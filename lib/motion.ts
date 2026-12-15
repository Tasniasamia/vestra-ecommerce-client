import type { Transition, Variants } from "framer-motion";

/** Default VESTRA easing: cubic-bezier(.22,.61,.36,1) */
export const easeVestra = [0.22, 0.61, 0.36, 1] as const;

export const transition: Transition = {
  duration: 0.6,
  ease: easeVestra,
};

/** Soft fade + small rise. Calm, never playful. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition },
};

export const stagger = (staggerChildren = 0.08): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren } },
});
