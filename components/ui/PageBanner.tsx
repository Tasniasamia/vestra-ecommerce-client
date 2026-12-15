"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import OrbitingCircles from "@/components/ui/OrbitingCircles";
import { easeVestra } from "@/lib/motion";

interface PageBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  crumb: string;
  /** Optional center image for the right-side Orbiting Circles hub. */
  image?: string;
  /** Kept for compatibility with route callers. */
  isLook?: boolean;
  /** Optional short label inside the center hub when no image is passed. */
  tag?: string;
}

/**
 * Reusable animated hero banner shared across inner routes
 * (/about, /product, /faq, /contact) with Orbiting Circles on the right.
 */
export default function PageBanner({
  eyebrow,
  title,
  subtitle,
  crumb,
  image,
  tag = "VESTRA",
}: PageBannerProps) {
  const reduced = !!useReducedMotion();

  return (
    <section
      aria-label={title}
      className="relative w-full overflow-hidden border-b border-border bg-nav text-ink"
    >
      {/* Subtle architectural background grid + ghosted wordmark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(24,34,45,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,34,45,0.04) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
        }}
      />

      <span
        aria-hidden="true"
        className="font-wordmark pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 text-[clamp(6rem,18vw,15rem)] leading-none tracking-[0.04em] whitespace-nowrap text-ink/[0.03] select-none"
      >
        VESTRA
      </span>

      <div className="container-vestra relative z-10 flex items-center py-8 sm:py-10 md:py-12">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: Breadcrumb + Masked Display Title + Subtitle + Hairline */}
          <div className="flex flex-col lg:col-span-7">
            <motion.nav
              aria-label="Breadcrumb"
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: easeVestra }}
              className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-border bg-white/80 px-4 py-1.5 text-[10.5px] font-medium tracking-[0.14em] text-muted uppercase backdrop-blur-sm"
            >
              <Link href="/" className="text-ink transition-opacity hover:opacity-65">
                Home
              </Link>
              <span aria-hidden="true">/</span>
              <span>{crumb}</span>
            </motion.nav>

            <motion.span
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: easeVestra }}
              className="text-[11px] font-medium tracking-[0.22em] text-muted uppercase"
            >
              {eyebrow}
            </motion.span>

            {/* Masked display headline reveal */}
            <div className="mt-3 overflow-hidden pb-2">
              <motion.h1
                initial={reduced ? false : { y: "105%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.75, delay: 0.1, ease: easeVestra }}
                className="m-0 text-[36px] leading-[1.14] font-normal tracking-[-0.03em] text-ink sm:text-[48px] md:text-[60px]"
              >
                {title}
              </motion.h1>
            </div>

            <motion.p
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.2, ease: easeVestra }}
              className="mt-5 mb-0 max-w-[50ch] text-[14.5px] leading-[1.65] text-muted"
            >
              {subtitle}
            </motion.p>

            {/* Expanding hairline rule */}
            <motion.div
              aria-hidden="true"
              initial={reduced ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.85, delay: 0.28, ease: easeVestra }}
              style={{ transformOrigin: "left center" }}
              className="mt-8 h-px w-full max-w-[440px] bg-ink/12"
            />

            {/* Quiet studio metadata strip */}
            <motion.div
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.36, ease: easeVestra }}
              className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] font-medium tracking-[0.14em] text-muted uppercase"
            >
              <span>Quiet Luxury</span>
              <span aria-hidden="true" className="text-ink/25">
                ·
              </span>
              <span>Technical Outerwear</span>
              <span aria-hidden="true" className="text-ink/25">
                ·
              </span>
              <span>Archive 2026</span>
            </motion.div>
          </div>

          {/* RIGHT: Orbiting Circles with existing VESTRA images */}
          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.14, ease: easeVestra }}
            className="flex items-center justify-center lg:col-span-5"
          >
            <OrbitingCircles centerImage={image} centerTag={tag} />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
