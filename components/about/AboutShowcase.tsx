"use client";

/* eslint-disable @next/next/no-img-element -- existing remote Hero studio looks & pieces */

import { motion, useReducedMotion } from "framer-motion";
import { LOOKS, PRODUCTS } from "@/components/hero/data";
import { easeVestra } from "@/lib/motion";

const FLOATING_CARDS = [
  {
    src: PRODUCTS[0].image,
    alt: "VESTRA archival runner",
    isLook: false,
    className:
      "top-8 left-[14%] hidden h-28 w-44 md:flex lg:top-10 lg:left-[18%] lg:h-32 lg:w-52",
    delay: 0.1,
  },
  {
    src: LOOKS[2].src1080,
    alt: "VESTRA olive knitwear look",
    isLook: true,
    className:
      "top-10 right-[4%] hidden h-44 w-56 md:flex lg:top-12 lg:right-[5%] lg:h-48 lg:w-64",
    delay: 0.18,
  },
  {
    src: LOOKS[0].src1080,
    alt: "VESTRA charcoal outerwear look",
    isLook: true,
    className:
      "top-[38%] left-[3%] hidden h-52 w-48 md:flex lg:left-[4%] lg:h-60 lg:w-56",
    delay: 0.24,
  },
  {
    src: LOOKS[4].src1080,
    alt: "VESTRA layered winter look",
    isLook: true,
    className:
      "right-[4%] bottom-10 hidden h-52 w-44 md:flex lg:right-[6%] lg:bottom-12 lg:h-60 lg:w-52",
    delay: 0.3,
  },
  {
    src: PRODUCTS[4].image,
    alt: "VESTRA heavyweight obsidian hoodie",
    isLook: false,
    className:
      "bottom-6 left-[8%] hidden h-32 w-48 lg:flex",
    delay: 0.36,
  },
];

/**
 * Editorial About showcase modeled on the centered-display + surrounding
 * floating-frames reference, strictly using VESTRA colors & fonts.
 */
export default function AboutShowcase() {
  const reduced = !!useReducedMotion();

  return (
    <section
      aria-label="About VESTRA Showcase"
      className="w-full bg-bg pt-16 text-ink md:pt-24"
    >
      <div className="container-vestra">
        <div className="relative flex min-h-[600px] w-full flex-col items-center justify-center overflow-hidden rounded-[12px] bg-ink px-6 py-20 text-center text-white sm:min-h-[680px] sm:px-10 md:min-h-[760px] md:py-28">
          {/* Surrounding floating studio image frames (desktop/tablet) */}
          {FLOATING_CARDS.map((card, idx) => (
            <motion.div
              key={card.alt}
              initial={reduced ? false : { opacity: 0, y: 20, scale: 0.94 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.75, delay: card.delay, ease: easeVestra }}
              className={`pointer-events-none absolute z-0 items-center justify-center overflow-hidden rounded-[10px] border border-white/10 bg-nav p-3 shadow-[0_20px_48px_-20px_rgba(0,0,0,0.45)] ${
                card.isLook ? "items-end pb-0" : ""
              } ${card.className}`}
            >
              <motion.img
                src={card.src}
                alt={card.alt}
                loading="lazy"
                decoding="async"
                draggable={false}
                animate={
                  reduced
                    ? undefined
                    : { y: idx % 2 === 0 ? [0, -6, 0] : [0, 6, 0] }
                }
                transition={{
                  duration: 6 + idx * 0.8,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className={`h-full w-full object-contain ${
                  card.isLook ? "object-bottom" : "object-center"
                }`}
              />
            </motion.div>
          ))}

          {/* Centered brand emblem + bold stacked display headline + copy + CTA */}
          <div className="relative z-10 flex max-w-[740px] flex-col items-center">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, ease: easeVestra }}
              className="mb-6 inline-flex items-center gap-3 rounded-full border border-white/15 bg-white/8 px-4 py-2 backdrop-blur-sm"
            >
              <span className="font-wordmark text-xs tracking-[0.08em] text-white">VESTRA</span>
              <span className="h-3 w-px bg-white/25" aria-hidden="true" />
              <span className="text-[10px] font-medium tracking-[0.18em] text-bg/80 uppercase">
                Outerwear House
              </span>
            </motion.div>

            <motion.h2
              initial={reduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.75, delay: 0.08, ease: easeVestra }}
              className="font-wordmark m-0 text-[34px] leading-[0.98] tracking-[0.01em] text-white uppercase sm:text-[52px] md:text-[64px] lg:text-[74px]"
            >
              Crafted With
              <br />
              Quiet Precision
              <br />
              For Every Season
            </motion.h2>

            <motion.p
              initial={reduced ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, delay: 0.16, ease: easeVestra }}
              className="mt-7 mb-0 max-w-[46ch] text-[13.5px] leading-[1.68] text-bg/75 sm:text-[14.5px]"
            >
              Dedicated to elevating modern menswear outerwear through architectural proportion,
              heavyweight European fabrics, and understated studio craftsmanship built to endure.
            </motion.p>

            <motion.div
              initial={reduced ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.65, delay: 0.24, ease: easeVestra }}
              className="mt-8"
            >
              <a
                href="#faq"
                className="inline-flex h-11 items-center gap-2.5 rounded-[8px] border border-white/25 bg-white/5 px-6 text-[11px] font-medium tracking-[0.16em] text-white uppercase transition-colors duration-300 ease-vestra hover:border-white hover:bg-white hover:text-ink"
              >
                <span>View More</span>
                <span aria-hidden="true">↓</span>
              </a>
            </motion.div>

            {/* Compact mobile strip of existing images (shown only below md) */}
            <div className="mt-10 grid w-full grid-cols-3 gap-3 md:hidden">
              {[LOOKS[0].src640, LOOKS[2].src640, LOOKS[4].src640].map((src, i) => (
                <div
                  key={src}
                  className="flex aspect-[3/4] items-end justify-center overflow-hidden rounded-[8px] bg-nav px-2 pt-3"
                >
                  <img
                    src={src}
                    alt={`VESTRA look ${i + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain object-bottom"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
