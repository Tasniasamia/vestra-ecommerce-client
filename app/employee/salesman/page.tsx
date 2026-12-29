"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  RefreshCw,
  ShoppingBag,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PageLoader,
  StatCard,
} from "@/components/hrm/ui";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import {
  FollowupStatusBadge,
  PeriodFilter,
} from "@/components/salesman/SalesmanShared";
import { useSalesmanDashboard } from "@/hooks/api/use-salesman";
import { getApiErrorMessage } from "@/lib/api/client";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { formatDateTime as formatDateTimeShort } from "@/lib/payments";

const STATUS_LINKS: Array<{ key: string; label: string }> = [
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
];

function SalesmanDashboardContent() {
  const { formatPrice, localize } = usePreferences();
  const [filters, setFilters] = useState({ from: "", to: "" });
  const params = {
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
  };
  const { data, isLoading, isError, error, refetch, isFetching } =
    useSalesmanDashboard(params);

  if (isLoading) return <PageLoader label="Loading your salesman dashboard..." />;
  if (isError || !data) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={getApiErrorMessage(
            error,
            "Unable to load the salesman dashboard. Your account may not be an active designated salesman.",
          )}
        />
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
        >
          <RefreshCw className="size-3.5" /> Retry
        </button>
      </div>
    );
  }

  const { metrics, order_status_counts: counts } = data;
  const copyReferral = async () => {
    if (!data.referral_link_path) return;
    const url = `${window.location.origin}${data.referral_link_path}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Referral link copied to clipboard.");
    } catch {
      toast.error(`Copy failed. Share this link manually: ${url}`);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salesman Dashboard"
        description={`Welcome back, ${data.profile.full_name}. Period ${metrics.period.from} → ${metrics.period.to} (Asia/Dhaka).`}
        actions={
          <>
            <PeriodFilter from={filters.from} to={filters.to} onChange={setFilters} />
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
            >
              <RefreshCw className={isFetching ? "size-3.5 animate-spin" : "size-3.5"} />
              Refresh
            </button>
          </>
        }
      />

      {/* Referral link */}
      <Card
        title="My referral link"
        description="Share this link with brand-new customers. Existing accounts can never be re-attributed, and a new customer counts only after verifying their email OTP."
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-ink/10 bg-nav/50 px-3 py-2.5">
            <Link2 className="size-4 shrink-0 text-muted" />
            <span className="truncate text-xs font-medium text-ink">
              {data.referral_code
                ? `${data.referral_link_path}`
                : "No referral code assigned yet"}
            </span>
          </div>
          {data.referral_code ? (
            <>
              <span className="inline-flex items-center rounded-md bg-ink px-2.5 py-1.5 text-xs font-semibold tracking-wider text-white">
                {data.referral_code}
              </span>
              <button
                type="button"
                onClick={copyReferral}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav"
              >
                <Copy className="size-3.5" /> Copy link
              </button>
            </>
          ) : null}
        </div>
      </Card>

      {/* Key metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Overall performance"
          value={`${data.overall_score.toFixed(1)} / 100`}
          sub="Weighted across onboarding, confirmation, follow-ups & attendance"
          icon={Trophy}
          tone="info"
        />
        <StatCard
          label="New onboarded customers"
          value={metrics.onboarding.new_customers}
          sub={`Target ${metrics.onboarding.target} · ${metrics.onboarding.total_attributed_customers} attributed in total`}
          icon={UserPlus}
          tone="success"
        />
        <StatCard
          label="Order confirmation rate"
          value={`${metrics.orders.confirmation_rate.toFixed(1)}%`}
          sub={`${metrics.orders.confirmed_orders} confirmed · ${metrics.orders.pending_orders} pending · ${metrics.orders.cancelled_orders} cancelled`}
          icon={CheckCircle2}
          tone="neutral"
        />
        <StatCard
          label="Follow-ups completed"
          value={metrics.followups.completed}
          sub={`${metrics.followups.pending} pending · ${metrics.followups.overdue} overdue · rate ${metrics.followups.completion_rate.toFixed(1)}%`}
          icon={CalendarClock}
          tone={metrics.followups.overdue > 0 ? "warning" : "success"}
        />
        <StatCard
          label="Attendance score"
          value={metrics.attendance.score.toFixed(1)}
          sub={`${metrics.attendance.present_days}/${metrics.attendance.scheduled_days} days present · ${metrics.attendance.late_days} late`}
          icon={Clock}
          tone="neutral"
        />
      </div>

      {/* Order status counts */}
      <Card
        title="Orders in my scope"
        description="Counts for orders assigned to you, confirmed by you, or pending in the shared unassigned queue you can confirm."
        actions={
          <Link
            href="/employee/salesman/orders"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink underline-offset-2 hover:underline"
          >
            Open order desk <ArrowRight className="size-3.5" />
          </Link>
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {STATUS_LINKS.map((item) => (
            <Link
              key={item.key}
              href={`/employee/salesman/orders?status=${item.key}`}
              className="rounded-lg border border-ink/8 bg-nav/30 px-3.5 py-3 transition-colors hover:bg-nav"
            >
              <p className="m-0 text-[11px] font-medium text-muted">{item.label}</p>
              <p className="m-0 mt-1 text-2xl font-semibold text-ink tabular-nums">
                {counts[item.key] ?? 0}
              </p>
            </Link>
          ))}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Recent follow-ups */}
        <Card
          title="Upcoming & recent follow-ups"
          actions={
            <Link
              href="/employee/salesman/followups"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink underline-offset-2 hover:underline"
            >
              All follow-ups <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {data.recent_followups.length === 0 ? (
            <EmptyState
              title="No follow-ups yet"
              description="Schedule a follow-up from the Follow-ups page for one of your customers."
              icon={CalendarClock}
            />
          ) : (
            <ul className="space-y-2.5">
              {data.recent_followups.map((f) => (
                <li
                  key={f.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-ink/8 bg-nav/20 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="m-0 font-medium text-ink">
                      {f.customer_name || "Customer"}
                      <span className="ml-1.5 font-normal text-muted">
                        {f.customer_email || ""}
                      </span>
                    </p>
                    <p className="m-0 mt-0.5 text-[11px] text-muted">
                      Due {formatDateTimeShort(f.follow_up_at)}
                      {f.next_follow_up_at
                        ? ` · next ${formatDateTimeShort(f.next_follow_up_at)}`
                        : ""}
                    </p>
                    {f.note ? (
                      <p className="m-0 mt-1 line-clamp-2 text-[11px] text-muted">{f.note}</p>
                    ) : null}
                  </div>
                  <FollowupStatusBadge followup={f} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Recent customers */}
        <Card
          title="Recently onboarded customers"
          description="Only verified attributions count toward onboarding metrics."
          actions={
            <Link
              href="/employee/salesman/customers"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink underline-offset-2 hover:underline"
            >
              My customers <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {data.recent_customers.length === 0 ? (
            <EmptyState
              title="No onboarded customers yet"
              description="Share your referral link or register a walk-in customer from the My Customers page."
              icon={Users}
            />
          ) : (
            <ul className="space-y-2.5">
              {data.recent_customers.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-ink/8 bg-nav/20 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="m-0 font-medium text-ink">{c.customer_name || "Customer"}</p>
                    <p className="m-0 mt-0.5 text-[11px] text-muted">{c.customer_email}</p>
                    <p className="m-0 mt-0.5 text-[11px] text-muted">
                      {c.attribution_method === "referral_link"
                        ? "Referral link"
                        : "Assisted registration"}{" "}
                      · {formatDateTimeShort(c.verified_at || c.attributed_at)}
                    </p>
                  </div>
                  <Badge tone={c.verified_at ? "success" : "warning"}>
                    {c.verified_at ? "Verified" : "Pending OTP"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Recent orders */}
      <Card
        title="Recent orders in my scope"
        actions={
          <Link
            href="/employee/salesman/orders"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink underline-offset-2 hover:underline"
          >
            Order desk <ArrowRight className="size-3.5" />
          </Link>
        }
      >
        {data.recent_orders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="New orders assigned to you or awaiting confirmation will appear here."
            icon={ShoppingBag}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Products</th>
                  <th className="px-3 py-2.5">Total</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.recent_orders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-3 py-2.5">
                      <p className="m-0 text-xs font-medium text-ink">{order.order_number}</p>
                      <p className="m-0 mt-0.5 text-[11px] text-muted">
                        {formatDateTimeShort(order.created_at)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink">
                      {order.customer_name || order.user_full_name || "Customer"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {(order.items ?? [])
                        .slice(0, 2)
                        .map((item) => localize(item.product_name) || item.product_slug)
                        .join(", ") || `${order.item_count ?? 0} item(s)`}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-ink tabular-nums">
                      {formatPrice(order.total, order.currency)}
                    </td>
                    <td className="px-3 py-2.5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function SalesmanDashboardPage() {
  return (
    <PermissionGate moduleKey="salesman">
      <Suspense fallback={<PageLoader label="Loading salesman dashboard..." />}>
        <SalesmanDashboardContent />
      </Suspense>
    </PermissionGate>
  );
}
