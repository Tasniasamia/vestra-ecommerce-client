/**
 * Centralized API endpoint registry.
 * All relative paths resolve against NEXT_PUBLIC_API_URL (e.g. http://localhost:5000/api/v1).
 */
export const API_ENDPOINTS = {
  health: "/health",

  auth: {
    register: "/auth/register",
    login: "/auth/login",
    verifyOtp: "/auth/verify-otp",
    resendOtp: "/auth/resend-otp",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
    me: "/auth/me",
    heartbeat: "/auth/heartbeat",
    updateMe: "/auth/me",
    updatePassword: "/auth/update-password",
  },

  users: {
    list: "/auth/all",
    detail: (id: string) => `/auth/${id}`,
    updateMember: (id: string) => `/auth/members/${id}`,
    delete: (id: string) => `/auth/${id}`,
  },

  media: {
    upload: "/media/upload",
    uploadMultiple: "/media/upload-multiple",
    list: "/media",
    detail: (id: number | string) => `/media/${id}`,
    delete: (id: number | string) => `/media/${id}`,
  },

  languages: {
    list: "/languages",
    default: "/languages/default",
    setDefault: "/languages/set-default",
    detail: (id: number | string) => `/languages/${id}`,
  },

  currencies: {
    list: "/currencies",
    default: "/currencies/default",
    setDefault: "/currencies/set-default",
    convert: "/currencies/convert",
    byCode: (code: string) => `/currencies/${code}`,
    detail: (id: number | string) => `/currencies/${id}`,
  },

  translations: {
    list: "/translations",
    group: "/translations/group",
    bulk: "/translations/bulk",
    byKey: (key: string) => `/translations/${encodeURIComponent(key)}`,
  },

  faqs: {
    list: "/faqs",
    detail: (id: number | string) => `/faqs/${id}`,
  },

  cart: {
    root: "/cart",
    items: "/cart/items",
    item: (id: number | string) => `/cart/items/${id}`,
  },

  /** Single orders block — checkout + list/detail */
  orders: {
    list: "/orders",
    adminList: "/orders/admin",
    adminConfirm: (id: number | string) => `/orders/admin/${id}/confirm`,
    adminAssign: (id: number | string) => `/orders/admin/${id}/assign`,
    adminUpdateStatus: (id: number | string) => `/orders/admin/${id}/status`,
    checkout: "/orders/checkout",
    confirmPayment: "/orders/confirm-payment",
    mine: "/orders/mine",
    detail: (idOrNumber: number | string) => `/orders/${encodeURIComponent(String(idOrNumber))}`,
  },

  /** Payments — gateway sessions, verification and history */
  payments: {
    checkout: "/payments/checkout",
    list: "/payments",
    listAdmin: "/payments/admin",
    revenue: "/payments/revenue",
    listUser: "/payments/user",
    verifySession: "/payments/verify-session",
    verifySslCommerz: "/payments/verify-sslcommerz",
    byTransaction: (transactionId: string) =>
      `/payments/transaction/${encodeURIComponent(transactionId)}`,
    detail: (id: number | string) => `/payments/${id}`,
  },

  coupons: {
    root: "/coupons",
    validate: "/coupons/validate",
    detail: (id: number | string) => `/coupons/${id}`,
  },

  paymentMethods: {
    list: "/payment-methods",
    listAdmin: "/payment-methods/admin",
    detail: (id: number | string) => `/payment-methods/${id}`,
  },

  settings: {
    public: "/settings",
    admin: "/settings/admin",
    page: (slug: string) => `/settings/pages/${slug}`,
  },

  categories: {
    list: "/categories",
    listAdmin: "/categories/admin",
    detail: (idOrSlug: number | string) => `/categories/${idOrSlug}`,
    status: (id: number | string) => `/categories/${id}/status`,
  },

  products: {
    list: "/products",
    listAdmin: "/products/admin",
    detail: (slugOrId: number | string) => `/products/${slugOrId}`,
    status: (id: number | string) => `/products/${id}/status`,
    validateHoodie: "/products/validate-hoodie-thumbnail",
    likes: (idOrSlug: number | string) => `/products/${idOrSlug}/likes`,
    like: (idOrSlug: number | string) => `/products/${idOrSlug}/like`,
    comments: (idOrSlug: number | string) => `/products/${idOrSlug}/comments`,
  },

  looks: {
    list: "/looks",
    listAdmin: "/looks/admin",
    detail: (id: number | string) => `/looks/${id}`,
    status: (id: number | string) => `/looks/${id}/status`,
  },

  comments: {
    detail: (id: number | string) => `/comments/${id}`,
  },

  imageStandards: {
    list: "/image-standards",
    resolve: "/image-standards/resolve",
    detail: (id: number | string) => `/image-standards/${id}`,
    status: (id: number | string) => `/image-standards/${id}/status`,
  },

  imageCompliance: {
    inspect: "/image-compliance/inspect",
    inspections: "/image-compliance/inspections",
    detail: (id: number | string) => `/image-compliance/inspections/${id}`,
    correct: (id: number | string) => `/image-compliance/inspections/${id}/correct`,
    approve: (id: number | string) => `/image-compliance/inspections/${id}/approve`,
    reject: (id: number | string) => `/image-compliance/inspections/${id}/reject`,
  },

  virtualTryOn: {
    generate: "/virtual-tryon/generate",
    generations: "/virtual-tryon/generations",
    detail: (id: number | string) => `/virtual-tryon/generations/${id}`,
    inspect: (id: number | string) => `/virtual-tryon/generations/${id}/inspect`,
    approve: (id: number | string) => `/virtual-tryon/generations/${id}/approve`,
    reject: (id: number | string) => `/virtual-tryon/generations/${id}/reject`,
    retry: (id: number | string) => `/virtual-tryon/generations/${id}/retry`,
  },

  /** HRM — admin & permission-gated staff workspace */
  hrm: {
    dashboard: "/hrm/dashboard",
    performance: "/hrm/performance",
    performanceSettings: "/hrm/performance/settings",
    activity: "/hrm/activity",
    departments: {
      list: "/hrm/departments",
      create: "/hrm/departments",
      detail: (id: string) => `/hrm/departments/${id}`,
    },
    employees: {
      list: "/hrm/employees",
      directory: "/hrm/employees/directory",
      nextCode: "/hrm/employees/next-code",
      create: "/hrm/employees",
      detail: (id: string) => `/hrm/employees/${id}`,
      salaryHistory: (id: string) => `/hrm/employees/${id}/salary-history`,
      salaryRevisions: (id: string) => `/hrm/employees/${id}/salary-revisions`,
      permissions: (id: string) => `/hrm/employees/${id}/permissions`,
    },
    shifts: {
      list: "/hrm/shifts",
      create: "/hrm/shifts",
      detail: (id: string) => `/hrm/shifts/${id}`,
    },
    schedules: {
      list: "/hrm/schedules",
      create: "/hrm/schedules",
      bulk: "/hrm/schedules/bulk",
      detail: (id: string) => `/hrm/schedules/${id}`,
    },
    attendance: {
      list: "/hrm/attendance",
      create: "/hrm/attendance",
      detail: (id: string) => `/hrm/attendance/${id}`,
    },
    holidays: {
      list: "/hrm/holidays",
      create: "/hrm/holidays",
      detail: (id: string) => `/hrm/holidays/${id}`,
    },
    specialWorkingDays: {
      list: "/hrm/special-working-days",
      create: "/hrm/special-working-days",
      detail: (id: string) => `/hrm/special-working-days/${id}`,
    },
    leaveTypes: {
      list: "/hrm/leave-types",
      create: "/hrm/leave-types",
      detail: (id: string) => `/hrm/leave-types/${id}`,
    },
    leaveBalances: {
      list: "/hrm/leave-balances",
      adjust: "/hrm/leave-balances/adjust",
    },
    leaveRequests: {
      list: "/hrm/leave-requests",
      create: "/hrm/leave-requests",
      detail: (id: string) => `/hrm/leave-requests/${id}`,
      approve: (id: string) => `/hrm/leave-requests/${id}/approve`,
      reject: (id: string) => `/hrm/leave-requests/${id}/reject`,
      cancel: (id: string) => `/hrm/leave-requests/${id}/cancel`,
    },
    shiftExchanges: {
      list: "/hrm/shift-exchanges",
      detail: (id: string) => `/hrm/shift-exchanges/${id}`,
      decision: (id: string) => `/hrm/shift-exchanges/${id}/decision`,
      cancel: (id: string) => `/hrm/shift-exchanges/${id}/cancel`,
    },
    payroll: {
      policies: "/hrm/payroll/policies",
      runs: "/hrm/payroll/runs",
      runDetail: (id: string) => `/hrm/payroll/runs/${id}`,
      deleteRun: (id: string) => `/hrm/payroll/runs/${id}`,
      calculate: (id: string) => `/hrm/payroll/runs/${id}/calculate`,
      approve: (id: string) => `/hrm/payroll/runs/${id}/approve`,
      cancel: (id: string) => `/hrm/payroll/runs/${id}/cancel`,
      adjustments: (id: string) => `/hrm/payroll/runs/${id}/adjustments`,
      adjustment: (id: string, adjustmentId: string) =>
        `/hrm/payroll/runs/${id}/adjustments/${adjustmentId}`,
    },
    payouts: {
      providers: "/hrm/payouts/providers",
      list: "/hrm/payouts",
      create: "/hrm/payouts",
      detail: (id: string) => `/hrm/payouts/${id}`,
      verify: (id: string) => `/hrm/payouts/${id}/verify`,
      cancel: (id: string) => `/hrm/payouts/${id}/cancel`,
      delete: (id: string) => `/hrm/payouts/${id}`,
    },
    notifications: {
      list: "/hrm/notifications",
      read: (id: string) => `/hrm/notifications/${id}/read`,
      readAll: "/hrm/notifications/read-all",
    },
    shiftTokens: {
      preview: (token: string) => `/hrm/shift-tokens/${encodeURIComponent(token)}`,
      respond: (token: string) => `/hrm/shift-tokens/${encodeURIComponent(token)}/respond`,
    },
    payoutTokens: {
      preview: (token: string) => `/hrm/payout-tokens/${encodeURIComponent(token)}`,
      confirm: (token: string) => `/hrm/payout-tokens/${encodeURIComponent(token)}/confirm`,
      cancel: (token: string) => `/hrm/payout-tokens/${encodeURIComponent(token)}/cancel`,
    },
  },

  /** HRM — employee self-service */
  hrmMe: {
    dashboard: "/hrm/me/dashboard",
    profile: "/hrm/me/profile",
    schedules: "/hrm/me/schedules",
    attendance: "/hrm/me/attendance",
    clockIn: "/hrm/me/attendance/clock-in",
    clockOut: "/hrm/me/attendance/clock-out",
    holidays: "/hrm/me/holidays",
    leaveTypes: "/hrm/me/leave-types",
    leaveBalances: "/hrm/me/leave-balances",
    leaveRequests: "/hrm/me/leave-requests",
    leaveRequestCancel: (id: string) => `/hrm/me/leave-requests/${id}/cancel`,
    directory: "/hrm/me/directory",
    shiftExchangeCalendar: "/hrm/me/shift-exchanges/calendar",
    shiftExchangeColleagues: "/hrm/me/shift-exchanges/colleagues",
    shiftExchangeColleagueDetail: (id: string) =>
      `/hrm/me/shift-exchanges/colleagues/${id}`,
    shiftExchanges: "/hrm/me/shift-exchanges",
    shiftExchangeCancel: (id: string) => `/hrm/me/shift-exchanges/${id}/cancel`,
    payslips: "/hrm/me/payslips",
    payslip: (id: string) => `/hrm/me/payslips/${id}`,
    performance: "/hrm/me/performance",
    activity: "/hrm/me/activity",
    notifications: "/hrm/me/notifications",
    notificationRead: (id: string) => `/hrm/me/notifications/${id}/read`,
    notificationsReadAll: "/hrm/me/notifications/read-all",
  },

  /** Salesman workspace (designated employees with the salesman permission). */
  salesman: {
    me: "/salesman/me",
    dashboard: "/salesman/dashboard",
    performance: "/salesman/performance",
    customers: "/salesman/customers",
    assistedRegister: "/salesman/customers/assisted",
    followups: "/salesman/followups",
    followup: (id: number | string) => `/salesman/followups/${id}`,
  },

  /** Admin Salesman Management (admin-only). */
  adminSalesmen: {
    candidates: "/admin/salesmen/candidates",
    directory: "/admin/salesmen/directory",
    list: "/admin/salesmen",
    leaderboard: "/admin/salesmen/leaderboard",
    settings: "/admin/salesmen/performance-settings",
    followups: "/admin/salesmen/followups",
    followup: (id: number | string) => `/admin/salesmen/followups/${id}`,
    customers: "/admin/salesmen/customers",
    detail: (id: string) => `/admin/salesmen/${id}`,
    orders: (id: string) => `/admin/salesmen/${id}/orders`,
    assign: (employeeId: string) => `/admin/salesmen/${employeeId}/assign`,
    remove: (employeeId: string) => `/admin/salesmen/${employeeId}`,
  },
} as const;