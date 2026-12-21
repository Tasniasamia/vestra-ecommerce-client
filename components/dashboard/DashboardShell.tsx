"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import {
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingBag,
  Store,
  User as UserIcon,
  Wallet,
} from "lucide-react";
import { useLogout, useMe } from "@/hooks/api/use-auth";
import { cn } from "@/lib/utils";

interface NavItemConfig {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}

const USER_NAV: NavItemConfig[] = [
  { label: "Dashboard", href: "/user", icon: LayoutDashboard, exact: true },
  { label: "My Orders", href: "/user/orders", icon: Package },
  { label: "Payments", href: "/user/payment", icon: Wallet },
  { label: "Profile", href: "/user/profile", icon: UserIcon },
  { label: "Collections", href: "/product", icon: ShoppingBag },
  { label: "Help Info", href: "/faq", icon: HelpCircle },
];

const ADMIN_NAV: NavItemConfig[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Profile", href: "/admin/profile", icon: UserIcon },
  { label: "Storefront", href: "/product", icon: Store },
];

const subscribeToClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function getInitials(name?: string) {
  if (!name) return "V";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function DashboardShell({
  variant,
  title,
  subtitle,
  children,
}: {
  variant: "user" | "admin";
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isLoading } = useMe();
  const logoutMutation = useLogout();
  // Auth lives in localStorage, so `useMe` is disabled during SSR; keep the identity header
  // identical between the server HTML and the first client render to avoid hydration mismatches.
  const isClient = useSyncExternalStore(subscribeToClient, getClientSnapshot, getServerSnapshot);
  const showSkeleton = !isClient || isLoading;

  const user = data?.user;
  const navItems = variant === "admin" ? ADMIN_NAV : USER_NAV;

  const isNavActive = (item: NavItemConfig) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        router.push("/login");
      },
    });
  };

  return (
    <section className="container-vestra py-8 md:py-12">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
        {/* Left Sidebar */}
        <aside className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-[0_12px_36px_rgba(24,34,45,0.05)]">
          {/* User Identity Header */}
          <div className="flex items-center gap-3.5 border-b border-border bg-nav/80 px-5 py-5">
            {user?.avatar_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={user.avatar_url}
                alt={user.full_name}
                className="size-11 shrink-0 rounded-full border border-ink/15 object-cover"
              />
            ) : (
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold tracking-wider text-white">
                {getInitials(user?.full_name)}
              </div>
            )}

            <div className="min-w-0 flex-1">
              {showSkeleton ? (
                <div className="space-y-1.5">
                  <div className="h-3.5 w-24 animate-pulse rounded bg-ink/10" />
                  <div className="h-3 w-32 animate-pulse rounded bg-ink/10" />
                </div>
              ) : (
                <>
                  <p className="truncate text-sm font-medium text-ink">
                    {user?.full_name ?? "Member"}
                  </p>
                  <p className="truncate text-xs text-muted">{user?.email ?? ""}</p>
                </>
              )}
            </div>
          </div>

          {/* Navigation Links */}
          <nav aria-label="Dashboard navigation" className="p-3">
            <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <li key={item.href} className="shrink-0">
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm transition-colors duration-200",
                        active
                          ? "bg-ink font-medium text-white shadow-xs"
                          : "font-normal text-ink/80 hover:bg-nav hover:text-ink",
                      )}
                    >
                      <Icon className={cn("size-4", active ? "text-white" : "text-muted")} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 border-t border-border pt-3">
              <button
                type="button"
                onClick={handleLogout}
                disabled={logoutMutation.isPending}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
              >
                <LogOut className="size-4" />
                {logoutMutation.isPending ? "Signing out..." : "Sign Out"}
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Workspace Panel */}
        <div className="min-w-0 rounded-xl border border-ink/10 bg-white p-6 shadow-[0_12px_36px_rgba(24,34,45,0.05)] sm:p-8">
          <div className="mb-6 border-b border-border pb-5">
            <p className="text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
              {variant === "admin" ? "VESTRA ATELIER · ADMIN" : "VESTRA ACCOUNT"}
            </p>
            <h1 className="mt-1.5 text-[1.6rem] font-medium tracking-[-0.025em] text-ink">
              {title}
            </h1>
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>

          {children}
        </div>
      </div>
    </section>
  );
}
