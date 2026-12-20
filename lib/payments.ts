import type {
  OrderPaymentStatus,
  OrderRecord,
  PaymentRecord,
  PaymentStatus,
} from "@/lib/api/types";

export type PaymentOutcomeStatus = "success" | "failed" | "cancelled" | "pending";

/** Normalise backend payment / order payment status values into a small UI-friendly set. */
export function normalizePaymentStatus(value?: string | null): PaymentOutcomeStatus {
  const v = String(value ?? "").toLowerCase().trim();
  if (v === "success" || v === "paid" || v === "completed") return "success";
  if (v === "cancelled" || v === "canceled") return "cancelled";
  if (v === "failed") return "failed";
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
  const value = String(status ?? "").toLowerCase().trim();
  switch (value) {
    case "":
      return "Unknown";
    case "awaiting_payment":
      return "Awaiting payment";
    case "pending":
      return "Pending";
    case "paid":
      return "Paid";
    case "failed":
      return "Payment failed";
    case "cancelled":
      return "Cancelled";
    case "shipped":
      return "Shipped";
    case "completed":
      return "Completed";
    default:
      return value
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());
  }
}

export function paymentStatusLabel(status?: string | null): string {
  switch (normalizePaymentStatus(status)) {
    case "success":
      return "Paid";
    case "failed":
      return "Payment failed";
    case "cancelled":
      return "Payment cancelled";
    default:
      return "Payment pending";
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
}): boolean {
  if (normalizePaymentStatus(order.payment_status) === "success") return false;
  const status = String(order.status ?? "").toLowerCase().trim();
  return status === "awaiting_payment" || status === "pending" || status === "failed";
}

/* ---------------- My Orders filters ---------------- */

export type OrderFilterKey = "all" | "pending" | "paid" | "shipped" | "completed" | "cancelled";

export const ORDER_FILTERS: { key: OrderFilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Unpaid" },
  { key: "paid", label: "Paid" },
  { key: "shipped", label: "Shipped" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

/** Bucket an order into one of the dashboard filter groups. */
export function orderGroupKey(order: {
  status?: string | null;
  payment_status?: string | null;
}): Exclude<OrderFilterKey, "all"> {
  const status = String(order.status ?? "").toLowerCase().trim();
  if (status === "cancelled") return "cancelled";
  if (status === "completed") return "completed";
  if (status === "shipped") return "shipped";
  if (status === "paid") return "paid";
  return "pending";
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
  return {
    orderNumber: payment.order?.order_number ?? null,
    orderId: payment.order?.id ?? payment.order_id ?? null,
    orderStatus: payment.order?.status ?? null,
    orderPaymentStatus: payment.order?.payment_status ?? null,
    amount: payment.amount,
    currency: payment.currency,
    method: payment.payment_method,
    transactionId: payment.transaction_id,
    paidAt: payment.paid_at,
    createdAt: payment.created_at,
    status: normalizePaymentStatus(payment.status),
  };
}

export function paymentSummaryFromOrder(order: OrderRecord): PaymentSummary {
  return {
    orderNumber: order.order_number,
    orderId: order.id,
    orderStatus: order.status,
    orderPaymentStatus: order.payment_status,
    amount: order.total,
    currency: order.currency,
    method: order.payment_method_code,
    transactionId: order.transaction_id,
    paidAt: order.paid_at,
    createdAt: order.created_at,
    status: normalizePaymentStatus(order.payment_status),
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
