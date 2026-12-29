import type {
  EmployeePermission,
  HrmAction,
  HrmModuleKey,
  UserRole,
} from "@/lib/api/types";

export interface HrmPermissionModuleDefinition {
  module_key: HrmModuleKey;
  label: string;
  description: string;
}

/** Granular HRM modules used by the permissions matrix and API guards. */
export const HRM_PERMISSION_MODULES: HrmPermissionModuleDefinition[] = [
  {
    module_key: "hrm_dashboard",
    label: "HRM Dashboard",
    description: "View the HR overview, headcount and pending items.",
  },
  {
    module_key: "hrm_employees",
    label: "Employees",
    description: "Manage employee profiles, compensation and permissions.",
  },
  {
    module_key: "hrm_schedules",
    label: "Shifts & Schedules",
    description: "Create shifts, assign schedules and bulk rosters.",
  },
  {
    module_key: "hrm_attendance",
    label: "Attendance",
    description: "Review, record and correct attendance.",
  },
  {
    module_key: "hrm_leave",
    label: "Leave & Holidays",
    description: "Approve leave, adjust balances and manage holidays/types.",
  },
  {
    module_key: "hrm_shift_exchange",
    label: "Shift Exchanges",
    description: "Review and decide shift exchange requests.",
  },
  {
    module_key: "hrm_payroll",
    label: "Payroll",
    description: "Configure policies, run payroll and apply adjustments.",
  },
  {
    module_key: "hrm_payments",
    label: "Payouts",
    description: "Create Stripe Checkout or cash confirmation payouts and verify payment status.",
  },
  {
    module_key: "hrm_performance",
    label: "Performance",
    description: "View the performance leaderboard and scores.",
  },
  {
    module_key: "hrm_activity",
    label: "Activity Log",
    description: "View the HRM audit trail.",
  },
];

/** Existing storefront/ecommerce permission modules kept for granular access. */
export const ECOMMERCE_PERMISSION_MODULES: HrmPermissionModuleDefinition[] = [
  { module_key: "products", label: "Products", description: "Product catalog access." },
  { module_key: "categories", label: "Categories", description: "Category management access." },
  { module_key: "looks", label: "Looks", description: "Lookbook management access." },
  { module_key: "orders", label: "Orders", description: "Order management access." },
  { module_key: "payment_methods", label: "Payment Methods", description: "Payment methods access." },
  { module_key: "pages", label: "Pages", description: "Content pages access." },
  { module_key: "site_settings", label: "Site Settings", description: "Storefront settings access." },
  { module_key: "faqs", label: "FAQs", description: "FAQ management access." },
  { module_key: "contacts", label: "Contacts", description: "Contact messages access." },
  {
    module_key: "salesman",
    label: "Salesman Workspace",
    description:
      "Salesman dashboard, assigned order confirmation, customer follow-ups and onboarding.",
  },
];

export function hasPermission(
  role: UserRole | string | null | undefined,
  permissions: EmployeePermission[] | undefined | null,
  moduleKey: HrmModuleKey,
  action: HrmAction = "view",
): boolean {
  if (role === "admin") return true;
  const entry = (permissions ?? []).find((p) => p.module_key === moduleKey);
  if (!entry) return false;
  switch (action) {
    case "view":
      return Boolean(entry.can_view);
    case "create":
      return Boolean(entry.can_create);
    case "update":
      return Boolean(entry.can_update);
    case "delete":
      return Boolean(entry.can_delete);
    default:
      return false;
  }
}

export function hasAnyHrmWorkspaceAccess(
  role: UserRole | string | null | undefined,
  permissions: EmployeePermission[] | undefined | null,
): boolean {
  if (role === "admin") return true;
  return HRM_PERMISSION_MODULES.some((m) =>
    hasPermission(role, permissions, m.module_key, "view"),
  );
}

const HRM_MODULE_PATHS: Partial<Record<HrmModuleKey, string>> = {
  hrm_dashboard: "/admin/hrm",
  hrm_employees: "/admin/hrm/employees",
  hrm_schedules: "/admin/hrm/schedules",
  hrm_attendance: "/admin/hrm/attendance",
  hrm_leave: "/admin/hrm/leave",
  hrm_shift_exchange: "/admin/hrm/shift-exchanges",
  hrm_payroll: "/admin/hrm/payroll",
  hrm_payments: "/admin/hrm/payouts",
  hrm_performance: "/admin/hrm/performance",
  hrm_activity: "/admin/hrm/activity",
};

/** Storefront/e-commerce modules linked to their admin workspace routes. */
const ECOMMERCE_MODULE_PATHS: Partial<Record<HrmModuleKey, string>> = {
  products: "/admin/products",
  categories: "/admin/categories",
  looks: "/admin/looks",
  orders: "/admin/orders",
  payment_methods: "/admin/payment-methods",
  pages: "/admin/pages",
  site_settings: "/admin/settings",
  faqs: "/admin/faqs",
  contacts: "/admin/contacts",
  salesman: "/employee/salesman",
};

export function firstPermittedHrmPath(
  role: UserRole | string | null | undefined,
  permissions: EmployeePermission[] | undefined | null,
): string {
  if (role === "admin") return "/admin/hrm";
  for (const m of HRM_PERMISSION_MODULES) {
    if (hasPermission(role, permissions, m.module_key, "view")) {
      return HRM_MODULE_PATHS[m.module_key] ?? "/admin/hrm";
    }
  }
  return "/employee";
}

export interface PermittedHrmSection {
  module_key: HrmModuleKey;
  label: string;
  href: string;
  exact?: boolean;
}

/** Ordered list of admin HRM sections the signed-in employee may open. */
export function listPermittedHrmSections(
  role: UserRole | string | null | undefined,
  permissions: EmployeePermission[] | undefined | null,
): PermittedHrmSection[] {
  const out: PermittedHrmSection[] = [];
  for (const m of HRM_PERMISSION_MODULES) {
    if (!hasPermission(role, permissions, m.module_key, "view")) continue;
    const href = HRM_MODULE_PATHS[m.module_key];
    if (!href) continue;
    out.push({
      module_key: m.module_key,
      label: m.label,
      href,
      exact: m.module_key === "hrm_dashboard",
    });
    if (m.module_key === "hrm_employees") {
      out.push({
        module_key: m.module_key,
        label: "Departments",
        href: "/admin/hrm/departments",
      });
      out.push({
        module_key: m.module_key,
        label: "Roles & Permissions",
        href: "/admin/hrm/roles",
      });
    }
  }
  return out;
}

/** Ordered list of storefront/e-commerce admin sections the signed-in employee may open. */
export function listPermittedEcommerceSections(
  role: UserRole | string | null | undefined,
  permissions: EmployeePermission[] | undefined | null,
): PermittedHrmSection[] {
  const out: PermittedHrmSection[] = [];
  for (const m of ECOMMERCE_PERMISSION_MODULES) {
    // The salesman workspace renders a dedicated section group in the employee sidebar.
    if (m.module_key === "salesman") continue;
    if (!hasPermission(role, permissions, m.module_key, "view")) continue;
    const href = ECOMMERCE_MODULE_PATHS[m.module_key];
    if (!href) continue;
    out.push({
      module_key: m.module_key,
      label: m.label,
      href,
    });
  }
  return out;
}
