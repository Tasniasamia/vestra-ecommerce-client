"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const MENU_LINKS = [
  { label: "About", href: "/about" },
  { label: "Gallery", href: "/#gallery" },
  { label: "Product", href: "/product" },
  { label: "Categories", href: "/#categories" },
];

const SHOP_LINKS = [
  { label: "Outerwear", href: "/product" },
  { label: "Knitwear", href: "/product" },
  { label: "Footwear", href: "/product" },
  { label: "Essentials", href: "/product" },
];

const SUPPORT_LINKS = [
  { label: "Contact", href: "/contact" },
  { label: "FAQ", href: "/faq" },
  { label: "Privacy", href: "/about" },
  { label: "Sizing", href: "/product" },
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
    setEmail("");
    window.setTimeout(() => setSent(false), 3000);
  };

  return (
    <footer className="w-full bg-ink text-white">
      <div className="container-vestra pt-20 pb-10 md:pt-24 md:pb-12">
        {/* Top multi-column footer grid */}
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-10">
          {/* LEFT: Editorial headline + email input + social circles */}
          <div className="flex flex-col justify-between gap-9 lg:col-span-5">
            <div>
              <h2 className="m-0 max-w-[14ch] text-3xl leading-[1.08] font-medium tracking-[-0.025em] text-white sm:text-4xl md:text-[42px]">
                Quiet Luxury Urban Outerwear Collection
              </h2>

              <form onSubmit={onSubmit} className="mt-8 flex max-w-sm items-center gap-3">
                <div className="flex-1">
                  <label htmlFor="footer-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="footer-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={sent ? "Thank you — subscribed" : "Send email to us"}
                    className="w-full border-b border-white/25 bg-transparent py-2.5 text-sm text-white placeholder:text-bg/45 focus:border-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Subscribe with email"
                  className="btn-primary grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white text-ink transition-transform duration-300 ease-vestra hover:scale-105"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>
              </form>
            </div>

            {/* Follow Us */}
            <div className="flex items-center gap-4">
              <span className="text-xs text-bg/55">Follow Us</span>
              <div className="flex items-center gap-2.5">
                {[
                  {
                    label: "Instagram",
                    path: (
                      <>
                        <rect x="4" y="4" width="16" height="16" rx="4" />
                        <circle cx="12" cy="12" r="3.5" />
                        <circle cx="17" cy="7" r="0.8" fill="currentColor" stroke="none" />
                      </>
                    ),
                  },
                  {
                    label: "X",
                    path: <path d="M5 5l14 14M19 5 5 19" />,
                  },
                  {
                    label: "YouTube",
                    path: (
                      <>
                        <rect x="3" y="6" width="18" height="12" rx="3" />
                        <path d="m10 9.5 5 2.5-5 2.5v-5Z" fill="currentColor" stroke="none" />
                      </>
                    ),
                  },
                ].map((s) => (
                  <a
                    key={s.label}
                    href="#about"
                    aria-label={s.label}
                    className="grid h-9 w-9 place-items-center rounded-full border border-white/20 text-white/80 transition-colors duration-300 ease-vestra hover:border-white hover:bg-white hover:text-ink"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {s.path}
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* MIDDLE: Location, Email, Call Us, Open Time */}
          <div className="flex flex-col gap-6 lg:col-span-3">
            <div>
              <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-bg/45 uppercase">
                Location
              </p>
              <p className="mt-1.5 mb-0 text-sm leading-relaxed text-white/90">
                5567 Mercer Ave,
                <br />
                New York, 10013
              </p>
            </div>

            <div>
              <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-bg/45 uppercase">
                Email
              </p>
              <a
                href="mailto:studio@vestra.wear"
                className="mt-1.5 inline-block text-sm text-white/90 transition-opacity hover:opacity-70"
              >
                studio@vestra.wear
              </a>
            </div>

            <div>
              <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-bg/45 uppercase">
                Call Us
              </p>
              <p className="mt-1.5 mb-0 text-sm text-white/90 tabular-nums">+1 (212) 555-0194</p>
            </div>

            <div>
              <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-bg/45 uppercase">
                Open Time
              </p>
              <p className="mt-1.5 mb-0 text-sm text-white/90 tabular-nums">09:00 - 21:00</p>
            </div>
          </div>

          {/* RIGHT: Menu, Shop & Support link columns */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-8 lg:col-span-4">
            <div>
              <p className="m-0 mb-3 text-[10px] font-medium tracking-[0.16em] text-bg/45 uppercase">
                Menu
              </p>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {MENU_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/80 transition-colors duration-250 hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="m-0 mb-3 text-[10px] font-medium tracking-[0.16em] text-bg/45 uppercase">
                Shop
              </p>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {SHOP_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/80 transition-colors duration-250 hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="m-0 mb-3 text-[10px] font-medium tracking-[0.16em] text-bg/45 uppercase">
                Support
              </p>
              <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                {SUPPORT_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/80 transition-colors duration-250 hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom legal & wordmark bar */}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-bg/50">
          <div className="flex items-center gap-6">
            <Link href="/#about" className="transition-colors hover:text-white">
              Terms &amp; Conditions
            </Link>
            <Link href="/#about" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
          </div>
          <span className="font-wordmark text-xs tracking-[0.06em] text-white/85">
            © 2026 VESTRA
          </span>
        </div>
      </div>
    </footer>
  );
}
