import type {
  OrderPaymentStatus,
  OrderRecord,
  PaymentRecord,
  PaymentStatus,
} from "@/lib/api/types";

export type PaymentOutcomeStatus = "success" | "failed" | "cancelled" | "pending";

export type OrderLifecycleStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

/** Normalise backend payment / order payment status values into a small UI-friendly set. */
export function normalizePaymentStatus(value?: string | null): PaymentOutcomeStatus {
  const v = String(value ?? "").toLowerCase().trim();
  if (v === "success" || v === "paid" || v === "completed") return "success";
  if (v === "cancelled" || v === "canceled" || v === "cancel") return "cancelled";
  if (v === "failed") return "failed";
  return "pending";
}

/**
 * Normalise order lifecycle statuses. Every new order starts `pending`; a salesman
 * confirms it (`confirmed`) before fulfillment (shipped → delivered). Online payment
 * success never advances this lifecycle. Legacy aliases map onto the canonical set.
 */
export function normalizeOrderStatus(value?: string | null): OrderLifecycleStatus {
  const v = String(value ?? "").toLowerCase().trim();
  if (v === "cancelled" || v === "canceled" || v === "cancel" || v === "failed") {
    return "cancelled";
  }
  if (v === "delivered" || v === "completed") return "delivered";
  if (v === "shipped" || v === "out_for_delivery") return "shipped";
  if (v === "confirmed") return "confirmed";
  return "pending";
}

export function isCodOrder(order: {
  payment_method_code?: string | null;
  payment_method?: string | null;
  transaction_id?: string | null;
}): boolean {
  const method = String(order.payment_method_code ?? order.payment_method ?? "")
    .toLowerCase()
    .trim();
  if (method === "cod" || method === "cash_on_delivery" || method === "cash-on-delivery") {
    return true;
  }
  return Boolean(order.transaction_id && String(order.transaction_id).toUpperCase().startsWith("COD-"));
}

/**
 * Effective payment status for an order.
 * Cash on Delivery stays unpaid (`pending`) until the order is delivered; only then
 * does the payment become `success`.
 */
export function effectivePaymentStatus(order: {
  payment_status?: string | null;
  status?: string | null;
  payment_method_code?: string | null;
  payment_method?: string | null;
  transaction_id?: string | null;
}): PaymentOutcomeStatus {
  const raw = normalizePaymentStatus(order.payment_status);
  if (!isCodOrder(order)) return raw;

  const orderStatus = normalizeOrderStatus(order.status);
  if (orderStatus === "delivered") return "success";
  if (raw === "failed" || raw === "cancelled") return raw;
  if (orderStatus === "cancelled") return "cancelled";
  return "pending";
}

/** Effective payment status for a payment record (uses the linked order for COD). */
export function effectivePaymentStatusForPayment(payment: {
  status?: string | null;
  payment_method?: string | null;
  order?: {
    status?: string | null;
    payment_method_code?: string | null;
  } | null;
}): PaymentOutcomeStatus {
  const raw = normalizePaymentStatus(payment.status);
  const method = String(payment.payment_method ?? payment.order?.payment_method_code ?? "")
    .toLowerCase()
    .trim();
  if (method !== "cod" && method !== "cash_on_delivery" && method !== "cash-on-delivery") {
    return raw;
  }

  const orderStatus = normalizeOrderStatus(payment.order?.status);
  if (orderStatus === "delivered") return "success";
  if (raw === "failed" || raw === "cancelled") return raw;
  if (orderStatus === "cancelled") return "cancelled";
  return "pending";
}

export function paymentMethodLabel(code?: string | null): string {
  const value = String(code ?? "").trim();
  if (!value) return "—";
  switch (value.toLowerCase()) {
    case "stripe":
      return "Stripe";
    case "sslcommerz":
      return "SSLCommerz";
    case "cod":
      return "Cash on Delivery";
    case "razorpay":
      return "Razorpay";
    default:
      return value.charAt(0).toUpperCase() + value.slice(1);
  }
}

export function orderStatusLabel(status?: string | null): string {
  const normalized = normalizeOrderStatus(status);
  switch (normalized) {
    case "confirmed":
      return "Confirmed";
    case "shipped":
      return "Shipped";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    default:
      return "Pending";
  }
}

export function paymentStatusLabel(status?: string | null): string {
  switch (normalizePaymentStatus(status)) {
    case "success":
      return "Paid";
    case "failed":
      return "Failed";
    case "cancelled":
      return "Cancelled";
    default:
      return "Unpaid";
  }
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Orders that can still be paid online through POST /payments/checkout.
 * Cancelled and already-paid orders are rejected by the backend.
 */
export function isOrderPayable(order: {
  status?: string | null;
  payment_status?: string | null;
  payment_method_code?: string | null;
  payment_method?: string | null;
  transaction_id?: string | null;
}): boolean {
  if (isCodOrder(order)) return false;
  const rawStatus = String(order.status ?? "").toLowerCase().trim();
  if (rawStatus === "failed") return true;
  if (normalizeOrderStatus(order.status) !== "pending") return false;
  const paymentStatus = normalizePaymentStatus(order.payment_status);
  return paymentStatus !== "success" && paymentStatus !== "cancelled";
}

/* ---------------- My Orders filters ---------------- */

export type OrderFilterKey = "all" | OrderLifecycleStatus;

export const ORDER_FILTERS: { key: OrderFilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

/** Bucket an order into one of the dashboard filter groups. */
export function orderGroupKey(order: {
  status?: string | null;
}): Exclude<OrderFilterKey, "all"> {
  return normalizeOrderStatus(order.status);
}

/* ---------------- Payment summaries ---------------- */

export interface PaymentSummary {
  orderNumber: string | null;
  orderId: number | null;
  orderStatus: string | null;
  orderPaymentStatus: string | null;
  amount: number | null;
  currency: string | null;
  method: string | null;
  transactionId: string | null;
  paidAt: string | null;
  createdAt: string | null;
  status: PaymentOutcomeStatus;
}

export function paymentSummaryFromPayment(payment: PaymentRecord): PaymentSummary {
  const status = effectivePaymentStatusForPayment(payment);
  const orderPaymentStatus = payment.order
    ? effectivePaymentStatus({
        payment_status: payment.order.payment_status,
        status: payment.order.status,
        payment_method_code: payment.order.payment_method_code ?? payment.payment_method,
        transaction_id: payment.transaction_id,
      })
    : null;
  return {
    orderNumber: payment.order?.order_number ?? null,
    orderId: payment.order?.id ?? payment.order_id ?? null,
    orderStatus: payment.order?.status ?? null,
    orderPaymentStatus,
    amount: payment.amount,
    currency: payment.currency,
    method: payment.payment_method,
    transactionId: payment.transaction_id,
    paidAt: payment.paid_at,
    createdAt: payment.created_at,
    status,
  };
}

export function paymentSummaryFromOrder(order: OrderRecord): PaymentSummary {
  const status = effectivePaymentStatus(order);
  return {
    orderNumber: order.order_number,
    orderId: order.id,
    orderStatus: order.status,
    orderPaymentStatus: status,
    amount: order.total,
    currency: order.currency,
    method: order.payment_method_code,
    transactionId: order.transaction_id,
    paidAt: order.paid_at,
    createdAt: order.created_at,
    status,
  };
}

/** Whether a payment result still allows retrying payment for its order. */
export function canRetryPayment(
  summary: Pick<PaymentSummary, "orderStatus" | "orderPaymentStatus">,
): boolean {
  if (!summary.orderStatus) return false;
  return isOrderPayable({
    status: summary.orderStatus,
    payment_status: summary.orderPaymentStatus,
  });
}

/* ---------------- Pending payment reference (redirect resilience) ---------------- */

export interface PendingPaymentReference {
  orderNumber: string | null;
  orderId: number | null;
  method: string | null;
  startedAt: number;
}

const PENDING_PAYMENT_KEY = "vestra_pending_payment";
const PENDING_PAYMENT_EVENT = "vestra:pending-payment";
const PENDING_PAYMENT_TTL_MS = 6 * 60 * 60 * 1000;

/** Remember the order being paid before leaving the site for the payment gateway. */
export function rememberPendingPayment(
  reference: Omit<PendingPaymentReference, "startedAt"> & { startedAt?: number },
): void {
  if (typeof window === "undefined") return;
  try {
    const payload: PendingPaymentReference = {
      orderNumber: reference.orderNumber ?? null,
      orderId: reference.orderId ?? null,
      method: reference.method ?? null,
      startedAt: reference.startedAt ?? Date.now(),
    };
    window.localStorage.setItem(PENDING_PAYMENT_KEY, JSON.stringify(payload));
    window.dispatchEvent(new Event(PENDING_PAYMENT_EVENT));
  } catch {
    // Storage can be unavailable (private mode / quota) — the URL params still cover most returns.
  }
}

/** Subscribe to pending-payment reference changes (same-tab custom event + cross-tab storage). */
export function subscribePendingPayment(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener(PENDING_PAYMENT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(PENDING_PAYMENT_EVENT, onChange);
  };
}

/**
 * Stable snapshot (order number) for `useSyncExternalStore` — returns a primitive so React can
 * compare snapshots without re-rendering in a loop.
 */
export function pendingOrderNumberSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PENDING_PAYMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingPaymentReference> | null;
    if (!parsed || typeof parsed.startedAt !== "number") return null;
    if (Date.now() - parsed.startedAt > PENDING_PAYMENT_TTL_MS) return null;
    return typeof parsed.orderNumber === "string" ? parsed.orderNumber : null;
  } catch {
    return null;
  }
}

export function readPendingPayment(): PendingPaymentReference | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PENDING_PAYMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingPaymentReference> | null;
    if (!parsed || typeof parsed.startedAt !== "number") return null;
    if (Date.now() - parsed.startedAt > PENDING_PAYMENT_TTL_MS) {
      window.localStorage.removeItem(PENDING_PAYMENT_KEY);
      return null;
    }
    return {
      orderNumber: typeof parsed.orderNumber === "string" ? parsed.orderNumber : null,
      orderId: typeof parsed.orderId === "number" ? parsed.orderId : null,
      method: typeof parsed.method === "string" ? parsed.method : null,
      startedAt: parsed.startedAt,
    };
  } catch {
    return null;
  }
}

export function clearPendingPayment(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PENDING_PAYMENT_KEY);
    window.dispatchEvent(new Event(PENDING_PAYMENT_EVENT));
  } catch {
    // ignore
  }
}

export type { OrderPaymentStatus, PaymentStatus };
