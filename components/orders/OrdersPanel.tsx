"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  Package,
  RefreshCw,
} from "lucide-react";
import { Pagination } from "@/components/common/Pagination";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useMyOrders } from "@/hooks/api/use-orders";
import { getApiErrorMessage } from "@/lib/api/client";
import type { OrderRecord } from "@/lib/api/types";
import {
  ORDER_FILTERS,
  effectivePaymentStatus,
  formatDateTime,
  isCodOrder,
  normalizeOrderStatus,
  orderGroupKey,
  paymentMethodLabel,
  type OrderFilterKey,
} from "@/lib/payments";
import { cn } from "@/lib/utils";
import { OrderDetailPanel } from "./OrderDetailPanel";
import { OrderStatusBadge, PaymentStatusBadge } from "./OrderStatusBadge";

const subscribeToClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function orderHint(order: OrderRecord): string | null {
  const status = normalizeOrderStatus(order.status);
  const pay = effectivePaymentStatus(order);
  const cod = isCodOrder(order);

  if (status === "cancelled") {
    return "This order was cancelled. No payment was taken.";
  }
  if (status === "delivered") {
    return cod
      ? "Delivered — Cash on Delivery payment collected. Payment status is now Paid."
      : null;
  }
  if (status === "pending") {
    return cod
      ? "Order received. A salesman will confirm it before dispatch — pay cash on delivery."
      : pay === "success"
        ? "Payment received. Your order stays Pending until a salesman confirms it."
        : null;
  }
  if (cod) {
    return status === "shipped"
      ? "Your order is on the way. Cash on Delivery payment is marked Paid once the order is delivered."
      : "Order confirmed. Pay cash when your order is delivered — payment stays Unpaid until delivery.";
  }
  if (pay === "pending") {
    return "Payment has not been confirmed yet. If you completed the payment, your order will update automatically.";
  }
  if (pay === "failed") {
    return "Payment failed for this order. No payment was taken — place a new order to try again.";
  }
  return null;
}

/**
 * The signed-in customer's own orders (GET /orders/mine) with status filtering
 * and expandable itemised details.
 */
export default function OrdersPanel({ className = "" }: { className?: string }) {
  const searchParams = useSearchParams();
  const highlightOrder =
    searchParams.get("order") ?? searchParams.get("order_number") ?? null;

  const { formatPrice } = usePreferences();
  const isClient = useSyncExternalStore(subscribeToClient, getClientSnapshot, getServerSnapshot);
  const { data: orders = [], isLoading, isError, error, refetch, isFetching } =
    useMyOrders();

  const [filter, setFilter] = useState<OrderFilterKey>("all");
  const [expanded, setExpanded] = useState<string | null>(highlightOrder);
  const [lastHighlight, setLastHighlight] = useState<string | null>(highlightOrder);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  // Keep the expanded card in sync when the `?order=` query param changes (e.g. browser back/forward).
  if (highlightOrder !== lastHighlight) {
    setLastHighlight(highlightOrder);
    if (highlightOrder) setExpanded(highlightOrder);
  }

  const sorted = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    [orders],
  );

  const counts = useMemo(() => {
    const base: Record<OrderFilterKey, number> = {
      all: sorted.length,
      pending: 0,
      confirmed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    for (const order of sorted) {
      base[orderGroupKey(order)] += 1;
    }
    return base;
  }, [sorted]);

  const visible = useMemo(
    () =>
      filter === "all" ? sorted : sorted.filter((order) => orderGroupKey(order) === filter),
    [sorted, filter],
  );

  const totalPages = Math.max(1, Math.ceil(visible.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const paginated = useMemo(
    () => visible.slice((safePage - 1) * limit, safePage * limit),
    [visible, safePage, limit],
  );

  // `useMyOrders` is session-gated (localStorage), so the server renders the skeleton too.
  if (!isClient || isLoading) {
    return (
      <div className={cn("space-y-4", className)} aria-busy="true">
        <div className="h-10 w-full max-w-md animate-pulse rounded-lg bg-nav" />
        {[0, 1, 2].map((row) => (
          <div key={row} className="rounded-lg border border-ink/10 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-2">
                <div className="h-4 w-36 animate-pulse rounded bg-nav" />
                <div className="h-3 w-52 animate-pulse rounded bg-nav" />
              </div>
              <div className="flex items-center gap-2">
                <div className="h-8 w-24 animate-pulse rounded-lg bg-nav" />
                <div className="h-8 w-24 animate-pulse rounded-lg bg-nav" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className={cn("space-y-4", className)}>
        <div className="flex flex-col gap-4 rounded-lg border border-rose-600/15 bg-rose-50/60 p-5 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="m-0 font-medium">We couldn&apos;t load your orders</p>
              <p className="m-0 mt-1 text-xs leading-relaxed text-rose-700/85">
                {getApiErrorMessage(error, "Please check your connection and try again.")}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-rose-600/20 bg-white px-4 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-60"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (sorted.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border border-dashed border-ink/15 bg-nav/40 px-6 py-14 text-center",
          className,
        )}
      >
        <div className="flex size-12 items-center justify-center rounded-full bg-white text-ink shadow-xs">
          <Package className="size-5" />
        </div>
        <h3 className="mt-4 text-base font-medium text-ink">No orders yet</h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">
          When you place an order from VESTRA Collections, you can track its status and
          delivery updates right here.
        </p>
        <Link
          href="/product"
          className="btn-primary mt-5 inline-flex items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-xs font-medium text-white"
        >
          Browse Collections <ArrowRight className="size-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className={cn("space-y-5", className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="m-0 text-sm font-medium text-ink">Your orders</h2>
          <p className="m-0 mt-0.5 text-xs text-muted">
            {sorted.length} order{sorted.length === 1 ? "" : "s"} placed with your account.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-xs font-medium text-ink transition-colors duration-200 ease-vestra hover:bg-nav disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter orders">
        {ORDER_FILTERS.map(({ key, label }) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setFilter(key);
                setPage(1);
              }}
              aria-pressed={active}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 ease-vestra",
                active ? "bg-ink text-white" : "bg-nav text-muted hover:text-ink",
              )}
            >
              {label}
              <span
                className={cn(
                  "text-[10px] tabular-nums",
                  active ? "text-white/70" : "text-muted/80",
                )}
              >
                {counts[key]}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-ink/15 bg-nav/40 px-6 py-10 text-center">
          <p className="m-0 text-sm font-medium text-ink">
            No {ORDER_FILTERS.find((item) => item.key === filter)?.label.toLowerCase()} orders
          </p>
          <p className="m-0 mt-1 text-xs text-muted">
            Try another status filter to see the rest of your orders.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter("all");
              setPage(1);
            }}
            className="mt-4 cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav"
          >
            Show all orders
          </button>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {paginated.map((order) => {
              const isExpanded = expanded === order.order_number;
              const hint = orderHint(order);
              const paymentStatus = effectivePaymentStatus(order);

              return (
                <article
                  key={order.id}
                  id={`order-${order.order_number}`}
                  className={cn(
                    "overflow-hidden rounded-lg border bg-white transition-colors duration-200",
                    isExpanded ? "border-ink/25" : "border-ink/10",
                  )}
                >
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="m-0 text-sm font-medium text-ink">
                          {order.order_number}
                        </p>
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge status={paymentStatus} />
                      </div>
                      <p className="m-0 mt-1.5 text-xs text-muted">
                        Placed {formatDateTime(order.created_at)} ·{" "}
                        {paymentMethodLabel(order.payment_method_code)}
                      </p>
                      {hint && (
                        <p className="m-0 mt-1.5 max-w-md text-xs leading-relaxed text-muted">
                          {hint}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <div className="mr-1 text-right">
                        <p className="m-0 text-[10px] font-medium tracking-[0.12em] text-muted uppercase">
                          Total
                        </p>
                        <p className="m-0 mt-0.5 text-sm font-medium text-ink tabular-nums">
                          {formatPrice(order.total, order.currency)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setExpanded((prev) =>
                            prev === order.order_number ? null : order.order_number,
                          )
                        }
                        aria-expanded={isExpanded}
                        aria-controls={`order-details-${order.order_number}`}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-4 py-2.5 text-xs font-medium text-ink transition-colors duration-200 ease-vestra hover:bg-nav"
                      >
                        {isExpanded ? "Hide details" : "View details"}
                        <ChevronDown
                          className={cn(
                            "size-3.5 transition-transform duration-300 ease-vestra",
                            isExpanded && "rotate-180",
                          )}
                        />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div id={`order-details-${order.order_number}`}>
                      <OrderDetailPanel orderNumber={order.order_number} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <Pagination
            page={safePage}
            totalPages={totalPages}
            total={visible.length}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
            limitOptions={[5, 10, 25]}
            itemLabel="orders"
            className="mt-1"
          />
        </>
      )}
    </div>
  );
}
