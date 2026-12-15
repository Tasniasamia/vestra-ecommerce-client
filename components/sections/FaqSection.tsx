"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import SectionHeader from "@/components/ui/SectionHeader";
import { useFaqs } from "@/hooks/api/use-i18n";
import { easeVestra } from "@/lib/motion";

export default function FaqSection() {
  const reduced = !!useReducedMotion();
  const { localize } = usePreferences();
  const { data: faqData, isLoading } = useFaqs({ active_only: true, limit: 20 });
  const [active, setActive] = useState(0);

  const items = (faqData?.faqs ?? []).map((f) => ({
    tag: f.category || "General",
    q: localize(f.question),
    a: localize(f.answer),
  }));

  if (isLoading || items.length === 0) return null;

  const safeActive = active < items.length ? active : 0;
  const current = items[safeActive];
  const nextOne = items[(safeActive + 1) % items.length];
  const nextTwo = items[(safeActive + 2) % items.length];

  return (
    <section
      id="faq"
      aria-label="Frequently Asked Questions"
      className="w-full bg-bg pt-20 text-ink md:pt-28"
    >
      <SectionHeader
        eyebrow="FAQ"
        title="Common Questions."
        subtitle="Select a topic to inspect sizing, fabric care, shipping, and archive edition details."
        className="pb-12 md:pb-16"
      />

      <div className="container-vestra">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          {/* LEFT: Clean Editorial Question Index with sliding ink bar */}
          <div className="flex flex-col border-t border-border lg:col-span-6">
            {items.map((item, i) => {
              const isActive = i === safeActive;
              return (
                <div key={item.q} className="border-b border-border">
                  <button
                    type="button"
                    aria-expanded={isActive}
                    onClick={() => setActive(i)}
                    className="group relative flex w-full cursor-pointer items-center justify-between gap-4 py-5 pl-4 text-left transition-colors duration-300"
                  >
                    {/* Sliding active ink indicator */}
                    {isActive && (
                      <motion.span
                        layoutId="faq-active-bar"
                        transition={{ duration: 0.45, ease: easeVestra }}
                        aria-hidden="true"
                        className="absolute top-3 bottom-3 left-0 w-[2px] rounded-full bg-ink"
                      />
                    )}

                    <span className="flex items-baseline gap-4">
                      <span
                        className={`text-[11px] font-medium tracking-[0.14em] tabular-nums transition-colors duration-300 ${
                          isActive ? "text-ink" : "text-muted"
                        }`}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`text-[15px] tracking-[-0.01em] transition-all duration-350 ease-vestra sm:text-[16px] ${
                          isActive
                            ? "translate-x-1 font-medium text-ink"
                            : "font-normal text-ink/70 group-hover:translate-x-1 group-hover:text-ink"
                        }`}
                      >
                        {item.q}
                      </span>
                    </span>

                    <span
                      aria-hidden="true"
                      className={`text-xs transition-all duration-300 ${
                        isActive
                          ? "translate-x-0 text-ink opacity-100"
                          : "-translate-x-1 text-muted opacity-0 group-hover:translate-x-0 group-hover:opacity-70"
                      }`}
                    >
                      →
                    </span>
                  </button>

                  {/* Mobile inline answer (hidden on lg+ where 3D deck is shown) */}
                  <AnimatePresence initial={false}>
                    {isActive && (
                      <motion.div
                        initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: easeVestra }}
                        className="overflow-hidden lg:hidden"
                      >
                        <p className="m-0 pb-5 pl-11 text-[13.5px] leading-[1.65] text-muted">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* RIGHT (Desktop): 3D Layered Answer Deck */}
          <div
            className="relative hidden min-h-[380px] items-center lg:col-span-6 lg:flex"
            style={{ perspective: 1200 }}
          >
            {/* Back-most card (depth layer 2) */}
            <div
              aria-hidden="true"
              style={{
                transform: "translate3d(0, 34px, -70px) scale(0.92)",
              }}
              className="pointer-events-none absolute inset-x-0 top-0 flex min-h-[330px] flex-col justify-between rounded-[12px] border border-border bg-nav/65 p-9 opacity-55"
            >
              <span className="text-[10px] tracking-[0.18em] text-muted uppercase">
                {nextTwo.tag}
              </span>
            </div>

            {/* Middle card (depth layer 1) */}
            <div
              aria-hidden="true"
              style={{
                transform: "translate3d(0, 17px, -35px) scale(0.96)",
              }}
              className="pointer-events-none absolute inset-x-0 top-0 flex min-h-[330px] flex-col justify-between rounded-[12px] border border-border bg-nav p-9 opacity-85 shadow-[0_14px_30px_-20px_rgba(24,34,45,0.16)]"
            >
              <span className="text-[10px] tracking-[0.18em] text-muted uppercase">
                {nextOne.tag}
              </span>
            </div>

            {/* Front active 3D card */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.article
                key={safeActive}
                initial={
                  reduced
                    ? { opacity: 0 }
                    : { opacity: 0, y: 18, rotateX: -8, scale: 0.97 }
                }
                animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                exit={
                  reduced
                    ? { opacity: 0 }
                    : { opacity: 0, y: -14, rotateX: 6, scale: 0.98 }
                }
                transition={{ duration: 0.45, ease: easeVestra }}
                style={{ transformOrigin: "50% 80%" }}
                className="relative z-10 flex min-h-[330px] w-full flex-col justify-between rounded-[12px] border border-border bg-white p-9 shadow-[0_28px_60px_-30px_rgba(24,34,45,0.22)]"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="rounded-full bg-nav px-3 py-1 text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
                    {current.tag}
                  </span>
                  <span className="text-xs font-medium tracking-[0.14em] text-muted tabular-nums">
                    {String(safeActive + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
                  </span>
                </div>

                <div className="my-7">
                  <h3 className="m-0 text-[22px] leading-snug font-normal tracking-[-0.02em] text-ink">
                    {current.q}
                  </h3>
                  <p className="mt-4 mb-0 text-[14.5px] leading-[1.7] text-muted">
                    {current.a}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-5">
                  <a
                    href="#contact"
                    className="text-xs font-medium text-muted underline underline-offset-4 transition-colors hover:text-ink"
                  >
                    Ask our atelier
                  </a>
                  <button
                    type="button"
                    onClick={() => setActive((a) => (a + 1) % items.length)}
                    className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium tracking-[0.06em] text-ink uppercase transition-opacity hover:opacity-65"
                  >
                    <span>Next note</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
