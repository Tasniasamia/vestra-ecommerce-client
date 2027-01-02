import type {
  AdminOrderListParams,
  AdminPaymentListParams,
  ListFaqParams,
  ListMediaParams,
  ListProductsParams,
  ListUsersParams,
} from "./types";

/**
 * Hierarchical, type-safe TanStack Query key factory.
 * Keeps cache invalidation predictable as the app grows.
 */
export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },

  users: {
    all: ["users"] as const,
    lists: () => [...queryKeys.users.all, "list"] as const,
    list: (filters: ListUsersParams = {}) => [...queryKeys.users.lists(), filters] as const,
    details: () => [...queryKeys.users.all, "detail"] as const,
    detail: (id: string) => [...queryKeys.users.details(), id] as const,
  },

  media: {
    all: ["media"] as const,
    lists: () => [...queryKeys.media.all, "list"] as const,
    list: (filters: ListMediaParams = {}) => [...queryKeys.media.lists(), filters] as const,
    details: () => [...queryKeys.media.all, "detail"] as const,
    detail: (id: number | string) => [...queryKeys.media.details(), id] as const,
  },

  languages: {
    all: ["languages"] as const,
    list: (activeOnly = false) => [...queryKeys.languages.all, { activeOnly }] as const,
  },

  currencies: {
    all: ["currencies"] as const,
    list: (status?: string) => [...queryKeys.currencies.all, { status }] as const,
  },

  translations: {
    all: ["translations"] as const,
    list: () => [...queryKeys.translations.all, "list"] as const,
    group: () => [...queryKeys.translations.all, "group"] as const,
  },

  faqs: {
    all: ["faqs"] as const,
    lists: () => [...queryKeys.faqs.all, "list"] as const,
    list: (filters: ListFaqParams = {}) => [...queryKeys.faqs.lists(), filters] as const,
    details: () => [...queryKeys.faqs.all, "detail"] as const,
    detail: (id: number | string) => [...queryKeys.faqs.details(), id] as const,
  },

  products: {
    all: ["products"] as const,
    lists: () => [...queryKeys.products.all, "list"] as const,
    list: (filters: ListProductsParams = {}, admin = false) =>
      [...queryKeys.products.lists(), { ...filters, admin }] as const,
    details: () => [...queryKeys.products.all, "detail"] as const,
    detail: (slugOrId: number | string) => [...queryKeys.products.details(), String(slugOrId)] as const,
    likes: (slugOrId: number | string) => [...queryKeys.products.all, "likes", String(slugOrId)] as const,
    comments: (slugOrId: number | string, page = 1) =>
      [...queryKeys.products.all, "comments", String(slugOrId), page] as const,
  },

  categories: {
    all: ["categories"] as const,
    list: (admin = false, search = "") => [...queryKeys.categories.all, { admin, search }] as const,
  },

  looks: {
    all: ["looks"] as const,
    list: (admin = false) => [...queryKeys.looks.all, { admin }] as const,
    detail: (id: number | string) => [...queryKeys.looks.all, "detail", String(id)] as const,
  },

  cart: {
    all: ["cart"] as const,
    detail: () => [...queryKeys.cart.all, "detail"] as const,
  },
  coupons: {
    all: ["coupons"] as const,
    list: () => [...queryKeys.coupons.all, "list"] as const,
  },
  orders: {
    all: ["orders"] as const,
    mine: () => [...queryKeys.orders.all, "mine"] as const,
    adminLists: () => [...queryKeys.orders.all, "admin-list"] as const,
    adminList: (filters: AdminOrderListParams = {}) =>
      [...queryKeys.orders.adminLists(), filters] as const,
    detail: (id: string | number) => [...queryKeys.orders.all, "detail", String(id)] as const,
  },
  payments: {
    all: ["payments"] as const,
    list: (filters: Record<string, unknown> = {}) =>
      [...queryKeys.payments.all, "list", filters] as const,
    adminLists: () => [...queryKeys.payments.all, "admin-list"] as const,
    adminList: (filters: AdminPaymentListParams = {}) =>
      [...queryKeys.payments.adminLists(), filters] as const,
    adminStats: () => [...queryKeys.payments.all, "admin-stats"] as const,
    revenue: (year?: number | string) => [...queryKeys.payments.all, "revenue", year ?? "latest"] as const,
    userLists: () => [...queryKeys.payments.all, "user-list"] as const,
    userList: (filters: AdminPaymentListParams = {}) =>
      [...queryKeys.payments.userLists(), filters] as const,
    userStats: () => [...queryKeys.payments.all, "user-stats"] as const,
    verify: (reference: Record<string, string>) =>
      [...queryKeys.payments.all, "verify", reference] as const,
  },
  paymentMethods: {
    all: ["payment-methods"] as const,
    list: (admin = false) => [...queryKeys.paymentMethods.all, { admin }] as const,
  },

  settings: {
    all: ["site-settings"] as const,
    detail: (admin = false) => [...queryKeys.settings.all, { admin }] as const,
    page: (slug: string) => [...queryKeys.settings.all, "page", slug] as const,
  },

  imageStandards: {
    all: ["image-standards"] as const,
    list: (filters?: { product_type?: string; category_id?: number; active_only?: boolean }) =>
      [...queryKeys.imageStandards.all, "list", filters ?? {}] as const,
    resolve: (productType: string, categoryId?: number | null) =>
      [...queryKeys.imageStandards.all, "resolve", productType, categoryId ?? null] as const,
  },

  imageCompliance: {
    all: ["image-compliance"] as const,
    inspections: (filters?: { product_id?: number; status?: string }) =>
      [...queryKeys.imageCompliance.all, "inspections", filters ?? {}] as const,
    detail: (id: number | string) => [...queryKeys.imageCompliance.all, "detail", String(id)] as const,
  },

  virtualTryOn: {
    all: ["virtual-tryon"] as const,
    generations: (filters?: { product_id?: number; status?: string; limit?: number }) =>
      [...queryKeys.virtualTryOn.all, "generations", filters ?? {}] as const,
    detail: (id: number | string) => [...queryKeys.virtualTryOn.all, "detail", String(id)] as const,
  },

  hrm: {
    all: ["hrm"] as const,
    dashboard: () => [...queryKeys.hrm.all, "dashboard"] as const,
    performance: (filters: object = {}) =>
      [...queryKeys.hrm.all, "performance", filters] as const,
    performanceSettings: () => [...queryKeys.hrm.all, "performance-settings"] as const,
    activity: (filters: object = {}) =>
      [...queryKeys.hrm.all, "activity", filters] as const,
    employees: {
      all: () => [...queryKeys.hrm.all, "employees"] as const,
      list: (filters: object = {}) =>
        [...queryKeys.hrm.employees.all(), "list", filters] as const,
      directory: () => [...queryKeys.hrm.employees.all(), "directory"] as const,
      detail: (id: string) => [...queryKeys.hrm.employees.all(), "detail", id] as const,
      salaryHistory: (id: string, filters: object = {}) =>
        [...queryKeys.hrm.employees.all(), "salary-history", id, filters] as const,
    },
    departments: {
      all: () => [...queryKeys.hrm.all, "departments"] as const,
      list: (includeInactive = false) =>
        [...queryKeys.hrm.departments.all(), { includeInactive }] as const,
    },
    shifts: {
      all: () => [...queryKeys.hrm.all, "shifts"] as const,
      list: (activeOnly = false) =>
        [...queryKeys.hrm.shifts.all(), { activeOnly }] as const,
    },
    schedules: {
      all: () => [...queryKeys.hrm.all, "schedules"] as const,
      list: (filters: object = {}) =>
        [...queryKeys.hrm.schedules.all(), "list", filters] as const,
    },
    attendance: {
      all: () => [...queryKeys.hrm.all, "attendance"] as const,
      list: (filters: object = {}) =>
        [...queryKeys.hrm.attendance.all(), "list", filters] as const,
    },
    holidays: {
      all: () => [...queryKeys.hrm.all, "holidays"] as const,
      list: (filters: object = {}) =>
        [...queryKeys.hrm.holidays.all(), "list", filters] as const,
    },
    specialWorkingDays: {
      all: () => [...queryKeys.hrm.all, "special-working-days"] as const,
      list: (filters: object = {}) =>
        [...queryKeys.hrm.specialWorkingDays.all(), "list", filters] as const,
    },
    leaveTypes: {
      all: () => [...queryKeys.hrm.all, "leave-types"] as const,
      list: (activeOnly = false) =>
        [...queryKeys.hrm.leaveTypes.all(), { activeOnly }] as const,
    },
    leaveBalances: {
      all: () => [...queryKeys.hrm.all, "leave-balances"] as const,
      employee: (employeeId: string, year: number) =>
        [...queryKeys.hrm.leaveBalances.all(), employeeId, year] as const,
    },
    leaveRequests: {
      all: () => [...queryKeys.hrm.all, "leave-requests"] as const,
      list: (filters: object = {}) =>
        [...queryKeys.hrm.leaveRequests.all(), "list", filters] as const,
    },
    shiftExchanges: {
      all: () => [...queryKeys.hrm.all, "shift-exchanges"] as const,
      list: (filters: object = {}) =>
        [...queryKeys.hrm.shiftExchanges.all(), "list", filters] as const,
      detail: (id: string) =>
        [...queryKeys.hrm.shiftExchanges.all(), "detail", id] as const,
    },
    payroll: {
      all: () => [...queryKeys.hrm.all, "payroll"] as const,
      policies: () => [...queryKeys.hrm.payroll.all(), "policies"] as const,
      runs: (filters: object = {}) =>
        [...queryKeys.hrm.payroll.all(), "runs", filters] as const,
      run: (id: string) => [...queryKeys.hrm.payroll.all(), "run", id] as const,
      payouts: (filters: object = {}) =>
        [...queryKeys.hrm.payroll.all(), "payouts", filters] as const,
      payout: (id: string) => [...queryKeys.hrm.payroll.all(), "payout", id] as const,
      providers: () => [...queryKeys.hrm.payroll.all(), "providers"] as const,
    },
    notifications: {
      all: () => [...queryKeys.hrm.all, "notifications"] as const,
      list: (limit = 50) => [...queryKeys.hrm.notifications.all(), { limit }] as const,
    },
    me: {
      all: () => [...queryKeys.hrm.all, "me"] as const,
      dashboard: () => [...queryKeys.hrm.me.all(), "dashboard"] as const,
      profile: () => [...queryKeys.hrm.me.all(), "profile"] as const,
      schedules: (filters: object = {}) =>
        [...queryKeys.hrm.me.all(), "schedules", filters] as const,
      attendance: (filters: object = {}) =>
        [...queryKeys.hrm.me.all(), "attendance", filters] as const,
      holidays: (filters: object = {}) =>
        [...queryKeys.hrm.me.all(), "holidays", filters] as const,
      leaveTypes: () => [...queryKeys.hrm.me.all(), "leave-types"] as const,
      leaveBalances: (year: number) =>
        [...queryKeys.hrm.me.all(), "leave-balances", year] as const,
      leaveRequests: (filters: object = {}) =>
        [...queryKeys.hrm.me.all(), "leave-requests", filters] as const,
      directory: () => [...queryKeys.hrm.me.all(), "directory"] as const,
      shiftExchanges: (filters: object = {}) =>
        [...queryKeys.hrm.me.all(), "shift-exchanges", filters] as const,
      shiftExchangeCalendar: (month: string) =>
        [...queryKeys.hrm.me.all(), "shift-exchanges", "calendar", month] as const,
      shiftExchangeColleagues: (workDate: string) =>
        [...queryKeys.hrm.me.all(), "shift-exchanges", "colleagues", workDate] as const,
      shiftExchangeColleagueDetail: (workDate: string, employeeId: string) =>
        [
          ...queryKeys.hrm.me.all(),
          "shift-exchanges",
          "colleagues",
          workDate,
          employeeId,
        ] as const,
      payslips: () => [...queryKeys.hrm.me.all(), "payslips"] as const,
      payslip: (id: string) => [...queryKeys.hrm.me.all(), "payslip", id] as const,
      performance: (filters: object = {}) =>
        [...queryKeys.hrm.me.all(), "performance", filters] as const,
      activity: (filters: object = {}) =>
        [...queryKeys.hrm.me.all(), "activity", filters] as const,
      notifications: (limit = 50) =>
        [...queryKeys.hrm.me.all(), "notifications", { limit }] as const,
    },
    shiftTokens: {
      all: () => [...queryKeys.hrm.all, "shift-tokens"] as const,
      preview: (token: string) => [...queryKeys.hrm.shiftTokens.all(), token] as const,
    },
    payoutTokens: {
      all: () => [...queryKeys.hrm.all, "payout-tokens"] as const,
      preview: (token: string) => [...queryKeys.hrm.payoutTokens.all(), token] as const,
    },
  },
  salesman: {
    all: ["salesman"] as const,
    me: () => [...queryKeys.salesman.all, "me"] as const,
    dashboard: (filters: object = {}) =>
      [...queryKeys.salesman.all, "dashboard", filters] as const,
    performance: (filters: object = {}) =>
      [...queryKeys.salesman.all, "performance", filters] as const,
    customers: (filters: object = {}) =>
      [...queryKeys.salesman.all, "customers", filters] as const,
    followups: (filters: object = {}) =>
      [...queryKeys.salesman.all, "followups", filters] as const,
  },
  adminSalesmen: {
    all: ["admin-salesmen"] as const,
    candidates: () => [...queryKeys.adminSalesmen.all, "candidates"] as const,
    directory: () => [...queryKeys.adminSalesmen.all, "directory"] as const,
    list: (filters: object = {}) => [...queryKeys.adminSalesmen.all, "list", filters] as const,
    leaderboard: (filters: object = {}) =>
      [...queryKeys.adminSalesmen.all, "leaderboard", filters] as const,
    settings: () => [...queryKeys.adminSalesmen.all, "settings"] as const,
    detail: (id: string, filters: object = {}) =>
      [...queryKeys.adminSalesmen.all, "detail", id, filters] as const,
    orders: (id: string, filters: object = {}) =>
      [...queryKeys.adminSalesmen.all, "orders", id, filters] as const,
    followups: (filters: object = {}) =>
      [...queryKeys.adminSalesmen.all, "followups", filters] as const,
    customers: (filters: object = {}) =>
      [...queryKeys.adminSalesmen.all, "customers", filters] as const,
  },
} as const;
