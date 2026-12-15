import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const ArrowLeft = (p: P) => (
  <svg width="26" height="14" viewBox="0 0 26 14" strokeWidth="1.3" {...stroke} aria-hidden="true" {...p}>
    <path d="M25 7H1M7 1L1 7l6 6" />
  </svg>
);

export const ArrowRight = (p: P) => (
  <svg width="26" height="14" viewBox="0 0 26 14" strokeWidth="1.3" {...stroke} aria-hidden="true" {...p}>
    <path d="M1 7h24M19 1l6 6-6 6" />
  </svg>
);

export const Play = (p: P) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M7 4.5v15l12.5-7.5z" />
  </svg>
);

export const Pause = (p: P) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M6.5 4.5h3.5v15H6.5zM14 4.5h3.5v15H14z" />
  </svg>
);

export const Plus = (p: P) => (
  <svg width="20" height="20" viewBox="0 0 24 24" strokeWidth="1.3" {...stroke} aria-hidden="true" {...p}>
    <path d="M12 4v16M4 12h16" />
  </svg>
);

export const Check = (p: P) => (
  <svg width="20" height="20" viewBox="0 0 24 24" strokeWidth="1.5" {...stroke} aria-hidden="true" {...p}>
    <path d="M4.5 12.5l5 5L19.5 7" />
  </svg>
);

export const Spinner = ({ size = 18, width = 1.5, ...p }: P & { size?: number; width?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth={width} {...stroke} aria-hidden="true" {...p}>
    <path d="M12 3a9 9 0 1 1-9 9" />
  </svg>
);

export const Close = (p: P) => (
  <svg width="16" height="16" viewBox="0 0 24 24" strokeWidth="1.5" {...stroke} aria-hidden="true" {...p}>
    <path d="M5 5l14 14M19 5L5 19" />
  </svg>
);

export const CtaArrow = (p: P) => (
  <svg width="22" height="12" viewBox="0 0 26 14" strokeWidth="1.4" {...stroke} aria-hidden="true" {...p}>
    <path d="M1 7h24M19 1l6 6-6 6" />
  </svg>
);
