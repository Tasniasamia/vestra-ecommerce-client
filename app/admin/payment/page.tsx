"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { Suspense } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Wallet,
  XCircle,
} from "lucide-react";
import { Pagination } from "@/components/common/Pagination";
import { SearchFilterBar } from "@/components/common/filters/search-filter-bar";
import { useUrlParams } from "@/components/common/filters/use-url-params";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/OrderStatusBadge";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useAdminPayments, useAdminPaymentStats } from "@/hooks/api/use-admin-payments";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  effectivePaymentStatusForPayment,
  formatDateTime,
  normalizePaymentStatus,
  paymentMethodLabel,
  type PaymentOutcomeStatus,
} from "@/lib/payments";
import { cn } from "@/lib/utils";

const PAYMENT_STATUS_FILTERS: { value: "" | PaymentOutcomeStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "success", label: "Success" },
  { value: "pending", label: "Pending" },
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

function AdminPaymentSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((card) => (
          <div
            key={card}
            className="h-32 animate-pulse rounded-xl border border-ink/8 bg-white"
          />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-xl border border-ink/8 bg-white" />
    </div>
  );
}

function AdminPaymentContent() {
  const { formatPrice } = usePreferences();
  const { sp, update, listQuery, getNumber } = useUrlParams();
  const page = listQuery.page;
  const limit = Math.min(100, Math.max(1, getNumber("limit", 10)));
  const search = listQuery.search ?? "";

  const rawStatus = (sp.get("status") ?? "").toLowerCase().trim();
  const statusFilter: "" | PaymentOutcomeStatus = rawStatus
    ? normalizePaymentStatus(rawStatus)
    : "";
  const paymentMethodFilter = (sp.get("payment_method") ?? "").toLowerCase().trim();

  const { data, isLoading, isError, error, refetch, isFetching } = useAdminPayments({
    page,
    limit,
    ...(search ? { search } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(paymentMethodFilter ? { payment_method: paymentMethodFilter } : {}),
  });
  const statsQuery = useAdminPaymentStats();

  const payments = data?.payments ?? [];
  const pagination = data?.pagination;
  const stats = statsQuery.data;
  const currency = stats?.currency || payments[0]?.currency || "USD";
  const hasFilters = Boolean(search || statusFilter || paymentMethodFilter);

  const clearFilters = () => {
    update({
      search: undefined,
      status: undefined,
      payment_method: undefined,
    });
  };

  const statCards = [
    {
      label: "Total Income",
      value: stats ? formatPrice(stats.totalIncome, currency) : "—",
      sub: "Billed orders (paid + unpaid)",
      icon: Wallet,
      tint: "from-indigo-50/80 via-white to-white",
      iconBg: "bg-indigo-100/80 text-indigo-700",
      loading: statsQuery.isLoading,
    },
    {
      label: "Received",
      value: stats ? formatPrice(stats.received, currency) : "—",
      sub:
        stats && stats.successCount > 0
          ? `${stats.successCount} successful payment${stats.successCount === 1 ? "" : "s"}`
          : "Settled payments",
      icon: CheckCircle2,
      tint: "from-emerald-50/80 via-white to-white",
      iconBg: "bg-emerald-100/80 text-emerald-700",
      loading: statsQuery.isLoading,
    },
    {
      label: "Account Receivable",
      value: stats ? formatPrice(stats.receivable, currency) : "—",
      sub:
        stats && stats.pendingCount > 0
          ? `${stats.pendingCount} unpaid payment${stats.pendingCount === 1 ? "" : "s"}`
          : "Unpaid / COD awaiting delivery",
      icon: Clock,
      tint: "from-amber-50/80 via-white to-white",
      iconBg: "bg-amber-100/80 text-amber-700",
      loading: statsQuery.isLoading,
    },
    {
      label: "Failed / Cancelled",
      value: stats ? formatPrice(stats.failedAmount + stats.cancelledAmount, currency) : "—",
      sub: stats
        ? `${stats.failedCount} failed · ${stats.cancelledCount} cancelled`
        : "Unsuccessful payments",
      icon: XCircle,
      tint: "from-rose-50/70 via-white to-white",
      iconBg: "bg-rose-100/80 text-rose-700",
      loading: statsQuery.isLoading,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Payment summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={cn(
                "rounded-xl border border-ink/8 bg-gradient-to-br p-5 shadow-[0_6px_24px_rgba(24,34,45,0.04)]",
                card.tint,
              )}
            >
              <div className="flex items-start justify-between">
                <div
                  className={cn(
                    "inline-flex size-10 items-center justify-center rounded-lg",
                    card.iconBg,
                  )}
                >
                  <Icon className="size-5" />
                </div>
              </div>
              <p className="mt-4 text-xs font-medium text-muted">{card.label}</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight text-ink tabular-nums">
                {card.loading ? "…" : card.value}
              </p>
              <p className="mt-1.5 text-xs text-muted">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Payments list */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
              Sales
            </p>
            <h1 className="mt-1 text-xl font-semibold text-ink">Payments</h1>
            <p className="mt-1 text-xs text-muted">
              Monitor income, received payments and outstanding account receivables.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="min-w-[240px] flex-1">
              <SearchFilterBar
                placeholder="Search transaction, order, customer..."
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
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by payment status"
          >
            <span className="mr-1 text-[10px] font-semibold tracking-[0.14em] text-muted uppercase">
              Payment status
            </span>
            {PAYMENT_STATUS_FILTERS.map((item) => {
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
                {pagination.total} payment{pagination.total === 1 ? "" : "s"} found
              </span>
            )}
          </div>
        </div>

        {isError ? (
          <div className="flex flex-col gap-4 rounded-lg border border-rose-600/15 bg-rose-50/60 p-5 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="m-0 font-medium">We couldn&apos;t load payments</p>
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
            <table className="w-full min-w-[980px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment Status</th>
                  <th className="px-4 py-3">Order Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-xs text-muted">
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="size-4 animate-spin" />
                        Loading payments...
                      </span>
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <span className="flex size-11 items-center justify-center rounded-full bg-nav text-ink">
                          <Wallet className="size-5" />
                        </span>
                        <p className="mt-3 text-sm font-medium text-ink">No payments found</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {hasFilters
                            ? "Try adjusting the search or filters to find the payment."
                            : "Payments will appear here as soon as orders are placed."}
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
                  payments.map((payment) => {
                    const order = payment.order;
                    const effectiveStatus = effectivePaymentStatusForPayment(payment);
                    const customerName =
                      payment.user_info?.full_name ||
                      order?.customer_name ||
                      "Guest customer";
                    const customerEmail =
                      payment.user_info?.email || order?.customer_email || "—";

                    return (
                      <tr
                        key={payment.id}
                        className="align-top transition-colors hover:bg-nav/40"
                      >
                        <td className="px-4 py-3.5">
                          <p className="m-0 font-medium text-ink">#{payment.id}</p>
                          {payment.transaction_id && (
                            <p
                              className="m-0 mt-0.5 max-w-[190px] truncate text-[11px] text-muted"
                              title={payment.transaction_id}
                            >
                              {payment.transaction_id}
                            </p>
                          )}
                          <p className="m-0 mt-1 text-[11px] text-muted">
                            {formatDateTime(payment.created_at)}
                          </p>
                          {payment.paid_at && (
                            <p className="m-0 mt-0.5 text-[11px] text-muted">
                              Paid {formatDateTime(payment.paid_at)}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="m-0 font-medium text-ink">
                            {order?.order_number ?? `Order #${payment.order_id}`}
                          </p>
                          {payment.reason && (
                            <p className="m-0 mt-0.5 max-w-[170px] truncate text-[11px] text-muted">
                              {payment.reason}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="m-0 font-medium text-ink">{customerName}</p>
                          <p className="m-0 mt-0.5 text-xs text-muted">{customerEmail}</p>
                          {order?.customer_phone && (
                            <p className="m-0 mt-0.5 text-[11px] text-muted">
                              {order.customer_phone}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <p className="m-0 text-xs font-medium text-ink">
                            {paymentMethodLabel(
                              payment.payment_method || order?.payment_method_code,
                            )}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-medium text-ink tabular-nums">
                            {formatPrice(Number(payment.amount) || 0, payment.currency)}
                          </span>
                          <p className="m-0 mt-0.5 text-[11px] text-muted tabular-nums">
                            {payment.currency}
                          </p>
                        </td>

                        <td className="px-4 py-3.5">
                          <PaymentStatusBadge status={effectiveStatus} />
                        </td>

                        <td className="px-4 py-3.5">
                          {order?.status ? (
                            <OrderStatusBadge status={order.status} />
                          ) : (
                            <span className="text-[11px] text-muted">—</span>
                          )}
                        </td>
                      </tr>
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
            itemLabel="payments"
          />
        )}
      </div>
    </div>
  );
}

export default function AdminPaymentPage() {
  return (
    <PermissionGate moduleKey="orders">
      <Suspense fallback={<AdminPaymentSkeleton />}>
        <AdminPaymentContent />
      </Suspense>
    </PermissionGate>
  );
}
