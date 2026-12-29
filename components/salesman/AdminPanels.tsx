"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Pagination } from "@/components/common/Pagination";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  inputClass,
  selectClass,
} from "@/components/hrm/ui";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/OrderStatusBadge";
import {
  FollowupStatusBadge,
  InlineNotice,
  PeriodFilter,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "@/components/salesman/SalesmanShared";
import {
  useAdminSalesmanOrders,
  useAdminSalesmenCustomers,
  useAdminSalesmenFollowups,
  useUpdateAdminSalesmanFollowup,
} from "@/hooks/api/use-salesman";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { getApiErrorMessage } from "@/lib/api/client";
import type {
  AdminOrderRecord,
  OrderStatus,
  SalesmanFollowup,
  SalesmanFollowupStatus,
  SalesmanProfile,
} from "@/lib/api/types";
import { ORDER_STATUS_FILTERS } from "@/lib/order-lifecycle";
import {
  effectivePaymentStatus,
  formatDateTime,
  paymentMethodLabel,
} from "@/lib/payments";
import { cn } from "@/lib/utils";

/* ==========================================================================
   Admin customers panel (all salesmen or one salesman)
   ========================================================================== */

export function AdminCustomersPanel({
  fixedSalesmanId,
  salesmen = [],
}: {
  fixedSalesmanId?: string;
  salesmen?: SalesmanProfile[];
}) {
  const [search, setSearch] = useState("");
  const [salesmanId, setSalesmanId] = useState("");
  const [period, setPeriod] = useState({ from: "", to: "" });

  const effectiveSalesmanId = fixedSalesmanId ?? (salesmanId || undefined);
  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminSalesmenCustomers({
      ...(effectiveSalesmanId ? { salesman_id: effectiveSalesmanId } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(period.from ? { from: period.from } : {}),
      ...(period.to ? { to: period.to } : {}),
    });
  const customers = data ?? [];

  return (
    <Card
      title="Onboarded customers"
      description="Verified attributions are counted toward onboarding performance; pending attributions await OTP verification and are excluded from metrics."
      actions={
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
        >
          <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} /> Refresh
        </button>
      }
    >
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="block min-w-[200px] flex-1 sm:max-w-xs">
          <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
            Search customer
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email or phone..."
            className={`${inputClass} py-1.5 text-xs`}
          />
        </label>
        {!fixedSalesmanId && (
          <label className="block">
            <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
              Salesman
            </span>
            <select
              value={salesmanId}
              onChange={(e) => setSalesmanId(e.target.value)}
              className={`${selectClass} py-1.5 text-xs`}
            >
              <option value="">All salesmen</option>
              {salesmen.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name}
                </option>
              ))}
            </select>
          </label>
        )}
        <PeriodFilter from={period.from} to={period.to} onChange={setPeriod} />
      </div>

      {isError ? (
        <ErrorBanner message={getApiErrorMessage(error, "Unable to load customers.")} />
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted">
          <Loader2 className="size-4 animate-spin" /> Loading customers...
        </div>
      ) : customers.length === 0 ? (
        <EmptyState
          title="No customers found"
          description="Attributed customers will appear here once a salesman onboards them."
          icon={Users}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-3 py-2.5">Customer</th>
                {!fixedSalesmanId && <th className="px-3 py-2.5">Salesman</th>}
                <th className="px-3 py-2.5">Method</th>
                <th className="px-3 py-2.5">Attributed</th>
                <th className="px-3 py-2.5">Verified</th>
                <th className="px-3 py-2.5">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {customers.map((c) => (
                <tr key={c.id} className="align-top">
                  <td className="px-3 py-3">
                    <p className="m-0 font-medium text-ink">{c.customer_name || "Customer"}</p>
                    <p className="m-0 mt-0.5 text-[11px] text-muted">{c.customer_email}</p>
                    {c.customer_phone ? (
                      <p className="m-0 mt-0.5 text-[11px] text-muted">{c.customer_phone}</p>
                    ) : null}
                  </td>
                  {!fixedSalesmanId && (
                    <td className="px-3 py-3">
                      <p className="m-0 text-xs font-medium text-ink">
                        {c.salesman_name || "—"}
                      </p>
                      <p className="m-0 mt-0.5 text-[11px] text-muted">{c.salesman_email}</p>
                    </td>
                  )}
                  <td className="px-3 py-3">
                    <Badge tone={c.attribution_method === "referral_link" ? "info" : "neutral"}>
                      {c.attribution_method === "referral_link"
                        ? "Referral link"
                        : "Assisted registration"}
                    </Badge>
                    {c.referral_code ? (
                      <p className="m-0 mt-1 text-[11px] text-muted">{c.referral_code}</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 text-xs text-muted">
                    {formatDateTime(c.attributed_at)}
                  </td>
                  <td className="px-3 py-3">
                    {c.verified_at ? (
                      <div>
                        <Badge tone="success">Verified</Badge>
                        <p className="m-0 mt-1 text-[11px] text-muted">
                          {formatDateTime(c.verified_at)}
                        </p>
                      </div>
                    ) : (
                      <Badge tone="warning">Pending OTP verification</Badge>
                    )}
                  </td>
                  <td className="px-3 py-3 text-xs text-muted">
                    {formatDateTime(c.customer_registered_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/* ==========================================================================
   Admin follow-ups panel (all salesmen or one salesman)
   ========================================================================== */

export function AdminFollowupsPanel({
  fixedSalesmanId,
  salesmen = [],
}: {
  fixedSalesmanId?: string;
  salesmen?: SalesmanProfile[];
}) {
  const [statusFilter, setStatusFilter] = useState<"" | SalesmanFollowupStatus>("");
  const [salesmanId, setSalesmanId] = useState("");
  const [search, setSearch] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [completing, setCompleting] = useState<SalesmanFollowup | null>(null);
  const [outcome, setOutcome] = useState("");
  const [nextFollowUp, setNextFollowUp] = useState("");

  const effectiveSalesmanId = fixedSalesmanId ?? (salesmanId || undefined);
  const filters = {
    ...(effectiveSalesmanId ? { salesman_id: effectiveSalesmanId } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(overdueOnly ? { overdue: true } : {}),
    ...(period.from ? { from: period.from } : {}),
    ...(period.to ? { to: period.to } : {}),
  };
  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminSalesmenFollowups(filters);
  const updateFollowup = useUpdateAdminSalesmanFollowup();
  const followups = data ?? [];

  const openComplete = (f: SalesmanFollowup) => {
    setOutcome("");
    setNextFollowUp(
      f.next_follow_up_at ? toDateTimeLocalValue(f.next_follow_up_at) : "",
    );
    setCompleting(f);
  };

  const submitComplete = (e: FormEvent) => {
    e.preventDefault();
    if (!completing) return;
    if (!outcome.trim()) {
      toast.error("An outcome is required to complete a follow-up.");
      return;
    }
    updateFollowup.mutate(
      {
        id: completing.id,
        status: "completed",
        outcome: outcome.trim(),
        next_follow_up_at: fromDateTimeLocalValue(nextFollowUp),
      },
      {
        onSuccess: () => {
          toast.success("Follow-up marked as completed.");
          setCompleting(null);
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Could not update the follow-up.")),
      },
    );
  };

  return (
    <Card
      title="Customer follow-ups"
      description="All follow-ups across salesmen. New follow-ups always start Pending; completing one requires an outcome."
      actions={
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
        >
          <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} /> Refresh
        </button>
      }
    >
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="block min-w-[180px] flex-1 sm:max-w-xs">
          <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
            Search customer
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, email or phone..."
            className={`${inputClass} py-1.5 text-xs`}
          />
        </label>
        {!fixedSalesmanId && (
          <label className="block">
            <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
              Salesman
            </span>
            <select
              value={salesmanId}
              onChange={(e) => setSalesmanId(e.target.value)}
              className={`${selectClass} py-1.5 text-xs`}
            >
              <option value="">All salesmen</option>
              {salesmen.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
            Status
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "" | SalesmanFollowupStatus)}
            className={`${selectClass} py-1.5 text-xs`}
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        <label className="flex cursor-pointer items-center gap-2 pb-2 text-xs text-ink">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => setOverdueOnly(e.target.checked)}
            className="size-3.5 cursor-pointer accent-ink"
          />
          Overdue only
        </label>
        <PeriodFilter from={period.from} to={period.to} onChange={setPeriod} />
      </div>

      {isError ? (
        <ErrorBanner message={getApiErrorMessage(error, "Unable to load follow-ups.")} />
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted">
          <Loader2 className="size-4 animate-spin" /> Loading follow-ups...
        </div>
      ) : followups.length === 0 ? (
        <EmptyState
          title="No follow-ups found"
          description="Adjust the filters or wait for salesmen to schedule follow-ups."
          icon={CalendarClock}
        />
      ) : (
        <ul className="space-y-3">
          {followups.map((f) => (
            <li
              key={f.id}
              className="rounded-lg border border-ink/8 bg-white px-4 py-3.5 shadow-[0_2px_10px_rgba(24,34,45,0.03)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="m-0 text-sm font-medium text-ink">
                      {f.customer_name || "Customer"}
                    </p>
                    <FollowupStatusBadge followup={f} />
                    <span className="text-[11px] text-muted">
                      Salesman: {f.salesman_name || "—"}
                    </span>
                  </div>
                  <p className="m-0 mt-0.5 text-xs text-muted">
                    {f.customer_email}
                    {f.customer_phone ? ` · ${f.customer_phone}` : ""}
                  </p>
                </div>
                {f.status === "pending" ? (
                  <button
                    type="button"
                    onClick={() => openComplete(f)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-ink/90"
                  >
                    <CheckCircle2 className="size-3.5" /> Complete
                  </button>
                ) : (
                  <Badge tone="success">Completed</Badge>
                )}
              </div>
              <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-4">
                <div>
                  <p className="m-0 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                    Follow-up due
                  </p>
                  <p className="m-0 mt-1 text-ink">{formatDateTime(f.follow_up_at)}</p>
                </div>
                <div>
                  <p className="m-0 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                    Next follow-up
                  </p>
                  <p className="m-0 mt-1 text-ink">
                    {f.next_follow_up_at ? formatDateTime(f.next_follow_up_at) : "—"}
                  </p>
                </div>
                <div>
                  <p className="m-0 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                    Completed
                  </p>
                  <p className="m-0 mt-1 text-ink">
                    {f.completed_at ? formatDateTime(f.completed_at) : "—"}
                  </p>
                </div>
                <div>
                  <p className="m-0 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                    Created
                  </p>
                  <p className="m-0 mt-1 text-ink">{formatDateTime(f.created_at)}</p>
                </div>
              </div>
              {f.note ? (
                <p className="m-0 mt-3 rounded-md bg-nav/50 px-3 py-2 text-xs leading-relaxed text-ink">
                  <span className="font-medium">Note:</span> {f.note}
                </p>
              ) : null}
              {f.outcome ? (
                <p className="m-0 mt-2 rounded-md border border-emerald-600/15 bg-emerald-50/60 px-3 py-2 text-xs leading-relaxed text-emerald-800">
                  <span className="font-medium">Outcome:</span> {f.outcome}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(completing)}
        onClose={() => setCompleting(null)}
        title="Complete follow-up"
        description={
          completing
            ? `${completing.customer_name || "Customer"} · salesman ${completing.salesman_name || "—"} · due ${formatDateTime(completing.follow_up_at)}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setCompleting(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="admin-complete-followup-form"
              disabled={updateFollowup.isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {updateFollowup.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Mark completed
            </button>
          </>
        }
      >
        <form id="admin-complete-followup-form" onSubmit={submitComplete} className="space-y-4">
          <Field label="Outcome" required hint="Required before a follow-up can be completed.">
            <textarea
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              rows={3}
              className={inputClass}
              required
            />
          </Field>
          <Field label="Next follow-up (optional)">
            <input
              type="datetime-local"
              value={nextFollowUp}
              onChange={(e) => setNextFollowUp(e.target.value)}
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>
    </Card>
  );
}

/* ==========================================================================
   Admin per-salesman orders panel (assigned orders / confirmations history)
   ========================================================================== */

export function AdminSalesmanOrdersPanel({ salesmanId }: { salesmanId: string }) {
  const { formatPrice, localize } = usePreferences();
  const [mode, setMode] = useState<"assigned" | "confirmations">("assigned");
  const [statusFilter, setStatusFilter] = useState<"" | OrderStatus>("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const params = {
    page,
    limit,
    include_items: true,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(mode === "confirmations" ? { view: "confirmations" as const } : {}),
  };
  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminSalesmanOrders(salesmanId, params);
  const orders = data?.orders ?? [];
  const pagination = data?.pagination;

  return (
    <Card
      title="Orders & confirmation history"
      description={
        mode === "assigned"
          ? "Orders currently assigned to this salesman (any status)."
          : "Orders this salesman confirmed (recorded as confirming salesman), regardless of current assignment."
      }
      actions={
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
        >
          <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} /> Refresh
        </button>
      }
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex gap-1.5 rounded-lg border border-ink/8 bg-nav/60 p-1">
          {(
            [
              { key: "assigned", label: "Assigned orders" },
              { key: "confirmations", label: "Confirmation history" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setMode(item.key);
                setPage(1);
              }}
              className={cn(
                "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                mode === item.key ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search order, customer, transaction..."
          className={`${inputClass} w-full py-1.5 text-xs sm:w-64`}
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "" | OrderStatus);
            setPage(1);
          }}
          className={`${selectClass} py-1.5 text-xs`}
          aria-label="Filter orders by status"
        >
          {ORDER_STATUS_FILTERS.map((item) => (
            <option key={item.value || "all"} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        {pagination ? (
          <span className="text-xs text-muted sm:ml-auto">
            {pagination.total} order{pagination.total === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>

      {isError ? (
        <ErrorBanner message={getApiErrorMessage(error, "Unable to load orders.")} />
      ) : isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted">
          <Loader2 className="size-4 animate-spin" /> Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders found"
          description={
            mode === "confirmations"
              ? "This salesman has not confirmed any orders in the selected filter."
              : "No orders are currently assigned to this salesman."
          }
          icon={ShoppingBag}
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Products</th>
                  <th className="px-3 py-2.5">Total</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Confirmed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((order: AdminOrderRecord) => {
                  const items = order.items ?? [];
                  return (
                    <tr key={order.id} className="align-top">
                      <td className="px-3 py-3">
                        <p className="m-0 text-xs font-medium text-ink">{order.order_number}</p>
                        <p className="m-0 mt-0.5 text-[11px] text-muted">
                          {formatDateTime(order.created_at)}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="m-0 text-xs font-medium text-ink">
                          {order.customer_name || order.user_full_name || "Customer"}
                        </p>
                        <p className="m-0 mt-0.5 text-[11px] text-muted">
                          {order.customer_phone || order.customer_email || order.user_email}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-xs text-muted">
                        {items.length > 0
                          ? items
                              .slice(0, 2)
                              .map((item) => localize(item.product_name) || item.product_slug)
                              .join(", ") + (items.length > 2 ? ` +${items.length - 2} more` : "")
                          : `${order.item_count ?? 0} item(s)`}
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-ink tabular-nums">
                        {formatPrice(order.total, order.currency)}
                      </td>
                      <td className="px-3 py-3">
                        <p className="m-0 text-[11px] text-muted">
                          {paymentMethodLabel(order.payment_method_code)}
                        </p>
                        <div className="mt-1">
                          <PaymentStatusBadge status={effectivePaymentStatus(order)} />
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-3 py-3">
                        {order.confirmed_at ? (
                          <>
                            <p className="m-0 text-xs text-ink">
                              {order.confirmed_by_name || "—"}
                            </p>
                            <p className="m-0 mt-0.5 text-[11px] text-muted">
                              {formatDateTime(order.confirmed_at)}
                            </p>
                          </>
                        ) : (
                          <span className="text-[11px] text-muted">Not confirmed yet</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {pagination && (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={(n) => {
                setLimit(n);
                setPage(1);
              }}
              limitOptions={[5, 10, 15, 25]}
              itemLabel="orders"
            />
          )}
        </>
      )}
    </Card>
  );
}

/* ==========================================================================
   Admin metric detail drill-down (shared by detail page header)
   ========================================================================== */

export function SalesmanStatusBadge({ active, status }: { active: boolean; status?: string | null }) {
  if (!active) return <Badge tone="neutral">Not salesman</Badge>;
  if (status === "terminated") return <Badge tone="danger">Terminated</Badge>;
  if (status === "on_leave") return <Badge tone="warning">On leave</Badge>;
  return <Badge tone="success">Active salesman</Badge>;
}

export function MetricInlineHint({ children }: { children: ReactNode }) {
  return (
    <InlineNotice>
      <span className="inline-flex items-start gap-1.5">
        <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
        {children}
      </span>
    </InlineNotice>
  );
}

export function ClockLabel({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted">
      <Clock className="size-3.5" /> {children}
    </span>
  );
}

