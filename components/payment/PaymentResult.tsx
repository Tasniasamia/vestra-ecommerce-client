"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  RefreshCw,
  ShoppingBag,
  X,
  XCircle,
} from "lucide-react";
import { ItemVariantMeta } from "@/components/product/ItemVariantMeta";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import {
  resolvePaymentGateway,
  useOrderDetail,
  usePaymentReturnVerification,
} from "@/hooks/api/use-orders";
import { getApiErrorMessage } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import type { CartRecord, OrderRecord } from "@/lib/api/types";
import { useBag } from "@/lib/bag";
import {
  clearPendingPayment,
  formatDateTime,
  normalizeOrderStatus,
  orderStatusLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  pendingOrderNumberSnapshot,
  subscribePendingPayment,
  type PaymentOutcomeStatus,
  type PaymentSummary,
} from "@/lib/payments";

export type PaymentResultMode = "success" | "failed" | "cancel";

type DisplayState =
  | "loading"
  | "success"
  | "cod_placed"
  | "pending"
  | "failed"
  | "cancelled"
  | "missing"
  | "error";

const subscribeToClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;
const getServerNullSnapshot = () => null;

const primaryButtonClass =
  "btn-primary inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-5 py-3 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-ink/15 bg-white px-5 py-3 text-sm font-medium text-ink transition-colors duration-200 ease-vestra hover:bg-nav disabled:cursor-not-allowed disabled:opacity-50";

function ordersHref(orderNumber?: string | null) {
  return orderNumber
    ? `/user/orders?order=${encodeURIComponent(orderNumber)}`
    : "/user/orders";
}

function ResultShell({ children }: { children: ReactNode }) {
  return (
    <section className="container-vestra py-8 md:py-12">
      <div className="mx-auto max-w-3xl">
        <div className="overflow-hidden rounded-xl border border-ink/10 bg-white shadow-[0_12px_36px_rgba(24,34,45,0.05)]">
          <div className="flex items-center justify-between gap-4 border-b border-border bg-nav/80 px-6 py-4 sm:px-8">
            <div>
              <p className="text-[10.5px] font-medium tracking-[0.2em] text-muted uppercase">
                VESTRA · Secure Checkout
              </p>
              <p className="font-wordmark mt-1 text-[1.05rem] leading-none tracking-[0.04em] text-ink">
                VESTRA
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3 py-1 text-[10px] font-medium tracking-[0.12em] text-muted uppercase">
              <Lock className="size-3" />
              Encrypted
            </span>
          </div>
          <div className="px-6 py-8 sm:px-8 sm:py-10">{children}</div>
        </div>
        <p className="mt-5 text-center text-[11px] tracking-[0.14em] text-muted uppercase">
          Payments are processed securely by Stripe &amp; SSLCommerz
        </p>
      </div>
    </section>
  );
}

function LoadingView({ referenceLabel }: { referenceLabel?: string | null }) {
  return (
    <ResultShell>
      <div className="flex flex-col items-center py-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-full border border-ink/10 bg-nav text-ink">
          <Loader2 className="size-6 animate-spin" />
        </span>
        <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-muted uppercase">
          Confirming with gateway
        </p>
        <h1 className="mt-2 text-[28px] leading-[1.12] font-normal tracking-[-0.03em] text-ink sm:text-[34px]">
          Verifying your payment
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
          Please wait while we confirm this transaction with the payment gateway. Don&apos;t
          close this window.
        </p>
        {referenceLabel && (
          <p className="mt-4 text-[11px] tracking-[0.08em] break-all text-muted">
            {referenceLabel}
          </p>
        )}
      </div>
    </ResultShell>
  );
}

/** Suspense fallback shown while the result page reads its query string. */
export function PaymentResultSkeleton() {
  return <LoadingView />;
}

function SummaryRows({ summary }: { summary: PaymentSummary }) {
  const { formatPrice } = usePreferences();
  const rows: { label: string; value: ReactNode }[] = [];

  if (summary.orderNumber) {
    rows.push({
      label: "Order number",
      value: <span className="font-medium text-ink">{summary.orderNumber}</span>,
    });
  }
  if (summary.method) {
    rows.push({ label: "Payment method", value: paymentMethodLabel(summary.method) });
  }
  if (summary.amount != null) {
    rows.push({
      label: "Amount",
      value: (
        <span className="font-medium text-ink tabular-nums">
          {formatPrice(summary.amount, summary.currency ?? "USD")}
        </span>
      ),
    });
  }
  if (summary.orderStatus) {
    rows.push({ label: "Order status", value: orderStatusLabel(summary.orderStatus) });
  }
  if (summary.orderPaymentStatus) {
    rows.push({
      label: "Payment",
      value: paymentStatusLabel(summary.orderPaymentStatus),
    });
  }
  if (summary.transactionId) {
    rows.push({
      label: "Transaction ID",
      value: (
        <span className="text-[11px] tracking-wide break-all text-ink/75">
          {summary.transactionId}
        </span>
      ),
    });
  }
  if (summary.paidAt) {
    rows.push({ label: "Paid on", value: formatDateTime(summary.paidAt) });
  } else if (summary.createdAt) {
    rows.push({ label: "Initiated on", value: formatDateTime(summary.createdAt) });
  }

  if (rows.length === 0) return null;

  return (
    <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-3 rounded-lg border border-ink/10 bg-nav/40 p-5 text-sm sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-xs text-muted">{row.label}</dt>
          <dd className="m-0 text-right text-sm text-ink">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function OrderBreakdown({ order }: { order: OrderRecord }) {
  const { localize, formatPrice } = usePreferences();
  const items = order.items ?? [];
  const shippingParts = [
    order.shipping_address,
    order.shipping_city,
    order.shipping_state,
    order.shipping_zip,
    order.shipping_country,
  ].filter(Boolean);

  return (
    <div className="mt-6 rounded-lg border border-ink/10 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-sm font-medium text-ink">Items in this order</h2>
        <span className="text-[11px] tracking-[0.12em] text-muted uppercase">
          {order.order_number}
        </span>
      </div>

      {items.length > 0 && (
        <ul className="mt-4 space-y-3.5">
          {items.map((item) => {
            const name = localize(item.product_name) || item.product_slug || "Product";
            return (
              <li key={item.id} className="flex items-center gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.thumbnail_url || "/demo-assets/products/source-hoodie.webp"}
                  alt=""
                  className="h-16 w-14 shrink-0 rounded-md bg-ink/5 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-sm font-medium text-ink">{name}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                    <ItemVariantMeta size={item.size} color={item.color} fallback="" />
                    <span>Qty {item.quantity}</span>
                  </div>
                </div>
                <span className="text-sm text-ink tabular-nums">
                  {formatPrice(item.line_total, order.currency)}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
        <div className="flex justify-between">
          <span className="text-muted">Subtotal</span>
          <span className="tabular-nums">{formatPrice(order.subtotal, order.currency)}</span>
        </div>
        {Number(order.shipping_fee) > 0 && (
          <div className="flex justify-between">
            <span className="text-muted">Shipping</span>
            <span className="tabular-nums">
              {formatPrice(Number(order.shipping_fee), order.currency)}
            </span>
          </div>
        )}
        <div className="flex justify-between font-medium text-ink">
          <span>Total</span>
          <span className="tabular-nums">{formatPrice(order.total, order.currency)}</span>
        </div>
      </div>

      {shippingParts.length > 0 && (
        <div className="mt-4 border-t border-border pt-4">
          <p className="m-0 text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
            Shipping to
          </p>
          <p className="m-0 mt-1.5 text-xs leading-relaxed text-ink/80">
            {[order.customer_name, ...shippingParts].filter(Boolean).join(", ")}
          </p>
        </div>
      )}
    </div>
  );
}

function CodOrderPlacedModal({
  orderNumber,
  onClose,
}: {
  orderNumber?: string | null;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cod-order-placed-title"
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-ink/10 bg-white p-6 text-center shadow-[0_24px_70px_rgba(24,34,45,0.22)] sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-3.5 right-3.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-nav hover:text-ink"
        >
          <X className="size-4" />
        </button>

        <span className="mx-auto flex size-14 items-center justify-center rounded-full border border-emerald-600/15 bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-7" />
        </span>
        <p className="mt-5 text-[11px] font-medium tracking-[0.2em] text-emerald-700 uppercase">
          Cash on Delivery
        </p>
        <h2
          id="cod-order-placed-title"
          className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-ink"
        >
          Order has been placed
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {orderNumber ? (
            <>
              Your order <span className="font-medium text-ink">{orderNumber}</span> has been
              placed successfully.
            </>
          ) : (
            "Your order has been placed successfully."
          )}{" "}
          Pay cash when it is delivered — payment stays unpaid until delivery.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link href={ordersHref(orderNumber)} className={primaryButtonClass}>
            View my orders
            <ArrowRight className="size-4" />
          </Link>
          <Link href="/product" className={secondaryButtonClass}>
            <ShoppingBag className="size-4" />
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function PaymentResult({ mode }: { mode: PaymentResultMode }) {
  const qc = useQueryClient();
  const { clear: clearBag } = useBag();
  const cartClearedRef = useRef(false);
  const [codPopupOpen, setCodPopupOpen] = useState(true);
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") ?? searchParams.get("sessionId");
  const tranId = searchParams.get("tran_id") ?? searchParams.get("tranId");
  const valId = searchParams.get("val_id") ?? searchParams.get("valId");
  const statusParam = searchParams.get("status");
  const methodParam = (searchParams.get("method") ?? "").toLowerCase();
  const urlOrder =
    searchParams.get("order") ??
    searchParams.get("order_number") ??
    searchParams.get("orderNumber");

  const hasUrlReference = Boolean(sessionId || tranId || urlOrder);

  // Stripe's cancel URL carries no reference, and custom gateway URLs may omit params.
  // Fall back to the order remembered right before leaving for the gateway.
  const isClient = useSyncExternalStore(subscribeToClient, getClientSnapshot, getServerSnapshot);
  const pendingOrder = useSyncExternalStore(
    subscribePendingPayment,
    pendingOrderNumberSnapshot,
    getServerNullSnapshot,
  );
  const effectiveOrder = urlOrder || pendingOrder;

  // Only send a status hint when it helps the backend settle a failed/cancelled return;
  // a success is never assumed from the URL — the backend verifies it with the gateway.
  const statusHint = tranId
    ? statusParam ||
      (mode === "failed" ? "FAILED" : mode === "cancel" ? "CANCELLED" : undefined)
    : undefined;

  const verificationParams = useMemo(
    () => ({
      sessionId,
      tranId,
      orderNumber: effectiveOrder,
      status: statusHint,
      valId,
    }),
    [sessionId, tranId, effectiveOrder, statusHint, valId],
  );

  const gateway = resolvePaymentGateway(verificationParams);
  const verification = usePaymentReturnVerification(verificationParams, {
    // Only a success return is worth polling for a pending → settled transition.
    waitForPending: mode === "success",
  });

  const data = verification.data;
  const orderNumber = data?.orderNumber ?? effectiveOrder ?? null;

  const detailQuery = useOrderDetail(
    orderNumber,
    Boolean(orderNumber && gateway !== "order" && data),
  );
  const order = data?.order ?? detailQuery.data?.order ?? null;

  const codFlow =
    methodParam === "cod" ||
    data?.method?.toLowerCase() === "cod" ||
    order?.payment_method_code?.toLowerCase() === "cod" ||
    Boolean(data?.transactionId?.toUpperCase().startsWith("COD-")) ||
    Boolean(order?.transaction_id?.toUpperCase().startsWith("COD-"));
  const codDelivered = Boolean(order && normalizeOrderStatus(order.status) === "delivered");
  const codPlaced =
    Boolean(data) &&
    mode === "success" &&
    codFlow &&
    !codDelivered &&
    (data?.status === "pending" || data?.status === "success");
  const orderPlaced = data?.status === "success" || codPlaced;

  // Successful payment (gateway or COD order placed): the backend clears the cart — mirror that
  // immediately in the cached cart, local styling bag and order lists.
  useEffect(() => {
    if (!orderPlaced || cartClearedRef.current) return;
    cartClearedRef.current = true;
    clearPendingPayment();
    clearBag();
    qc.setQueryData<CartRecord>(queryKeys.cart.detail(), (old) =>
      old ? { ...old, items: [], subtotal: 0, item_count: 0 } : old,
    );
    void qc.invalidateQueries({ queryKey: queryKeys.cart.all });
    void qc.invalidateQueries({ queryKey: queryKeys.orders.all });
    void qc.invalidateQueries({ queryKey: queryKeys.payments.all });
  }, [orderPlaced, clearBag, qc]);

  const ready = hasUrlReference || isClient;
  const verifying = gateway !== "none" && verification.isLoading;

  let display: DisplayState;
  if (!ready || verifying) {
    display = "loading";
  } else if (gateway === "none") {
    display =
      mode === "success" ? "missing" : mode === "cancel" ? "cancelled" : "failed";
  } else if (verification.isError && !data) {
    display = "error";
  } else if (!data) {
    display = "loading";
  } else {
    const resolved: PaymentOutcomeStatus = data.status;
    if (codPlaced) display = "cod_placed";
    else if (resolved === "success") display = "success";
    else if (resolved === "failed") display = "failed";
    else if (resolved === "cancelled") display = "cancelled";
    else display = mode === "success" ? "pending" : mode === "cancel" ? "cancelled" : "failed";
  }

  const errorMessage = verification.isError
    ? getApiErrorMessage(verification.error, "We couldn't verify this payment with the gateway.")
    : "";

  const summary: PaymentSummary | null = data
    ? {
        ...data,
        orderNumber: data.orderNumber ?? effectiveOrder ?? null,
      }
    : null;

  const fallbackSummary: PaymentSummary | null =
    !summary && orderNumber
      ? {
          orderNumber,
          orderId: null,
          orderStatus: null,
          orderPaymentStatus: null,
          amount: null,
          currency: null,
          method: null,
          transactionId: null,
          paidAt: null,
          createdAt: null,
          status: "pending",
        }
      : null;

  const shownSummary = display === "error" || display === "missing" ? null : summary;
  const referenceLabel = tranId
    ? `Transaction ${tranId}`
    : sessionId
      ? `Session ${sessionId}`
      : orderNumber
        ? `Order ${orderNumber}`
        : null;

  const refreshing = verification.isFetching;

  /* ---------------- Loading ---------------- */
  if (display === "loading") {
    return <LoadingView referenceLabel={referenceLabel} />;
  }

  /* ---------------- COD order placed (payment stays unpaid until delivery) ---------------- */
  if (display === "cod_placed") {
    return (
      <>
        {codPopupOpen && (
          <CodOrderPlacedModal
            orderNumber={orderNumber}
            onClose={() => setCodPopupOpen(false)}
          />
        )}
        <ResultShell>
          <div className="flex flex-col items-center text-center">
            <span className="flex size-14 items-center justify-center rounded-full border border-emerald-600/15 bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="size-7" />
            </span>
            <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-emerald-700 uppercase">
              Order placed
            </p>
            <h1 className="mt-2 text-[28px] leading-[1.12] font-normal tracking-[-0.03em] text-ink sm:text-[34px]">
              Thank you for your order
            </h1>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
              Your order has been placed successfully. Cash on Delivery — payment stays unpaid
              until the order is delivered.
            </p>
          </div>

          {shownSummary && <SummaryRows summary={shownSummary} />}
          {order && <OrderBreakdown order={order} />}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href={ordersHref(orderNumber)} className={primaryButtonClass}>
              View my orders
              <ArrowRight className="size-4" />
            </Link>
            <Link href="/product" className={secondaryButtonClass}>
              <ShoppingBag className="size-4" />
              Continue shopping
            </Link>
          </div>
        </ResultShell>
      </>
    );
  }

  /* ---------------- Success ---------------- */
  if (display === "success") {
    return (
      <ResultShell>
        <div className="flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-emerald-600/15 bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="size-7" />
          </span>
          <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-emerald-700 uppercase">
            Payment received
          </p>
          <h1 className="mt-2 text-[28px] leading-[1.12] font-normal tracking-[-0.03em] text-ink sm:text-[34px]">
            Payment confirmed
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            Thank you — your payment was received and your order is confirmed. A confirmation
            has been recorded on your account.
          </p>
        </div>

        {shownSummary && <SummaryRows summary={shownSummary} />}
        {order && <OrderBreakdown order={order} />}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={ordersHref(orderNumber)} className={primaryButtonClass}>
            View my orders
            <ArrowRight className="size-4" />
          </Link>
          <Link href="/product" className={secondaryButtonClass}>
            <ShoppingBag className="size-4" />
            Continue shopping
          </Link>
        </div>
      </ResultShell>
    );
  }

  /* ---------------- Pending ---------------- */
  if (display === "pending") {
    return (
      <ResultShell>
        <div className="flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-ink/10 bg-nav text-ink">
            <Clock className="size-6" />
          </span>
          <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-muted uppercase">
            Awaiting confirmation
          </p>
          <h1 className="mt-2 text-[28px] leading-[1.12] font-normal tracking-[-0.03em] text-ink sm:text-[34px]">
            Payment is still processing
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            We haven&apos;t received final confirmation from the payment gateway yet. This
            usually takes a moment — refresh the status below. If you completed the payment,
            your order will be confirmed automatically.
          </p>
        </div>

        {shownSummary && <SummaryRows summary={shownSummary} />}
        {order && <OrderBreakdown order={order} />}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => verification.refetch()}
            disabled={refreshing}
            className={primaryButtonClass}
          >
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Checking..." : "Refresh status"}
          </button>
          <Link href={ordersHref(orderNumber)} className={secondaryButtonClass}>
            View my orders
          </Link>
        </div>
      </ResultShell>
    );
  }

  /* ---------------- Failed / Cancelled ---------------- */
  if (display === "failed" || display === "cancelled") {
    const cancelled = display === "cancelled";
    const orderCancelled =
      normalizeOrderStatus(order?.status ?? shownSummary?.orderStatus) === "cancelled";

    let description: string;
    if (orderCancelled) {
      description = cancelled
        ? "This checkout was cancelled and the order is now closed. No payment was taken — place a new order whenever you're ready."
        : "This payment did not complete and the order is now closed. No payment was taken — place a new order whenever you're ready.";
    } else {
      description = cancelled
        ? "This checkout was cancelled before payment was completed. No payment was taken."
        : "The payment gateway could not complete this transaction. No payment was taken for this attempt. If you believe you were charged, please contact support with the reference below.";
    }

    return (
      <ResultShell>
        <div className="flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-rose-600/15 bg-rose-50 text-rose-600">
            <XCircle className="size-7" />
          </span>
          <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-rose-700 uppercase">
            {cancelled ? "Checkout cancelled" : "Payment unsuccessful"}
          </p>
          <h1 className="mt-2 text-[28px] leading-[1.12] font-normal tracking-[-0.03em] text-ink sm:text-[34px]">
            {cancelled ? "Payment cancelled" : "Payment failed"}
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">{description}</p>
        </div>

        {shownSummary && <SummaryRows summary={shownSummary} />}
        {order && <OrderBreakdown order={order} />}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={ordersHref(orderNumber)} className={primaryButtonClass}>
            <CreditCard className="size-4" />
            View my orders
            <ArrowRight className="size-4" />
          </Link>
          <Link href="/product" className={secondaryButtonClass}>
            <ShoppingBag className="size-4" />
            Continue shopping
          </Link>
        </div>
      </ResultShell>
    );
  }

  /* ---------------- Verification error ---------------- */
  if (display === "error") {
    return (
      <ResultShell>
        <div className="flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-full border border-rose-600/15 bg-rose-50 text-rose-600">
            <AlertCircle className="size-7" />
          </span>
          <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-rose-700 uppercase">
            Verification issue
          </p>
          <h1 className="mt-2 text-[28px] leading-[1.12] font-normal tracking-[-0.03em] text-ink sm:text-[34px]">
            We couldn&apos;t verify this payment
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
            {errorMessage ||
              "The payment gateway did not respond as expected. If money left your account, it will be reconciled automatically — you can also retry the check below."}
          </p>
          {referenceLabel && (
            <p className="mt-4 text-[11px] tracking-[0.08em] break-all text-muted">
              {referenceLabel}
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => verification.refetch()}
            disabled={refreshing}
            className={primaryButtonClass}
          >
            <RefreshCw className={`size-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Checking..." : "Try again"}
          </button>
          <Link href={ordersHref(orderNumber)} className={secondaryButtonClass}>
            View my orders
          </Link>
          <Link href="/product" className={secondaryButtonClass}>
            Continue shopping
          </Link>
        </div>
      </ResultShell>
    );
  }

  /* ---------------- Missing reference (success URL without any reference) ---------------- */
  return (
    <ResultShell>
      <div className="flex flex-col items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full border border-ink/10 bg-nav text-ink">
          <AlertCircle className="size-6" />
        </span>
        <p className="mt-6 text-[11px] font-medium tracking-[0.2em] text-muted uppercase">
          Payment status
        </p>
        <h1 className="mt-2 text-[28px] leading-[1.12] font-normal tracking-[-0.03em] text-ink sm:text-[34px]">
          No payment reference found
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
          We couldn&apos;t find a payment or order reference on this link. If you completed a
          payment, check your orders for the latest status — successful payments are recorded
          on your account automatically.
        </p>
      </div>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href={ordersHref(fallbackSummary?.orderNumber)} className={primaryButtonClass}>
          View my orders
          <ArrowRight className="size-4" />
        </Link>
        <Link href="/product" className={secondaryButtonClass}>
          <ShoppingBag className="size-4" />
          Continue shopping
        </Link>
      </div>
    </ResultShell>
  );
}
