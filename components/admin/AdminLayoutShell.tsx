"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useMemo, type ReactNode } from "react";
import {
  Activity,
  ArrowLeftRight,
  BadgeDollarSign,
  Banknote,
  BookOpen,
  Boxes,
  Building2,
  CalendarDays,
  CalendarOff,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  CreditCard,
  Tag,
  FileText,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Languages,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trophy,
  User as UserIcon,
  UserCog,
  UserRoundCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { PreferenceSwitchers } from "@/components/i18n/PreferenceSwitchers";
import { ActivityHeartbeat } from "@/components/hrm/ActivityHeartbeat";
import { NotificationMenu } from "@/components/hrm/NotificationMenu";
import { useLogout, useMe } from "@/hooks/api/use-auth";
import { hasPermission, listPermittedEcommerceSections } from "@/lib/hrm-permissions";
import type { HrmModuleKey } from "@/lib/api/types";
import { cn } from "@/lib/utils";

interface SubNavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  permission?: HrmModuleKey;
}

interface NavGroupItem {
  id: string;
  label: string;
  icon: typeof LayoutDashboard;
  href?: string;
  exact?: boolean;
  permission?: HrmModuleKey;
  children?: SubNavItem[];
}

interface NavSection {
  title: string;
  items: NavGroupItem[];
}

/** HRM workspace links shared by admins and permission-granted employee staff. */
const HRM_WORKSPACE_ITEMS: NavGroupItem[] = [
  {
    id: "hrm-dashboard",
    label: "HRM Dashboard",
    href: "/admin/hrm",
    icon: LayoutDashboard,
    exact: true,
    permission: "hrm_dashboard",
  },
  {
    id: "hrm-employees",
    label: "Employees",
    href: "/admin/hrm/employees",
    icon: UserCog,
    permission: "hrm_employees",
  },
  {
    id: "hrm-departments",
    label: "Departments",
    href: "/admin/hrm/departments",
    icon: Building2,
    permission: "hrm_employees",
  },
  {
    id: "hrm-roles",
    label: "Roles & Permissions",
    href: "/admin/hrm/roles",
    icon: ShieldCheck,
    permission: "hrm_employees",
  },
  {
    id: "hrm-schedules",
    label: "Shifts & Schedules",
    href: "/admin/hrm/schedules",
    icon: CalendarDays,
    permission: "hrm_schedules",
  },
  {
    id: "hrm-attendance",
    label: "Attendance",
    href: "/admin/hrm/attendance",
    icon: Clock,
    permission: "hrm_attendance",
  },
  {
    id: "hrm-leave",
    label: "Leave & Holidays",
    href: "/admin/hrm/leave",
    icon: CalendarOff,
    permission: "hrm_leave",
  },
  {
    id: "hrm-shift-exchanges",
    label: "Shift Exchanges",
    href: "/admin/hrm/shift-exchanges",
    icon: ArrowLeftRight,
    permission: "hrm_shift_exchange",
  },
  {
    id: "hrm-payroll",
    label: "Payroll",
    href: "/admin/hrm/payroll",
    icon: BadgeDollarSign,
    permission: "hrm_payroll",
  },
  {
    id: "hrm-payouts",
    label: "Payouts",
    href: "/admin/hrm/payouts",
    icon: Banknote,
    permission: "hrm_payments",
  },
  {
    id: "hrm-performance",
    label: "Performance",
    href: "/admin/hrm/performance",
    icon: Trophy,
    permission: "hrm_performance",
  },
  {
    id: "hrm-activity",
    label: "Activity Log",
    href: "/admin/hrm/activity",
    icon: Activity,
    permission: "hrm_activity",
  },
];

const ADMIN_NAV_SECTIONS: NavSection[] = [
  {
    title: "Dashboard",
    items: [
      { id: "dashboard", label: "Dashboard", href: "/admin", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Catalog",
    items: [
      {
        id: "product-management",
        label: "Product Management",
        icon: Boxes,
        children: [
          { label: "Category", href: "/admin/categories", icon: Layers },
          { label: "Look", href: "/admin/looks", icon: Sparkles },
          { label: "Product", href: "/admin/products", icon: Package },
          { label: "Image Standards", href: "/admin/image-standards", icon: ShieldCheck },
        ],
      },
    ],
  },
  {
    title: "Sales",
    items: [
      { id: "orders", label: "Orders", href: "/admin/orders", icon: ShoppingBag },
      {
        id: "salesmen",
        label: "Salesman Management",
        href: "/admin/salesmen",
        icon: UserRoundCheck,
      },
      { id: "payments", label: "Payments", href: "/admin/payment", icon: Wallet },
      { id: "coupons", label: "Coupons", href: "/admin/coupons", icon: Tag },
      {
        id: "payment-methods",
        label: "Payment Methods",
        href: "/admin/payment-methods",
        icon: CreditCard,
      },
    ],
  },
  {
    title: "User & Team",
    items: [
      {
        id: "user-management",
        label: "User Management",
        icon: Users,
        children: [
          { label: "All Users", href: "/admin/users", icon: Users },
          {
            label: "Employees & HRM",
            href: "/admin/hrm/employees",
            icon: UserCog,
            permission: "hrm_employees",
          },
          {
            label: "Departments",
            href: "/admin/hrm/departments",
            icon: Building2,
            permission: "hrm_employees",
          },
        ],
      },
    ],
  },
  {
    title: "Human Resources",
    items: HRM_WORKSPACE_ITEMS.filter((item) => item.permission !== "hrm_employees"),
  },
  {
    title: "Content & Media",
    items: [
      {
        id: "content-management",
        label: "Content Management",
        icon: FileText,
        children: [
          { label: "Media Library", href: "/admin/media", icon: ImageIcon },
          { label: "Pages", href: "/admin/pages", icon: FileText },
          { label: "FAQs", href: "/admin/faqs", icon: HelpCircle },
          { label: "Contacts", href: "/admin/contacts", icon: Mail },
        ],
      },
    ],
  },
  {
    title: "System",
    items: [
      { id: "languages", label: "Languages", href: "/admin/languages", icon: Languages },
      { id: "translations", label: "Translations", href: "/admin/translations", icon: BookOpen },
      { id: "currencies", label: "Currencies", href: "/admin/currencies", icon: Coins },
      { id: "settings", label: "Site Settings", href: "/admin/settings", icon: Settings },
      { id: "profile", label: "My Profile", href: "/admin/profile", icon: UserIcon },
    ],
  },
];

const ECOMMERCE_SECTION_ICONS: Partial<Record<HrmModuleKey, typeof LayoutDashboard>> = {
  products: Package,
  categories: Layers,
  looks: Sparkles,
  orders: ShoppingBag,
  payment_methods: CreditCard,
  pages: FileText,
  site_settings: Settings,
  faqs: HelpCircle,
  contacts: Mail,
};

function getInitials(name?: string) {
  if (!name) return "AD";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

const DEFAULT_OPEN_GROUPS: Record<string, boolean> = {
  "product-management": true,
  "user-management": true,
  "content-management": false,
};

function isPathActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

const EMPLOYEE_PAGE_TITLES: Record<string, string> = {
  "/employee": "Employee Dashboard",
  "/employee/attendance": "Attendance",
  "/employee/schedule": "Schedule & Shift Exchange",
  "/employee/leave": "Leave & Holidays",
  "/employee/payslips": "Payslips",
  "/employee/performance": "Performance",
  "/employee/activity": "Activity Log",
  "/employee/notifications": "Notifications",
  "/employee/profile": "My Profile",
  "/shift-exchange/respond": "Shift Exchange Response",
};

function getPageTitle(pathname: string): string {
  if (pathname === "/admin") return "Dashboard";
  if (pathname === "/admin/employees") return "Employees & HRM";
  if (pathname === "/admin/hrm") return "HRM Dashboard";
  if (EMPLOYEE_PAGE_TITLES[pathname]) return EMPLOYEE_PAGE_TITLES[pathname];
  if (pathname.startsWith("/employee/")) {
    const match = Object.entries(EMPLOYEE_PAGE_TITLES).find(([href]) =>
      pathname.startsWith(`${href}/`),
    );
    if (match) return match[1];
  }
  if (pathname.startsWith("/admin/employees/")) return "User Management / Employee Profile";
  if (pathname.startsWith("/admin/hrm/employees/")) return "Human Resources / Employee Profile";
  if (pathname.startsWith("/admin/hrm/payroll/")) return "Human Resources / Payroll Run";
  for (const section of ADMIN_NAV_SECTIONS) {
    for (const item of section.items) {
      if (item.href && pathname === item.href) return item.label;
      if (item.children) {
        const match = item.children.find(
          (c) => pathname === c.href || pathname.startsWith(`${c.href}/`),
        );
        if (match) return `${item.label} / ${match.label}`;
      }
    }
  }
  return "Admin Panel";
}

export function AdminLayoutShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data, isPending } = useMe();
  const logoutMutation = useLogout();
  const user = data?.user;
  const role = user?.role;
  const permissions = data?.permissions;
  const isEmployeeUser = role === "employee";
  const brandHref = isEmployeeUser ? "/employee" : "/admin";
  const profileHref = isEmployeeUser ? "/employee/profile" : "/admin/profile";

  const visibleSections = useMemo<NavSection[]>(() => {
    if (!isEmployeeUser) return ADMIN_NAV_SECTIONS;
    const permitted = HRM_WORKSPACE_ITEMS.filter(
      (item) =>
        item.permission && hasPermission(role, permissions, item.permission, "view"),
    );
    const sections: NavSection[] = [
      {
        title: "My Workspace",
        items: [
          {
            id: "employee-home",
            label: "Employee Dashboard",
            href: "/employee",
            icon: LayoutDashboard,
            exact: true,
          },
          { id: "employee-account", label: "My Profile", href: "/employee/profile", icon: UserIcon },
        ],
      },
    ];
    const permittedEcommerce = listPermittedEcommerceSections(role, permissions).map(
      (section): NavGroupItem => ({
        id: `ecommerce-${section.module_key}`,
        label: section.label,
        href: section.href,
        icon: ECOMMERCE_SECTION_ICONS[section.module_key] ?? Boxes,
        permission: section.module_key,
      }),
    );
    if (permittedEcommerce.length > 0) {
      sections.push({ title: "Store Management", items: permittedEcommerce });
    }
    if (permitted.length > 0) {
      sections.push({ title: "HRM Workspace", items: permitted });
    }
    return sections;
  }, [isEmployeeUser, role, permissions]);

  const [collapsed, setCollapsed] = useState(false);
  // Menus are keyed by pathname so navigating to another page closes them automatically.
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const mobileOpen = mobileOpenPath === pathname;
  const setMobileOpen = (next: boolean) => setMobileOpenPath(next ? pathname : null);
  const [profileMenuPath, setProfileMenuPath] = useState<string | null>(null);
  const profileMenuOpen = profileMenuPath === pathname;
  const setProfileMenuOpen = (next: boolean) => setProfileMenuPath(next ? pathname : null);

  const profileMenuRef = useRef<HTMLDivElement>(null);

  // Groups containing the active route open by default. User toggles are kept per pathname,
  // so route changes start fresh without a setState-in-effect.
  const activeGroupIds = useMemo(() => {
    const ids = new Set<string>();
    for (const section of visibleSections) {
      for (const item of section.items) {
        if (item.children?.some((child) => isPathActive(pathname, child.href))) {
          ids.add(item.id);
        }
      }
    }
    return ids;
  }, [pathname, visibleSections]);
  const [groupState, setGroupState] = useState<{
    path: string;
    overrides: Record<string, boolean>;
  }>({ path: pathname, overrides: {} });
  const groupOverrides = groupState.path === pathname ? groupState.overrides : {};
  const isGroupOpen = (id: string) =>
    groupOverrides[id] ?? (activeGroupIds.has(id) || Boolean(DEFAULT_OPEN_GROUPS[id]));

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuPath(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuPath(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [profileMenuOpen]);

  const toggleGroup = (id: string) => {
    if (collapsed) {
      setCollapsed(false);
      setGroupState({ path: pathname, overrides: { ...groupOverrides, [id]: true } });
      return;
    }
    setGroupState({ path: pathname, overrides: { ...groupOverrides, [id]: !isGroupOpen(id) } });
  };

  const handleSignOut = () => {
    setProfileMenuPath(null);
    logoutMutation.mutate(undefined, {
      onSettled: () => router.push("/login"),
    });
  };

  const isRouteActive = (href: string, exact?: boolean) => isPathActive(pathname, href, exact);

  const renderSidebarContent = (isMobile = false) => {
    const isCompact = !isMobile && collapsed;

    return (
      <div className="flex h-full flex-col bg-ink text-white">
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-white/10",
            isCompact ? "justify-center px-0" : "justify-between px-5",
          )}
        >
          <Link href={brandHref} className="flex items-center gap-2.5 overflow-hidden">
            <span className="font-wordmark text-[1.15rem] tracking-[0.06em] text-white">
              {isCompact ? "V" : "VESTRA"}
            </span>
            {!isCompact && (
              <span className="rounded bg-white/12 px-1.5 py-0.5 text-[10px] font-medium tracking-[0.14em] text-white/80 uppercase">
                {isEmployeeUser ? "EMPLOYEE" : "ADMIN"}
              </span>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close sidebar"
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Navigation Sections */}
        <nav
          aria-label="Admin navigation"
          className="vestra-scrollbar-dark flex-1 space-y-5 overflow-y-auto px-3 py-5"
        >
          {visibleSections.map((section) => (
            <div key={section.title}>
              {!isCompact && (
                <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.16em] text-white/40 uppercase">
                  {section.title}
                </p>
              )}

              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;

                  if (item.children) {
                    const isGroupOpenNow = isGroupOpen(item.id);
                    const hasActiveChild = item.children.some((c) => isRouteActive(c.href));

                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => toggleGroup(item.id)}
                          title={isCompact ? item.label : undefined}
                          className={cn(
                            "flex w-full cursor-pointer items-center rounded-lg py-2.5 text-[13.5px] transition-colors",
                            isCompact ? "justify-center px-0" : "justify-between px-3",
                            hasActiveChild
                              ? "bg-white/12 font-medium text-white"
                              : "text-white/75 hover:bg-white/8 hover:text-white",
                          )}
                        >
                          <span
                            className={cn(
                              "flex min-w-0 items-center",
                              isCompact ? "justify-center" : "gap-3",
                            )}
                          >
                            <Icon className="size-4 shrink-0 text-white/70" />
                            {!isCompact && <span className="truncate">{item.label}</span>}
                          </span>
                          {!isCompact && (
                            <ChevronDown
                              className={cn(
                                "size-3.5 shrink-0 text-white/50 transition-transform duration-200",
                                isGroupOpenNow ? "rotate-180" : "-rotate-90",
                              )}
                            />
                          )}
                        </button>

                        {!isCompact && isGroupOpenNow && (
                          <ul className="mt-1 ml-4 space-y-0.5 border-l border-white/12 pl-3">
                            {item.children.map((sub) => {
                              const SubIcon = sub.icon;
                              const subActive = isRouteActive(sub.href);
                              return (
                                <li key={sub.href}>
                                  <Link
                                    href={sub.href}
                                    className={cn(
                                      "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] transition-colors",
                                      subActive
                                        ? "bg-white text-ink font-medium shadow-xs"
                                        : "text-white/65 hover:bg-white/8 hover:text-white",
                                    )}
                                  >
                                    <SubIcon
                                      className={cn(
                                        "size-3.5 shrink-0",
                                        subActive ? "text-ink" : "text-white/50",
                                      )}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </li>
                    );
                  }

                  const active = item.href ? isRouteActive(item.href, item.exact) : false;

                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href ?? "/admin"}
                        title={isCompact ? item.label : undefined}
                        className={cn(
                          "flex items-center rounded-lg py-2.5 text-[13.5px] transition-colors",
                          isCompact ? "justify-center px-0" : "gap-3 px-3",
                          active
                            ? "bg-white text-ink font-medium shadow-xs"
                            : "text-white/75 hover:bg-white/8 hover:text-white",
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-4 shrink-0",
                            active ? "text-ink" : "text-white/70",
                          )}
                        />
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom Sign Out */}
        <div className="shrink-0 border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={logoutMutation.isPending}
            title={isCompact ? "Sign Out" : undefined}
            className={cn(
              "flex w-full cursor-pointer items-center rounded-lg py-2.5 text-[13.5px] font-medium text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200 disabled:opacity-60",
              isCompact ? "justify-center px-0" : "gap-3 px-3",
            )}
          >
            <LogOut className="size-4 shrink-0" />
            {!isCompact && (
              <span>{logoutMutation.isPending ? "Signing out..." : "Sign Out"}</span>
            )}
          </button>
        </div>
      </div>
    );
  };

  // Wait for live auth state before painting navigation so employees granted
  // admin sections never briefly see the full admin menu.
  if (isPending && !data) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center gap-3 bg-bg/55 text-muted">
        <Loader2 className="size-5 animate-spin" />
        <p className="text-xs">Loading workspace...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-nav text-ink">
      <ActivityHeartbeat />
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 transition-[width] duration-300 ease-vestra lg:block",
          collapsed ? "w-[74px]" : "w-[260px]",
        )}
      >
        {renderSidebarContent(false)}

        {/* Floating Collapse Button (just like reference screenshot) */}
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute top-14 -right-3 z-30 inline-flex size-6 cursor-pointer items-center justify-center rounded-full border border-ink/15 bg-white text-ink shadow-sm transition-transform hover:scale-105"
        >
          {collapsed ? <ChevronRight className="size-3.5" /> : <ChevronLeft className="size-3.5" />}
        </button>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-ink/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-[268px] shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ink/10 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-md border border-ink/10 text-ink hover:bg-nav lg:hidden"
            >
              <Menu className="size-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{getPageTitle(pathname)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-ink/12 bg-nav/70 px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-bg"
            >
              <Globe className="size-3.5 text-muted" />
              <span className="hidden sm:inline">Live Site</span>
            </Link>

            <div className="hidden sm:block">
              <PreferenceSwitchers compact />
            </div>

            <NotificationMenu />

            {/* Admin Profile Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex cursor-pointer items-center gap-2.5 rounded-full border border-ink/10 bg-nav/60 py-1 pr-3 pl-1 transition-colors hover:bg-nav"
              >
                {user?.avatar_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={user.avatar_url}
                    alt={user.full_name}
                    className="size-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex size-7 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">
                    {getInitials(user?.full_name)}
                  </span>
                )}
                <span className="hidden max-w-[110px] truncate text-xs font-medium text-ink sm:inline">
                  {user?.full_name ?? "Admin"}
                </span>
                <ChevronDown className="size-3.5 text-muted" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-lg border border-ink/10 bg-white shadow-[0_16px_44px_rgba(24,34,45,0.12)]">
                  <div className="border-b border-border bg-nav/60 px-4 py-3">
                    <p className="truncate text-sm font-medium text-ink">
                      {user?.full_name ?? "Admin"}
                    </p>
                    <p className="truncate text-xs text-muted">{user?.email ?? ""}</p>
                  </div>
                  <div className="p-1.5">
                    <Link
                      href={profileHref}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink hover:bg-nav"
                    >
                      <UserIcon className="size-4 text-muted" />
                      My Profile
                    </Link>
                    {isEmployeeUser ? (
                      <Link
                        href="/employee"
                        className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink hover:bg-nav"
                      >
                        <LayoutDashboard className="size-4 text-muted" />
                        Employee Dashboard
                      </Link>
                    ) : null}
                    <Link
                      href="/"
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink hover:bg-nav"
                    >
                      <Globe className="size-4 text-muted" />
                      View Storefront
                    </Link>
                  </div>
                  <div className="border-t border-border p-1.5">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="size-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 bg-bg/55 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
