"use client";

import { Suspense, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShoppingBag,
  Trophy,
  UserPlus,
} from "lucide-react";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PageLoader,
  StatCard,
} from "@/components/hrm/ui";
import {
  AttendanceBreakdown,
  PeriodFilter,
  ScoreBreakdown,
} from "@/components/salesman/SalesmanShared";
import { useSalesmanPerformance } from "@/hooks/api/use-salesman";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDateTime } from "@/lib/payments";

function PerformanceContent() {
  const [filters, setFilters] = useState({ from: "", to: "" });
  const params = {
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
  };
  const { data, isLoading, isError, error, refetch, isFetching } =
    useSalesmanPerformance(params);

  if (isLoading) return <PageLoader label="Loading your performance..." />;
  if (isError || !data) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={getApiErrorMessage(error, "Unable to load performance metrics.")}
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

  const { onboarding, orders, followups } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Performance"
        description={`Transparent, configurable scoring for ${data.salesman.full_name}. Period ${data.period.from} → ${data.period.to} (Asia/Dhaka).`}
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

      <ScoreBreakdown metrics={data} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Order confirmation rate"
          value={`${orders.confirmation_rate.toFixed(1)}%`}
          sub={`${orders.assigned_orders} assigned · ${orders.confirmed_orders} confirmed (${orders.confirmed_from_queue} from queue)`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Orders shipped / delivered"
          value={`${orders.shipped_orders} / ${orders.delivered_orders}`}
          sub={`${orders.cancelled_orders} cancelled · ${orders.pending_orders} pending`}
          icon={ShoppingBag}
          tone="info"
        />
        <StatCard
          label="Follow-up completion rate"
          value={`${followups.completion_rate.toFixed(1)}%`}
          sub={`${followups.completed} completed · ${followups.pending} pending · ${followups.overdue} overdue overall`}
          icon={CalendarClock}
          tone={followups.overdue > 0 ? "warning" : "success"}
        />
        <StatCard
          label="Attendance score"
          value={data.attendance.score.toFixed(1)}
          sub={`${data.attendance.present_days}/${data.attendance.scheduled_days} days present · ${data.attendance.absent_days} absent`}
          icon={Clock}
          tone="neutral"
        />
      </div>

      <AttendanceBreakdown attendance={data.attendance} />

      <Card
        title="Onboarding detail"
        description={`New verified customers attributed in the period: ${onboarding.new_customers} · target ${onboarding.target} · ${onboarding.by_method.referral_link} via referral link and ${onboarding.by_method.assisted_registration} via assisted registration. Total attributed (all time): ${onboarding.total_attributed_customers}.`}
        actions={
          <span className="inline-flex items-center gap-1 text-xs font-medium text-muted">
            <UserPlus className="size-3.5" /> {onboarding.new_customers} new
          </span>
        }
      >
        {onboarding.onboarded_customers.length === 0 ? (
          <EmptyState
            title="No onboarded customers in this period"
            description="Only brand-new customers who verify their email count toward onboarding."
            icon={Trophy}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Method</th>
                  <th className="px-3 py-2.5">Attributed</th>
                  <th className="px-3 py-2.5">Verified</th>
                  <th className="px-3 py-2.5">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {onboarding.onboarded_customers.map((c) => (
                  <tr key={c.customer_user_id} className="align-top">
                    <td className="px-3 py-2.5">
                      <p className="m-0 text-xs font-medium text-ink">{c.full_name}</p>
                      <p className="m-0 mt-0.5 text-[11px] text-muted">{c.email}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink">
                      {c.attribution_method === "referral_link"
                        ? "Referral link"
                        : "Assisted registration"}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {formatDateTime(c.attributed_at)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {formatDateTime(c.verified_at)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {formatDateTime(c.registered_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card
        title="Follow-up summary"
        description={`Assigned customers: ${followups.assigned_customers} · completed all time: ${followups.completed_all_time} · last follow-up: ${followups.last_follow_up_at ? formatDateTime(followups.last_follow_up_at) : "—"}.`}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: "Scheduled in period", value: followups.total_in_period },
            { label: "Completed", value: followups.completed },
            { label: "Pending", value: followups.pending },
            { label: "Overdue (all pending)", value: followups.overdue },
            { label: "Completion rate", value: `${followups.completion_rate.toFixed(1)}%` },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-ink/8 bg-nav/30 px-3.5 py-3"
            >
              <p className="m-0 text-[11px] font-medium text-muted">{item.label}</p>
              <p className="m-0 mt-1 text-lg font-semibold text-ink tabular-nums">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export default function SalesmanPerformancePage() {
  return (
    <PermissionGate moduleKey="salesman">
      <Suspense fallback={<PageLoader label="Loading performance..." />}>
        <PerformanceContent />
      </Suspense>
    </PermissionGate>
  );
}
