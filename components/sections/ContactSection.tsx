"use client";

import { useState, type FormEvent, type MouseEvent } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import SectionHeader from "@/components/ui/SectionHeader";
import { easeVestra } from "@/lib/motion";

const TOPICS = ["Sizing & Fit", "Order Status", "Private Fitting", "Press"] as const;

export default function ContactSection() {
  const reduced = !!useReducedMotion();

  const [topic, setTopic] = useState<(typeof TOPICS)[number]>("Sizing & Fit");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Restrained, tactile ±4° 3D tilt on the Atelier Dispatch card
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const sx = useSpring(mx, { stiffness: 140, damping: 24 });
  const sy = useSpring(my, { stiffness: 140, damping: 24 });
  const rotateX = useTransform(sy, [0, 1], [4, -4]);
  const rotateY = useTransform(sx, [0, 1], [-4, 4]);

  const onCardMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width);
    my.set((e.clientY - r.top) / r.height);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  const resetForm = () => {
    setSubmitted(false);
    setName("");
    setEmail("");
    setMessage("");
  };

  return (
    <section
      id="contact"
      aria-label="Contact VESTRA"
      className="w-full bg-bg py-20 text-ink md:py-28"
    >
      <SectionHeader
        eyebrow="Contact"
        title="Studio Correspondence."
        subtitle="Private appointments, garment measurements, or press inquiries — write directly to our atelier."
        className="pb-12 md:pb-16"
      />

      <div className="container-vestra">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: Subtle 3D Atelier Dispatch Card */}
          <div style={{ perspective: 1100 }} className="lg:col-span-5">
            <motion.div
              onMouseMove={onCardMove}
              onMouseLeave={() => {
                mx.set(0.5);
                my.set(0.5);
              }}
              style={reduced ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
              className="relative flex h-full min-h-[420px] flex-col justify-between overflow-hidden rounded-[12px] bg-ink p-8 text-white shadow-[0_26px_54px_-28px_rgba(24,34,45,0.46)] sm:p-10"
            >
              {/* Quiet rotating architectural meridian ring */}
              <motion.svg
                aria-hidden="true"
                width="240"
                height="240"
                viewBox="0 0 240 240"
                fill="none"
                animate={reduced ? undefined : { rotate: 360 }}
                transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
                className="pointer-events-none absolute -right-16 -bottom-16 opacity-20"
              >
                <circle cx="120" cy="120" r="112" stroke="#DEE4E8" strokeWidth="1" strokeDasharray="4 6" />
                <circle cx="120" cy="120" r="76" stroke="#DEE4E8" strokeWidth="1" />
                <line x1="120" y1="8" x2="120" y2="232" stroke="#DEE4E8" strokeWidth="0.75" />
                <line x1="8" y1="120" x2="232" y2="120" stroke="#DEE4E8" strokeWidth="0.75" />
              </motion.svg>

              <div
                style={reduced ? undefined : { transform: "translateZ(20px)" }}
                className="relative z-10 flex items-center justify-between"
              >
                <span className="font-wordmark text-sm tracking-[0.06em] text-white">VESTRA</span>
                <span className="text-[10px] font-medium tracking-[0.16em] text-bg/65 uppercase tabular-nums">
                  40.7233° N · 74.0005° W
                </span>
              </div>

              <div
                style={reduced ? undefined : { transform: "translateZ(30px)" }}
                className="relative z-10 my-10 flex flex-col gap-6"
              >
                <div>
                  <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-bg/50 uppercase">
                    Atelier
                  </p>
                  <p className="mt-1.5 mb-0 text-[15px] leading-relaxed text-white">
                    5567 Mercer Ave, Suite 4B
                    <br />
                    New York, NY 10013
                  </p>
                </div>

                <div>
                  <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-bg/50 uppercase">
                    Correspondence
                  </p>
                  <a
                    href="mailto:studio@vestra.wear"
                    className="mt-1.5 inline-block text-[15px] text-white underline-offset-4 hover:underline"
                  >
                    studio@vestra.wear
                  </a>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-bg/50 uppercase">
                      Telephone
                    </p>
                    <p className="mt-1.5 mb-0 text-sm text-white/90 tabular-nums">
                      +1 (212) 555-0194
                    </p>
                  </div>
                  <div>
                    <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-bg/50 uppercase">
                      Studio Hours
                    </p>
                    <p className="mt-1.5 mb-0 text-sm text-white/90 tabular-nums">
                      09:00 – 21:00
                    </p>
                  </div>
                </div>
              </div>

              <p
                style={reduced ? undefined : { transform: "translateZ(16px)" }}
                className="relative z-10 m-0 border-t border-white/12 pt-5 text-xs text-bg/65"
              >
                Private fittings by appointment, Tuesday to Saturday.
              </p>
            </motion.div>
          </div>

          {/* RIGHT: 3D Flip Correspondence Sheet (front = form, back = sealed confirmation) */}
          <div style={{ perspective: 1400 }} className="lg:col-span-7">
            <motion.div
              animate={{ rotateY: submitted ? 180 : 0 }}
              transition={{ duration: reduced ? 0.01 : 0.75, ease: easeVestra }}
              style={{ transformStyle: "preserve-3d" }}
              className="relative h-full min-h-[460px]"
            >
              {/* FRONT FACE: Minimalist underline form */}
              <div
                style={{ backfaceVisibility: "hidden" }}
                className="flex h-full flex-col justify-between rounded-[12px] border border-border bg-nav p-8 shadow-[0_20px_48px_-28px_rgba(24,34,45,0.16)] sm:p-10"
              >
                <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-7">
                  {/* Sliding pill topic selector */}
                  <div>
                    <span className="block text-[10.5px] font-medium tracking-[0.16em] text-muted uppercase">
                      Subject
                    </span>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {TOPICS.map((t) => {
                        const active = topic === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTopic(t)}
                            aria-pressed={active}
                            className={`relative cursor-pointer rounded-full px-4 py-2 text-xs font-medium transition-colors duration-300 ${
                              active ? "text-white" : "text-ink/75 hover:text-ink"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="contact-topic-pill"
                                transition={{ duration: 0.4, ease: easeVestra }}
                                className="absolute inset-0 rounded-full bg-ink"
                              />
                            )}
                            <span className="relative z-10">{t}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Minimalist underline inputs */}
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="group relative">
                      <label
                        htmlFor="contact-name"
                        className="block text-[10.5px] font-medium tracking-[0.16em] text-muted uppercase"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Mercer"
                        className="mt-1.5 w-full border-b border-ink/15 bg-transparent py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-ink focus:outline-none"
                      />
                    </div>

                    <div className="group relative">
                      <label
                        htmlFor="contact-email"
                        className="block text-[10.5px] font-medium tracking-[0.16em] text-muted uppercase"
                      >
                        Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="alex@example.com"
                        className="mt-1.5 w-full border-b border-ink/15 bg-transparent py-2.5 text-sm text-ink placeholder:text-muted/50 focus:border-ink focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex-1">
                    <label
                      htmlFor="contact-msg"
                      className="block text-[10.5px] font-medium tracking-[0.16em] text-muted uppercase"
                    >
                      Note
                    </label>
                    <textarea
                      id="contact-msg"
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share your sizing question, piece of interest, or preferred appointment date..."
                      className="mt-1.5 w-full resize-none border-b border-ink/15 bg-transparent py-2.5 text-sm leading-relaxed text-ink placeholder:text-muted/50 focus:border-ink focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <span className="text-[11.5px] text-muted">
                      Replies within 2 studio hours.
                    </span>
                    <button
                      type="submit"
                      className="btn-primary inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-full bg-ink px-8 text-xs font-medium tracking-[0.08em] text-white uppercase"
                    >
                      <span>Send Dispatch</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* BACK FACE: Sealed confirmation revealed by 3D flip */}
              <div
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                }}
                aria-hidden={!submitted}
                className="absolute inset-0 flex flex-col items-start justify-between rounded-[12px] border border-border bg-white p-8 shadow-[0_20px_48px_-28px_rgba(24,34,45,0.18)] sm:p-10"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="font-wordmark text-xs tracking-[0.06em] text-ink">VESTRA</span>
                  <span className="rounded-full bg-nav px-3 py-1 text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
                    Dispatch Confirmed
                  </span>
                </div>

                <div className="my-8">
                  <h3 className="m-0 text-3xl font-normal tracking-[-0.025em] text-ink">
                    Note received, {name || "friend"}.
                  </h3>
                  <p className="mt-3 mb-0 max-w-[42ch] text-sm leading-relaxed text-muted">
                    Your inquiry regarding <strong className="font-medium text-ink">{topic}</strong>{" "}
                    has been routed to our New York atelier. We will reply to{" "}
                    <span className="text-ink">{email}</span> shortly.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={resetForm}
                  className="btn-primary cursor-pointer rounded-full border border-ink/20 bg-nav px-6 py-2.5 text-xs font-medium tracking-[0.08em] text-ink uppercase transition-colors hover:border-ink hover:bg-ink hover:text-white"
                >
                  Write another note
                </button>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
