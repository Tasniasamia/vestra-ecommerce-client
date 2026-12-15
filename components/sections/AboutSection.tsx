"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { LOOKS } from "@/components/hero/data";
import { easeVestra } from "@/lib/motion";

type TileKind = "photo" | "empty" | "solid" | "inset";

interface MosaicTile {
  row: number;
  col: number;
  kind: TileKind;
}

// 4x4 editorial mosaic pattern matching the sliced-portrait reference
const MOSAIC: MosaicTile[] = [
  // Row 0
  { row: 0, col: 0, kind: "photo" },
  { row: 0, col: 1, kind: "photo" },
  { row: 0, col: 2, kind: "photo" },
  { row: 0, col: 3, kind: "empty" },
  // Row 1
  { row: 1, col: 0, kind: "inset" },
  { row: 1, col: 1, kind: "photo" },
  { row: 1, col: 2, kind: "photo" },
  { row: 1, col: 3, kind: "photo" },
  // Row 2
  { row: 2, col: 0, kind: "solid" },
  { row: 2, col: 1, kind: "photo" },
  { row: 2, col: 2, kind: "photo" },
  { row: 2, col: 3, kind: "photo" },
  // Row 3
  { row: 3, col: 0, kind: "photo" },
  { row: 3, col: 1, kind: "photo" },
  { row: 3, col: 2, kind: "photo" },
  { row: 3, col: 3, kind: "inset" },
];

export default function AboutSection() {
  const reduced = !!useReducedMotion();
  const portraitUrl = LOOKS[0].src1080;

  return (
    <section
      id="about"
      aria-label="About VESTRA — Modern Outerwear"
      className="w-full bg-bg pt-20 text-ink md:pt-28"
    >
      <div className="container-vestra">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: 4x4 Sliced Portrait Mosaic */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, ease: easeVestra }}
            className="lg:col-span-5"
          >
            <div
              className="mx-auto grid aspect-square w-full max-w-[460px] grid-cols-4 grid-rows-4 gap-[4px]"
              role="img"
              aria-label="VESTRA studio portrait mosaic"
            >
              {MOSAIC.map(({ row, col, kind }) => {
                const key = `${row}-${col}`;

                if (kind === "empty") {
                  return <div key={key} aria-hidden="true" />;
                }

                if (kind === "solid") {
                  return (
                    <div
                      key={key}
                      aria-hidden="true"
                      className="rounded-[2px] bg-ink"
                    />
                  );
                }

                if (kind === "inset") {
                  return (
                    <div
                      key={key}
                      aria-hidden="true"
                      className="flex items-center justify-center rounded-[2px] bg-nav p-3 sm:p-4"
                    >
                      <span className="h-full w-full rounded-[2px] bg-ink" />
                    </div>
                  );
                }

                // Photo slice: positions the full portrait seamlessly across the 4x4 grid
                return (
                  <div
                    key={key}
                    className="overflow-hidden rounded-[2px] bg-nav"
                    style={{
                      backgroundImage: `url(${portraitUrl})`,
                      backgroundSize: "400% auto",
                      backgroundPosition: `${(col / 3) * 100}% ${(row / 3) * 58}%`,
                      backgroundRepeat: "no-repeat",
                    }}
                  />
                );
              })}
            </div>
          </motion.div>

          {/* RIGHT: Staggered Editorial Headline + 2-Column Copy + CTA */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.8, delay: 0.1, ease: easeVestra }}
            className="flex flex-col lg:col-span-7 lg:pl-4"
          >
            <span className="mb-3 text-[11px] font-medium tracking-[0.18em] text-muted uppercase">
              About VESTRA
            </span>

            <h2 className="m-0 font-sans text-[44px] leading-[0.96] font-normal tracking-[-0.03em] text-ink uppercase sm:text-[60px] md:text-[72px] xl:text-[82px]">
              <span className="block lg:-ml-10">Modern</span>
              <span className="block sm:pl-10 md:pl-16">Outerwear</span>
            </h2>

            {/* Two-column editorial copy */}
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-10 md:mt-12 md:pl-10">
              <p className="m-0 text-[18px] leading-[1.35] font-medium tracking-[-0.015em] text-ink sm:text-[20px]">
                Engineered menswear designed for quiet confidence and changing weather.
              </p>

              <div className="flex flex-col items-start gap-3">
                <p className="m-0 text-[12.5px] leading-[1.65] text-muted">
                  Born in overcast studio light, VESTRA pairs heavyweight European fabrics with
                  clean architectural tailoring — creating timeless coats, knitwear, and everyday
                  layers built to last for years.
                </p>
                <a
                  href="#gallery"
                  className="text-[12px] font-medium text-ink underline underline-offset-4 transition-opacity duration-300 hover:opacity-65"
                >
                  Read More
                </a>
              </div>
            </div>

            {/* Primary CTA */}
            <div className="mt-8 md:mt-10 md:pl-10">
              <Link
                href="/product"
                className="btn-primary inline-flex items-center justify-center rounded-[4px] bg-ink px-8 py-4 text-[11px] font-medium tracking-[0.14em] text-white uppercase"
              >
                Explore Collection
              </Link>
            </div>
          </motion.div>
        </div>

        {/* Bottom-left offset geometric box with RIGHT arrow (→) */}
        <div className="mt-14 md:mt-16">
          <Link
            href="/product"
            aria-label="Explore VESTRA collection"
            className="group relative inline-block h-16 w-16"
          >
            {/* Offset light surface square */}
            <span
              aria-hidden="true"
              className="absolute top-2 -left-2 h-16 w-16 bg-white transition-transform duration-400 ease-vestra group-hover:translate-x-1 group-hover:-translate-y-1"
            />
            {/* Crisp ink-bordered frame with right arrow */}
            <span className="relative z-10 grid h-16 w-16 place-items-center border-[1.5px] border-ink text-ink transition-colors duration-300 ease-vestra group-hover:bg-ink group-hover:text-white">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="transition-transform duration-300 ease-vestra group-hover:translate-x-1"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
