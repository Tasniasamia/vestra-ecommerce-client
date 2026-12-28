"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { Fragment, Suspense, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  Loader2,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/common/Pagination";
import { SearchFilterBar } from "@/components/common/filters/search-filter-bar";
import { useUrlParams } from "@/components/common/filters/use-url-params";
import { OrderDetailPanel } from "@/components/orders/OrderDetailPanel";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/OrderStatusBadge";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useAdminOrders, useUpdateAdminOrderStatus } from "@/hooks/api/use-admin-orders";
import { getApiErrorMessage } from "@/lib/api/client";
import type {
  AdminOrderActionStatus,
  AdminOrderRecord,
} from "@/lib/api/types";
import {
  effectivePaymentStatus,
  formatDateTime,
  isCodOrder,
  normalizeOrderStatus,
  normalizePaymentStatus,
  orderStatusLabel,
  paymentMethodLabel,
  type OrderLifecycleStatus,
  type PaymentOutcomeStatus,
} from "@/lib/payments";
import { cn } from "@/lib/utils";

const ORDER_STATUS_FILTERS: { value: "" | OrderLifecycleStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "placed", label: "Placed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_STATUS_FILTERS: { value: "" | PaymentOutcomeStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "pending", label: "Unpaid" },
  { value: "success", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: "", label: "All methods" },
  { value: "stripe", label: "Stripe" },
  { value: "sslcommerz", label: "SSLCommerz" },
  { value: "razorpay", label: "Razorpay" },
  { value: "cod", label: "Cash on Delivery" },
];

function nextStatusOptions(
  order: AdminOrderRecord,
): { value: AdminOrderActionStatus; label: string }[] {
  const status = normalizeOrderStatus(order.status);
  const cod = isCodOrder(order);
  const paid = effectivePaymentStatus(order) === "success";
  if (status === "placed") {
    // Online orders can only be shipped once paid; COD orders ship unpaid and are paid on delivery.
    if (!paid && !cod) return [{ value: "cancelled", label: "Cancel order" }];
    return [
      { value: "shipped", label: "Mark as shipped" },
      { value: "cancelled", label: "Cancel order" },
    ];
  }
  if (status === "shipped") {
    return [{ value: "delivered", label: "Mark as delivered" }];
  }
  return [];
}

function AdminOrdersSkeleton() {
  return (
    <div
      className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]"
      aria-busy="true"
    >
      <div className="h-6 w-32 animate-pulse rounded bg-nav" />
      <div className="mt-2 h-3 w-72 animate-pulse rounded bg-nav" />
      <div className="mt-6 space-y-3">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-16 animate-pulse rounded-lg bg-nav" />
        ))}
      </div>
    </div>
  );
}

function AdminOrdersContent() {
  const { formatPrice } = usePreferences();
  const { sp, update, listQuery, getNumber } = useUrlParams();
  const page = listQuery.page;
  const limit = Math.min(100, Math.max(1, getNumber("limit", 10)));
  const search = listQuery.search ?? "";

  const rawStatus = (sp.get("status") ?? "").toLowerCase().trim();
  const statusFilter: "" | OrderLifecycleStatus = rawStatus
    ? normalizeOrderStatus(rawStatus)
    : "";
  const rawPaymentStatus = (sp.get("payment_status") ?? "").toLowerCase().trim();
  const paymentStatusFilter: "" | PaymentOutcomeStatus = rawPaymentStatus
    ? normalizePaymentStatus(rawPaymentStatus)
    : "";
  const paymentMethodFilter = (sp.get("payment_method") ?? "").toLowerCase().trim();

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminOrders({
    page,
    limit,
    ...(search ? { search } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(paymentStatusFilter ? { payment_status: paymentStatusFilter } : {}),
    ...(paymentMethodFilter ? { payment_method: paymentMethodFilter } : {}),
  });
  const updateStatus = useUpdateAdminOrderStatus();
  const [expanded, setExpanded] = useState<string | null>(null);

  const orders = data?.orders ?? [];
  const pagination = data?.pagination;
  const hasFilters = Boolean(search || statusFilter || paymentStatusFilter || paymentMethodFilter);

  const clearFilters = () => {
    update({
      search: undefined,
      status: undefined,
      payment_status: undefined,
      payment_method: undefined,
    });
  };

  const handleStatusChange = (order: AdminOrderRecord, next: AdminOrderActionStatus) => {
    updateStatus.mutate(
      { id: order.id, status: next },
      {
        onSuccess: () => {
          const base = `${order.order_number} ${next === "cancelled" ? "cancelled" : `marked as ${next}`}.`;
          const codPaidNote =
            next === "delivered" && isCodOrder(order)
              ? " Cash on Delivery payment marked as paid."
              : "";
          toast.success(`${base}${codPaidNote}`);
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Could not update the order status."));
        },
      },
    );
  };

  return (
    <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
            Sales
          </p>
          <h1 className="mt-1 text-xl font-semibold text-ink">Orders</h1>
          <p className="mt-1 text-xs text-muted">
            Track customer orders, payment status, fulfillment progress and shipping updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[240px] flex-1">
            <SearchFilterBar
              placeholder="Search order, customer, email, transaction..."
              className="border-0 p-0 shadow-none"
            />
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
            {isFetching ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by order status">
          <span className="mr-1 text-[10px] font-semibold tracking-[0.14em] text-muted uppercase">
            Order status
          </span>
          {ORDER_STATUS_FILTERS.map((item) => {
            const active = statusFilter === item.value;
            return (
              <button
                key={item.value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => update({ status: item.value || undefined })}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  active ? "bg-ink text-white" : "bg-nav text-muted hover:text-ink",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by payment status">
          <span className="mr-1 text-[10px] font-semibold tracking-[0.14em] text-muted uppercase">
            Payment status
          </span>
          {PAYMENT_STATUS_FILTERS.map((item) => {
            const active = paymentStatusFilter === item.value;
            return (
              <button
                key={item.value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => update({ payment_status: item.value || undefined })}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  active ? "bg-ink text-white" : "bg-nav text-muted hover:text-ink",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by payment method"
            value={paymentMethodFilter}
            onChange={(e) => update({ payment_method: e.target.value || undefined })}
            className="rounded-md border border-ink/15 bg-nav/60 px-3 py-1.5 text-xs font-medium text-ink focus:border-ink focus:outline-none"
          >
            {PAYMENT_METHOD_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer rounded-md border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
            >
              Clear filters
            </button>
          )}

          {pagination && (
            <span className="ml-auto text-xs text-muted">
              {pagination.total} order{pagination.total === 1 ? "" : "s"} found
            </span>
          )}
        </div>
      </div>

      {isError ? (
        <div className="flex flex-col gap-4 rounded-lg border border-rose-600/15 bg-rose-50/60 p-5 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="m-0 font-medium">We couldn&apos;t load orders</p>
              <p className="m-0 mt-1 text-xs leading-relaxed text-rose-700/85">
                {getApiErrorMessage(error, "Please check the connection and try again.")}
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
      ) : (
        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full min-w-[1060px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Payment Status</th>
                <th className="px-4 py-3">Order Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      Loading orders...
                    </span>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="mx-auto flex max-w-sm flex-col items-center">
                      <span className="flex size-11 items-center justify-center rounded-full bg-nav text-ink">
                        <ShoppingBag className="size-5" />
                      </span>
                      <p className="mt-3 text-sm font-medium text-ink">No orders found</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {hasFilters
                          ? "Try adjusting the search or filters to find the order."
                          : "Customer orders will appear here as soon as they are placed."}
                      </p>
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={clearFilters}
                          className="mt-4 cursor-pointer rounded-md border border-ink/15 bg-white px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav"
                        >
                          Clear filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                orders.map((order) => {
                  const isExpanded = expanded === order.order_number;
                  const options = nextStatusOptions(order);
                  const rowUpdating =
                    updateStatus.isPending && updateStatus.variables?.id === order.id;
                  const customerName =
                    order.customer_name || order.user_full_name || "Guest customer";
                  const customerEmail = order.customer_email || order.user_email || "—";
                  const paymentStatus = effectivePaymentStatus(order);

                  return (
                    <Fragment key={order.id}>
                      <tr
                        id={`admin-order-${order.order_number}`}
                        className="align-top transition-colors hover:bg-nav/40"
                      >
                        <td className="px-4 py-3.5">
                          <p className="m-0 font-medium text-ink">{order.order_number}</p>
                          <p className="m-0 mt-1 text-xs text-muted">
                            {formatDateTime(order.created_at)}
                          </p>
                          <p className="m-0 mt-0.5 text-[11px] text-muted">
                            {order.item_count ?? 0} item{(order.item_count ?? 0) === 1 ? "" : "s"}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="m-0 font-medium text-ink">{customerName}</p>
                          <p className="m-0 mt-0.5 text-xs text-muted">{customerEmail}</p>
                          {order.customer_phone && (
                            <p className="m-0 mt-0.5 text-[11px] text-muted">
                              {order.customer_phone}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="m-0 text-xs font-medium text-ink">
                            {paymentMethodLabel(order.payment_method_code)}
                          </p>
                          {order.transaction_id && (
                            <p
                              className="m-0 mt-1 max-w-[170px] truncate text-[11px] text-muted"
                              title={order.transaction_id}
                            >
                              {order.transaction_id}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-medium text-ink tabular-nums">
                            {formatPrice(order.total, order.currency)}
                          </span>
                          <p className="m-0 mt-0.5 text-[11px] text-muted tabular-nums">
                            {order.currency}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <PaymentStatusBadge status={paymentStatus} />
                        </td>

                        <td className="px-4 py-3.5">
                          <OrderStatusBadge status={order.status} />
                          <div className="mt-2">
                            {options.length > 0 ? (
                              <div className="relative inline-block">
                                <select
                                  aria-label={`Update status for ${order.order_number}`}
                                  value=""
                                  disabled={rowUpdating}
                                  onChange={(e) => {
                                    const next = e.target.value as AdminOrderActionStatus | "";
                                    if (next) handleStatusChange(order, next);
                                  }}
                                  className="cursor-pointer appearance-none rounded-md border border-ink/15 bg-white py-1.5 pr-7 pl-2.5 text-xs font-medium text-ink transition-colors hover:bg-nav focus:border-ink focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                  <option value="">
                                    {rowUpdating ? "Updating..." : "Change status..."}
                                  </option>
                                  {options.map((option) => (
                                    <option key={option.value} value={option.value}>
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                                {rowUpdating ? (
                                  <Loader2 className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 animate-spin text-muted" />
                                ) : (
                                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted" />
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] text-muted">
                                {orderStatusLabel(order.status)} — no further actions
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpanded((prev) =>
                                prev === order.order_number ? null : order.order_number,
                              )
                            }
                            aria-expanded={isExpanded}
                            aria-controls={`admin-order-details-${order.order_number}`}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-nav"
                          >
                            {isExpanded ? "Hide details" : "View details"}
                            <ChevronDown
                              className={cn(
                                "size-3.5 transition-transform duration-300 ease-vestra",
                                isExpanded && "rotate-180",
                              )}
                            />
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr>
                          <td
                            colSpan={7}
                            className="p-0"
                            id={`admin-order-details-${order.order_number}`}
                          >
                            <OrderDetailPanel orderNumber={order.order_number} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {pagination && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={limit}
          onPageChange={(nextPage) => update({ page: nextPage })}
          onLimitChange={(nextLimit) => update({ limit: nextLimit })}
          limitOptions={[5, 10, 15, 25, 50]}
          itemLabel="orders"
        />
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <PermissionGate moduleKey="orders">
      <Suspense fallback={<AdminOrdersSkeleton />}>
        <AdminOrdersContent />
      </Suspense>
    </PermissionGate>
  );
}
