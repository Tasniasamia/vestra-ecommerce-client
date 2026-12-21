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
} as const;