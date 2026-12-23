"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type SVGProps } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LayoutDashboard, LogIn, LogOut, Package, User as UserIcon } from "lucide-react";
import { PreferenceSwitchers } from "@/components/i18n/PreferenceSwitchers";
import { useT } from "@/components/providers/PreferencesProvider";
import { useLogout, useMe } from "@/hooks/api/use-auth";
import { getRoleHomePath } from "@/lib/api/auth-cookies";
import { getStoredTokens, isRefreshTokenExpired, subscribeAuthChange } from "@/lib/api/token-storage";
import { useBag } from "@/lib/bag";
import { useCart } from "@/hooks/api/use-cart";
// import { getStoredTokens, isRefreshTokenExpired } from "@/lib/api/token-storage";
import { easeVestra } from "@/lib/motion";
import type { NavItem } from "@/types";

const NAV_LINKS: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Collections", href: "/product" },
  { label: "Faq", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

type IconProps = SVGProps<SVGSVGElement>;

const iconBase: IconProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
};

function SearchIcon(props: IconProps) {
  return (
    <svg {...iconBase} {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </svg>
  );
}

function AccountIcon(props: IconProps) {
  return (
    <svg {...iconBase} {...props}>
      <circle cx="12" cy="8.5" r="3.75" />
      <path d="M4.75 20c.9-3.5 3.8-5.5 7.25-5.5s6.35 2 7.25 5.5" />
    </svg>
  );
}

function BagIcon(props: IconProps) {
  return (
    <svg {...iconBase} {...props}>
      <path d="M5.5 8.5h13l-1 11.5h-11l-1-11.5Z" />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
    </svg>
  );
}

const iconButton =
  "relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors duration-300 ease-vestra hover:bg-ink/[0.05]";

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      aria-label="VESTRA — home"
      className="font-wordmark text-[1.3rem] leading-none tracking-[0.04em] text-ink md:text-[1.45rem]"
    >
      VESTRA
    </Link>
  );
}

function MenuToggle({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls="mobile-menu"
      aria-label={open ? "Close menu" : "Open menu"}
      className={`${iconButton} -ml-2 lg:hidden`}
    >
      <span className="relative block h-3 w-5" aria-hidden="true">
        <span
          className={`absolute left-0 h-[1.5px] w-5 bg-current transition-all duration-300 ease-vestra ${
            open ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0"
          }`}
        />
        <span
          className={`absolute left-0 h-[1.5px] w-5 bg-current transition-all duration-300 ease-vestra ${
            open ? "top-1/2 -translate-y-1/2 -rotate-45" : "top-full -translate-y-full"
          }`}
        />
      </span>
    </button>
  );
}

interface NavbarProps {
  bagCount?: number;
}

export default function Navbar({ bagCount }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useT();
  const bag = useBag();
  const loggedIn = Boolean(getStoredTokens() && !isRefreshTokenExpired());
  const { data: apiCart } = useCart(loggedIn);
  // Badge shows distinct products (cart lines), not the summed quantity.
  const apiCount = apiCart?.items?.length ?? 0;
  const count = bagCount ?? (loggedIn ? apiCount : bag.entries.length);

  const [open, setOpen] = useState(false);
  // Keyed by pathname so the account dropdown closes automatically on route changes.
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const menuOpen = menuOpenPath === pathname;
  const setMenuOpen = (next: boolean) => setMenuOpenPath(next ? pathname : null);
  const [scrolled, setScrolled] = useState(false);
  const [hasTokens, setHasTokens] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncAuth = () => {
      setHasTokens(Boolean(getStoredTokens() && !isRefreshTokenExpired()));
    };
    syncAuth();
    return subscribeAuthChange(syncAuth);
  }, []);

  const { data: meData } = useMe(hasTokens);
  const logoutMutation = useLogout();
  const user = hasTokens ? meData?.user : undefined;
  const isAuthenticated = Boolean(user);

  const dashboardHref = getRoleHomePath(user?.role);
  const profileHref =
    user?.role === "admin"
      ? "/admin/profile"
      : user?.role === "employee"
        ? "/employee/profile"
        : "/user/profile";
  const ordersHref = user?.role === "customer" ? "/user/orders" : null;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close account dropdown on outside click or Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpenPath(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpenPath(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 64rem)");
    const onChange = (e: MediaQueryListEvent) => e.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const close = () => setOpen(false);
  const bagLabel =
    count > 0
      ? `Open cart, ${count} product${count === 1 ? "" : "s"}`
      : "Open cart";

  const handleSignOut = () => {
    setMenuOpen(false);
    setOpen(false);
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        router.push("/login");
      },
    });
  };

  return (
    <header
      data-site-header=""
      className={`sticky top-0 z-40 border-b bg-nav text-ink transition-[border-color] duration-300 ease-vestra ${
        scrolled || open ? "border-border" : "border-transparent"
      }`}
    >
      <nav
        aria-label="Primary"
        className="container-vestra flex h-16 items-center justify-between md:h-[72px] lg:grid lg:grid-cols-[1fr_auto_1fr]"
      >
        {/* Left: menu toggle (mobile) + logo */}
        <div className="flex items-center gap-2">
          <MenuToggle open={open} onClick={() => setOpen((v) => !v)} />
          <Logo onClick={close} />
        </div>

        {/* Center: links (desktop) */}
        <ul className="hidden items-center gap-9 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`group relative py-2 text-[0.875rem] tracking-[-0.005em] transition-colors duration-300 ease-vestra ${
                    active ? "font-medium text-ink" : "font-normal text-muted hover:text-ink"
                  }`}
                >
                  {t(link.label)}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-left bg-ink transition-transform duration-400 ease-vestra ${
                      active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Right: actions */}
        <div className="flex items-center justify-end gap-1 sm:gap-1.5">
          <div className="hidden md:block">
            <PreferenceSwitchers compact />
          </div>
          <button type="button" aria-label="Search" className={iconButton}>
            <SearchIcon />
          </button>

          {/* Auth Icon / Account Dropdown */}
          {isAuthenticated && user ? (
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Account menu"
                className={`${iconButton} cursor-pointer`}
              >
                {user.avatar_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={user.avatar_url}
                    alt={user.full_name}
                    className="h-7 w-7 rounded-full border border-ink/15 object-cover"
                  />
                ) : (
                  <AccountIcon />
                )}
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: easeVestra }}
                    className="absolute right-0 mt-2 w-60 origin-top-right overflow-hidden rounded-lg border border-ink/10 bg-white shadow-[0_16px_44px_rgba(24,34,45,0.12)]"
                  >
                    <div className="border-b border-border bg-nav/60 px-4 py-3">
                      <p className="truncate text-sm font-medium text-ink">{user.full_name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>

                    <div className="p-1.5">
                      <Link
                        href={dashboardHref}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink transition-colors hover:bg-nav"
                      >
                        <LayoutDashboard className="size-4 text-muted" />
                        {t("Dashboard")}
                      </Link>
                      {ordersHref && (
                        <Link
                          href={ordersHref}
                          role="menuitem"
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink transition-colors hover:bg-nav"
                        >
                          <Package className="size-4 text-muted" />
                          {t("My Orders")}
                        </Link>
                      )}
                      <Link
                        href={profileHref}
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink transition-colors hover:bg-nav"
                      >
                        <UserIcon className="size-4 text-muted" />
                        {t("Profile")}
                      </Link>
                    </div>

                    <div className="border-t border-border p-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        disabled={logoutMutation.isPending}
                        className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                      >
                        <LogOut className="size-4" />
                        {logoutMutation.isPending ? "Signing out..." : t("Sign Out")}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              href="/login"
              aria-label="Sign in"
              title="Sign in"
              className={`${iconButton} cursor-pointer`}
            >
              <LogIn className="size-[19px]" strokeWidth={1.75} />
            </Link>
          )}

          <Link
            href="/cart"
            id="open-bag"
            aria-label={bagLabel}
            title="Cart"
            className={`${iconButton} -mr-2 cursor-pointer`}
          >
            <BagIcon />
            {count > 0 && (
              <span
                data-cart-count=""
                aria-hidden="true"
                className="absolute top-1.5 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[0.625rem] leading-none font-medium text-white tabular-nums"
              >
                {count > 9 ? "9+" : count}
              </span>
            )}
          </Link>
        </div>
      </nav>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            key="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.45, ease: easeVestra }}
            className="overflow-hidden border-t border-border bg-nav lg:hidden"
          >
            <div className="container-vestra flex min-h-[calc(100dvh-4rem)] flex-col justify-between gap-10 pt-8 pb-10 md:min-h-[calc(100dvh-72px)]">
              <motion.ul
                initial="hidden"
                animate="visible"
                variants={{ visible: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}
                className="flex flex-col"
              >
                {NAV_LINKS.map((link) => (
                  <motion.li
                    key={link.href}
                    variants={{
                      hidden: { opacity: 0, y: 8 },
                      visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: easeVestra } },
                    }}
                    className="border-b border-border"
                  >
                    <Link
                      href={link.href}
                      onClick={close}
                      className="flex items-center justify-between py-4 text-[1.75rem] font-normal tracking-[-0.02em] text-ink"
                    >
                      {t(link.label)}
                      <span aria-hidden="true" className="text-base text-muted">
                        →
                      </span>
                    </Link>
                  </motion.li>
                ))}
              </motion.ul>

              <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
                {isAuthenticated ? (
                  <div className="flex flex-wrap items-center gap-4">
                    <Link
                      href={dashboardHref}
                      onClick={close}
                      className="inline-flex items-center gap-1.5 font-medium text-ink"
                    >
                      <LayoutDashboard className="size-4" />
                      Dashboard
                    </Link>
                    {ordersHref && (
                      <Link
                        href={ordersHref}
                        onClick={close}
                        className="inline-flex items-center gap-1.5 font-medium text-ink"
                      >
                        <Package className="size-4" />
                        My Orders
                      </Link>
                    )}
                    <Link
                      href={profileHref}
                      onClick={close}
                      className="inline-flex items-center gap-1.5 font-medium text-ink"
                    >
                      <UserIcon className="size-4" />
                      Profile
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-red-600"
                    >
                      <LogOut className="size-4" />
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    onClick={close}
                    className="inline-flex items-center gap-2 font-medium text-ink"
                  >
                    <LogIn className="size-4" />
                    Sign In
                  </Link>
                )}
                <span>Technical outerwear</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
