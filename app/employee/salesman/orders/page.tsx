"use client";

import { Fragment, Suspense, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/common/Pagination";
import { SearchFilterBar } from "@/components/common/filters/search-filter-bar";
import { useUrlParams } from "@/components/common/filters/use-url-params";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import { OrderDetailPanel } from "@/components/orders/OrderDetailPanel";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/OrderStatusBadge";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import {
  useAdminOrders,
  useConfirmAdminOrder,
  useUpdateAdminOrderStatus,
} from "@/hooks/api/use-admin-orders";
import { useSalesmanMe } from "@/hooks/api/use-salesman";
import { getApiErrorMessage } from "@/lib/api/client";
import type { AdminOrderActionStatus, AdminOrderRecord } from "@/lib/api/types";
import {
  effectivePaymentStatus,
  formatDateTime,
  isCodOrder,
  normalizeOrderStatus,
  paymentMethodLabel,
} from "@/lib/payments";
import {
  ORDER_STATUS_FILTERS,
  nextStatusOptions,
} from "@/lib/order-lifecycle";
import { cn } from "@/lib/utils";

function OrderDeskSkeleton() {
  return (
    <div className="rounded-xl border border-ink/8 bg-white p-6" aria-busy="true">
      <div className="h-6 w-40 animate-pulse rounded bg-nav" />
      <div className="mt-6 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-nav" />
        ))}
      </div>
    </div>
  );
}

function OrderDeskContent() {
  const { formatPrice, localize } = usePreferences();
  const { sp, update, listQuery, getNumber } = useUrlParams();
  const page = listQuery.page;
  const limit = Math.min(100, Math.max(1, getNumber("limit", 10)));
  const search = listQuery.search ?? "";
  const rawStatus = (sp.get("status") ?? "").toLowerCase().trim();
  const statusFilter = rawStatus ? normalizeOrderStatus(rawStatus) : "";

  const meQuery = useSalesmanMe();
  const myEmployeeId = meQuery.data?.profile.id ?? null;

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminOrders({
    page,
    limit,
    include_items: true,
    ...(search ? { search } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
  });
  const confirmOrder = useConfirmAdminOrder();
  const updateStatus = useUpdateAdminOrderStatus();
  const [expanded, setExpanded] = useState<number | null>(null);

  const orders = data?.orders ?? [];
  const pagination = data?.pagination;

  const handleConfirm = (order: AdminOrderRecord) => {
    confirmOrder.mutate(
      { id: order.id },
      {
        onSuccess: () => toast.success(`${order.order_number} confirmed. It is now assigned to you.`),
        onError: (err) => toast.error(getApiErrorMessage(err, "Could not confirm the order.")),
      },
    );
  };

  const handleStatus = (order: AdminOrderRecord, next: AdminOrderActionStatus) => {
    updateStatus.mutate(
      { id: order.id, status: next },
      {
        onSuccess: () =>
          toast.success(
            next === "cancelled"
              ? `${order.order_number} cancelled.`
              : `${order.order_number} marked as ${next}.${next === "delivered" && isCodOrder(order) ? " Cash collected — payment marked as paid." : ""}`,
          ),
        onError: (err) => toast.error(getApiErrorMessage(err, "Could not update the order.")),
      },
    );
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
              Salesman
            </p>
            <h1 className="mt-1 text-xl font-semibold text-ink">Order Desk</h1>
            <p className="mt-1 max-w-2xl text-xs text-muted">
              Orders assigned to you, orders you confirmed, and unassigned Pending orders open
              for confirmation. Confirm a Pending order first; then ship → deliver (or cancel
              before shipping).
            </p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
          >
            <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
            {isFetching ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="min-w-[240px] flex-1">
            <SearchFilterBar
              placeholder="Search order number, customer, phone, transaction..."
              className="border-0 p-0 shadow-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by order status">
            {ORDER_STATUS_FILTERS.map((item) => {
              const active = statusFilter === item.value;
              return (
                <button
                  key={item.value || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ status: item.value || undefined, page: 1 })}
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
          {pagination && (
            <span className="text-xs text-muted sm:ml-auto">
              {pagination.total} order{pagination.total === 1 ? "" : "s"}
            </span>
          )}
        </div>

        {isError ? (
          <div className="flex flex-col gap-4 rounded-lg border border-rose-600/15 bg-rose-50/60 p-5 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="m-0 font-medium">We couldn&apos;t load the order desk</p>
                <p className="m-0 mt-1 text-xs leading-relaxed text-rose-700/85">
                  {getApiErrorMessage(error, "Please check the connection and try again.")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-rose-600/20 bg-white px-4 py-2 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
            >
              <RefreshCw className="size-3.5" /> Try again
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Order status &amp; actions</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="size-4 animate-spin" /> Loading orders...
                      </span>
                    </td>
                  </tr>
                ) : orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <span className="flex size-11 items-center justify-center rounded-full bg-nav text-ink">
                          <ClipboardList className="size-5" />
                        </span>
                        <p className="mt-3 text-sm font-medium text-ink">No orders found</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {statusFilter || search
                            ? "Try adjusting the status filter or search."
                            : "New orders assigned to you or awaiting confirmation will appear here."}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => {
                    const status = normalizeOrderStatus(order.status);
                    const items = order.items ?? [];
                    const options = nextStatusOptions(order);
                    const isMine =
                      Boolean(myEmployeeId) &&
                      (order.assigned_salesman_employee_id === myEmployeeId ||
                        order.confirmed_by_employee_id === myEmployeeId);
                    const isUnassignedPending =
                      status === "pending" && !order.assigned_salesman_employee_id;
                    const canConfirm =
                      status === "pending" &&
                      (order.assigned_salesman_employee_id === myEmployeeId || isUnassignedPending);
                    const visibleOptions = isMine ? options : [];
                    const confirmingThis =
                      confirmOrder.isPending && confirmOrder.variables?.id === order.id;
                    const updatingThis =
                      updateStatus.isPending && updateStatus.variables?.id === order.id;
                    const isExpanded = expanded === order.id;
                    const customerName =
                      order.customer_name || order.user_full_name || "Guest customer";
                    const customerEmail = order.customer_email || order.user_email || "";
                    const customerPhone = order.customer_phone || order.user_phone || "";

                    return (
                      <Fragment key={order.id}>
                        <tr className="align-top transition-colors hover:bg-nav/40">
                          <td className="px-4 py-3.5">
                            <p className="m-0 font-medium text-ink">{order.order_number}</p>
                            <p className="m-0 mt-1 text-xs text-muted">
                              {formatDateTime(order.created_at)}
                            </p>
                            <p className="m-0 mt-0.5 text-[11px] text-muted">
                              Salesman:{" "}
                              {order.assigned_salesman_name ||
                                (isUnassignedPending ? "Unassigned (open queue)" : "—")}
                            </p>
                          </td>

                          <td className="px-4 py-3.5">
                            <p className="m-0 font-medium text-ink">{customerName}</p>
                            {customerPhone ? (
                              <p className="m-0 mt-0.5 text-xs text-muted">{customerPhone}</p>
                            ) : null}
                            {customerEmail ? (
                              <p className="m-0 mt-0.5 text-[11px] text-muted">{customerEmail}</p>
                            ) : null}
                          </td>

                          <td className="px-4 py-3.5">
                            {items.length > 0 ? (
                              <ul className="m-0 list-none space-y-1 p-0 text-xs text-ink">
                                {items.slice(0, 3).map((item) => (
                                  <li key={item.id} className="flex items-start gap-1.5">
                                    <span className="mt-0.5 rounded bg-nav px-1.5 py-0.5 text-[10px] font-medium text-muted tabular-nums">
                                      ×{item.quantity}
                                    </span>
                                    <span>
                                      {localize(item.product_name) || item.product_slug}
                                      {(item.size || item.color) && (
                                        <span className="block text-[10px] text-muted">
                                          {[item.size, item.color].filter(Boolean).join(" · ")}
                                        </span>
                                      )}
                                    </span>
                                  </li>
                                ))}
                                {items.length > 3 ? (
                                  <li className="text-[11px] text-muted">
                                    +{items.length - 3} more item(s)
                                  </li>
                                ) : null}
                              </ul>
                            ) : (
                              <span className="text-xs text-muted">
                                {order.item_count ?? 0} item(s)
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3.5">
                            <span className="font-medium text-ink tabular-nums">
                              {formatPrice(order.total, order.currency)}
                            </span>
                          </td>

                          <td className="px-4 py-3.5">
                            <p className="m-0 text-xs font-medium text-ink">
                              {paymentMethodLabel(order.payment_method_code)}
                            </p>
                            <div className="mt-1">
                              <PaymentStatusBadge status={effectivePaymentStatus(order)} />
                            </div>
                          </td>

                          <td className="px-4 py-3.5">
                            <OrderStatusBadge status={order.status} />
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              {canConfirm && (
                                <button
                                  type="button"
                                  onClick={() => handleConfirm(order)}
                                  disabled={confirmingThis}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-ink/90 disabled:opacity-60"
                                >
                                  {confirmingThis ? (
                                    <Loader2 className="size-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="size-3.5" />
                                  )}
                                  Confirm order
                                </button>
                              )}
                              {visibleOptions.length > 0 && (
                                <div className="relative inline-block">
                                  <select
                                    aria-label={`Update status for ${order.order_number}`}
                                    value=""
                                    disabled={updatingThis}
                                    onChange={(e) => {
                                      const next = e.target.value as AdminOrderActionStatus | "";
                                      if (next) handleStatus(order, next);
                                    }}
                                    className="cursor-pointer appearance-none rounded-md border border-ink/15 bg-white py-1.5 pr-7 pl-2.5 text-xs font-medium text-ink transition-colors hover:bg-nav focus:border-ink focus:outline-none disabled:opacity-60"
                                  >
                                    <option value="">
                                      {updatingThis ? "Updating..." : "Change status..."}
                                    </option>
                                    {visibleOptions.map((option) => (
                                      <option key={option.value} value={option.value}>
                                        {option.label}
                                      </option>
                                    ))}
                                  </select>
                                  <ChevronDown className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted" />
                                </div>
                              )}
                              {!canConfirm && visibleOptions.length === 0 && (
                                <span className="text-[11px] text-muted">
                                  {status === "delivered" || status === "cancelled"
                                    ? "Closed"
                                    : !isMine
                                      ? "Awaiting confirmation by assigned salesman"
                                      : "No actions available"}
                                </span>
                              )}
                            </div>
                            {status === "confirmed" &&
                              !isCodOrder(order) &&
                              effectivePaymentStatus(order) !== "success" && (
                                <p className="m-0 mt-1.5 text-[11px] text-amber-700">
                                  Awaiting online payment before shipping
                                </p>
                              )}
                          </td>

                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setExpanded((prev) => (prev === order.id ? null : order.id))}
                              aria-expanded={isExpanded}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-nav"
                            >
                              {isExpanded ? "Hide" : "Details"}
                              <ChevronDown
                                className={cn(
                                  "size-3.5 transition-transform duration-300",
                                  isExpanded && "rotate-180",
                                )}
                              />
                            </button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr>
                            <td colSpan={7} className="p-0">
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
            onLimitChange={(nextLimit) => update({ limit: nextLimit, page: 1 })}
            limitOptions={[5, 10, 15, 25, 50]}
            itemLabel="orders"
          />
        )}
      </div>
    </div>
  );
}

export default function SalesmanOrdersPage() {
  return (
    <PermissionGate moduleKey="orders">
      <Suspense fallback={<OrderDeskSkeleton />}>
        <OrderDeskContent />
      </Suspense>
    </PermissionGate>
  );
}
