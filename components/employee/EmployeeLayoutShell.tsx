"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowLeftRight,
  BadgeDollarSign,
  Banknote,
  Bell,
  Briefcase,
  CalendarDays,
  CalendarOff,
  ChevronDown,
  ClipboardList,
  Clock,
  CreditCard,
  FileText,
  HelpCircle,
  Layers,
  LayoutDashboard,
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
  UserPlus,
  UserRoundCheck,
  Users,
  X,
} from "lucide-react";
import { ActivityHeartbeat } from "@/components/hrm/ActivityHeartbeat";
import { NotificationMenu } from "@/components/hrm/NotificationMenu";
import { useLogout, useMe } from "@/hooks/api/use-auth";
import {
  hasPermission,
  listPermittedEcommerceSections,
  listPermittedHrmSections,
} from "@/lib/hrm-permissions";
import type { HrmModuleKey } from "@/lib/api/types";
import { cn } from "@/lib/utils";

interface EmployeeNavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
}

const EMPLOYEE_NAV_ITEMS: EmployeeNavItem[] = [
  { label: "Dashboard", href: "/employee", icon: LayoutDashboard, exact: true },
  { label: "Attendance", href: "/employee/attendance", icon: Clock },
  { label: "Schedule & Exchange", href: "/employee/schedule", icon: CalendarDays },
  { label: "Leave & Holidays", href: "/employee/leave", icon: CalendarOff },
  { label: "Payslips", href: "/employee/payslips", icon: Banknote },
  { label: "Performance", href: "/employee/performance", icon: Trophy },
  { label: "Activity", href: "/employee/activity", icon: Activity },
  { label: "Notifications", href: "/employee/notifications", icon: Bell },
  { label: "My Profile", href: "/employee/profile", icon: UserIcon },
];

const SALESMAN_NAV_ITEMS: EmployeeNavItem[] = [
  { label: "Salesman Dashboard", href: "/employee/salesman", icon: LayoutDashboard, exact: true },
  { label: "Order Desk", href: "/employee/salesman/orders", icon: ClipboardList },
  { label: "Follow-ups", href: "/employee/salesman/followups", icon: CalendarDays },
  { label: "My Customers", href: "/employee/salesman/customers", icon: UserPlus },
  { label: "My Performance", href: "/employee/salesman/performance", icon: Trophy },
];

const HRM_SECTION_ICONS: Partial<Record<HrmModuleKey, typeof LayoutDashboard>> = {
  products: Package,
  categories: Layers,
  looks: Sparkles,
  orders: ShoppingBag,
  payment_methods: CreditCard,
  pages: FileText,
  site_settings: Settings,
  faqs: HelpCircle,
  contacts: Mail,
  hrm_dashboard: LayoutDashboard,
  hrm_employees: UserCog,
  hrm_schedules: CalendarDays,
  hrm_attendance: Clock,
  hrm_leave: CalendarOff,
  hrm_shift_exchange: ArrowLeftRight,
  hrm_payroll: BadgeDollarSign,
  hrm_payments: Banknote,
  hrm_performance: Trophy,
  hrm_activity: Activity,
};

function hrmSectionIcon(label: string, moduleKey: HrmModuleKey) {
  if (label === "Roles & Permissions") return ShieldCheck;
  if (label === "Employees") return Users;
  return HRM_SECTION_ICONS[moduleKey] ?? Briefcase;
}

const PAGE_TITLES: Record<string, string> = {
  "/employee": "Employee Dashboard",
  "/employee/attendance": "Attendance",
  "/employee/schedule": "Schedule & Shift Exchange",
  "/employee/leave": "Leave & Holidays",
  "/employee/payslips": "Payslips",
  "/employee/performance": "Performance",
  "/employee/activity": "Activity Log",
  "/employee/notifications": "Notifications",
  "/employee/profile": "My Profile",
  "/employee/salesman": "Salesman Dashboard",
  "/employee/salesman/orders": "Salesman Order Desk",
  "/employee/salesman/followups": "Customer Follow-ups",
  "/employee/salesman/customers": "My Customers",
  "/employee/salesman/performance": "Salesman Performance",
};

function getPageTitle(pathname: string): string {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];
  const match = Object.entries(PAGE_TITLES).find(([href]) =>
    pathname.startsWith(`${href}/`),
  );
  return match?.[1] ?? "Employee Workspace";
}

function isPathActive(pathname: string, href: string, exact?: boolean) {
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function getInitials(name?: string) {
  if (!name) return "EM";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function EmployeeLayoutShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data } = useMe();
  const logoutMutation = useLogout();
  const user = data?.user;
  const employee = data?.employee;
  const permissions = data?.permissions;
  const role = user?.role;

  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const mobileOpen = mobileOpenPath === pathname;
  const setMobileOpen = (next: boolean) => setMobileOpenPath(next ? pathname : null);
  const [profileMenuPath, setProfileMenuPath] = useState<string | null>(null);
  const profileMenuOpen = profileMenuPath === pathname;
  const setProfileMenuOpen = (next: boolean) => setProfileMenuPath(next ? pathname : null);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuPath(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProfileMenuPath(null);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [profileMenuOpen]);

  const handleSignOut = () => {
    setProfileMenuPath(null);
    logoutMutation.mutate(undefined, {
      onSettled: () => router.push("/login"),
    });
  };

  const permittedEcommerceSections = listPermittedEcommerceSections(role, permissions);
  const permittedHrmSections = listPermittedHrmSections(role, permissions);
  const permittedStaffSections = [...permittedEcommerceSections, ...permittedHrmSections];
  const isSalesman = Boolean(employee?.is_salesman) && hasPermission(role, permissions, "salesman", "view");

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link href="/employee" className="flex items-center gap-2.5 overflow-hidden">
          <span className="font-wordmark text-[1.15rem] tracking-[0.06em] text-white">
            VESTRA
          </span>
          <span className="rounded bg-white/12 px-1.5 py-0.5 text-[10px] font-medium tracking-[0.14em] text-white/80 uppercase">
            EMPLOYEE
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="size-4" />
        </button>
      </div>

      <nav
        aria-label="Employee navigation"
        className="vestra-scrollbar-dark flex-1 space-y-5 overflow-y-auto px-3 py-5"
      >
        <div>
          <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.16em] text-white/40 uppercase">
            My Workspace
          </p>
          <ul className="space-y-1">
            {EMPLOYEE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isPathActive(pathname, item.href, item.exact);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition-colors",
                      active
                        ? "bg-white font-medium text-ink shadow-xs"
                        : "text-white/75 hover:bg-white/8 hover:text-white",
                    )}
                  >
                    <Icon
                      className={cn("size-4 shrink-0", active ? "text-ink" : "text-white/70")}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {isSalesman ? (
          <div>
            <p className="mb-2 flex items-center gap-1.5 px-3 text-[10px] font-semibold tracking-[0.16em] text-white/40 uppercase">
              <UserRoundCheck className="size-3" />
              Salesman
            </p>
            <ul className="space-y-1">
              {SALESMAN_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isPathActive(pathname, item.href, item.exact);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition-colors",
                        active
                          ? "bg-white font-medium text-ink shadow-xs"
                          : "text-white/75 hover:bg-white/8 hover:text-white",
                      )}
                    >
                      <Icon
                        className={cn("size-4 shrink-0", active ? "text-ink" : "text-white/70")}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {permittedStaffSections.length > 0 ? (
          <div>
            <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.16em] text-white/40 uppercase">
              Staff Tools
            </p>
            <ul className="space-y-1">
              {permittedStaffSections.map((section) => {
                const Icon = hrmSectionIcon(section.label, section.module_key);
                const active = isPathActive(pathname, section.href, section.exact);
                return (
                  <li key={section.href}>
                    <Link
                      href={section.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition-colors",
                        active
                          ? "bg-white font-medium text-ink shadow-xs"
                          : "text-white/75 hover:bg-white/8 hover:text-white",
                      )}
                    >
                      <Icon
                        className={cn(
                          "size-4 shrink-0",
                          active ? "text-ink" : "text-white/70",
                        )}
                      />
                      <span className="truncate">{section.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="mb-2 rounded-lg bg-white/6 px-3 py-2.5">
          <p className="truncate text-xs font-medium text-white">
            {user?.full_name ?? "Employee"}
          </p>
          <p className="truncate text-[11px] text-white/50">
            {employee?.employee_code ? `${employee.employee_code} · ` : ""}
            {employee?.designation ?? "Team member"}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={logoutMutation.isPending}
          className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200 disabled:opacity-60"
        >
          <LogOut className="size-4 shrink-0" />
          <span>{logoutMutation.isPending ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-nav text-ink">
      <ActivityHeartbeat />
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 lg:block">
        {renderSidebarContent()}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-ink/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-10 w-[268px] shadow-2xl">
            {renderSidebarContent()}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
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
            <p className="truncate text-sm font-medium text-ink">{getPageTitle(pathname)}</p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <NotificationMenu />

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
                  {user?.full_name ?? "Employee"}
                </span>
                <ChevronDown className="size-3.5 text-muted" />
              </button>

              {profileMenuOpen ? (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-lg border border-ink/10 bg-white shadow-[0_16px_44px_rgba(24,34,45,0.12)]">
                  <div className="border-b border-border bg-nav/60 px-4 py-3">
                    <p className="truncate text-sm font-medium text-ink">
                      {user?.full_name ?? "Employee"}
                    </p>
                    <p className="truncate text-xs text-muted">{user?.email ?? ""}</p>
                  </div>
                  <div className="p-1.5">
                    <Link
                      href="/employee/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink hover:bg-nav"
                    >
                      <UserIcon className="size-4 text-muted" />
                      My Profile
                    </Link>
                    <Link
                      href="/employee/notifications"
                      onClick={() => setProfileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-ink hover:bg-nav"
                    >
                      <Bell className="size-4 text-muted" />
                      Notifications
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
              ) : null}
            </div>
          </div>
        </header>

        <main className="flex-1 bg-bg/55 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
