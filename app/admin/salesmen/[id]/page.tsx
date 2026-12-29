"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  Link2,
  RefreshCw,
  ShoppingBag,
  Trophy,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Card,
  ErrorBanner,
  PageHeader,
  PageLoader,
  StatCard,
} from "@/components/hrm/ui";
import {
  AdminCustomersPanel,
  AdminFollowupsPanel,
  AdminSalesmanOrdersPanel,
  SalesmanStatusBadge,
} from "@/components/salesman/AdminPanels";
import {
  AttendanceBreakdown,
  PeriodFilter,
  ScoreBreakdown,
} from "@/components/salesman/SalesmanShared";
import { useAdminSalesmanDetail } from "@/hooks/api/use-salesman";
import { getApiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";

type DetailTab = "performance" | "orders" | "customers" | "followups" | "attendance";

const TABS: Array<{ key: DetailTab; label: string }> = [
  { key: "performance", label: "Performance" },
  { key: "orders", label: "Orders & Confirmations" },
  { key: "customers", label: "Customers" },
  { key: "followups", label: "Follow-ups" },
  { key: "attendance", label: "Attendance" },
];

function SalesmanDetailContent() {
  const params = useParams<{ id: string }>();
  const id = String(params.id ?? "");
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [tab, setTab] = useState<DetailTab>("performance");

  const queryParams = {
    ...(period.from ? { from: period.from } : {}),
    ...(period.to ? { to: period.to } : {}),
  };
  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminSalesmanDetail(id, queryParams);

  if (isLoading) return <PageLoader label="Loading salesman details..." />;
  if (isError || !data) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/salesmen"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink underline-offset-2 hover:underline"
        >
          <ArrowLeft className="size-3.5" /> Back to Salesman Management
        </Link>
        <ErrorBanner
          message={getApiErrorMessage(
            error,
            "Unable to load this salesman's details. They may no longer be an active salesman.",
          )}
        />
      </div>
    );
  }

  const s = data.salesman;
  const copyReferral = async () => {
    if (!data.referral_link_path) return;
    const url = `${window.location.origin}${data.referral_link_path}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Referral link copied.");
    } catch {
      toast.error(`Copy failed. Share this link manually: ${url}`);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/admin/salesmen"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink underline-offset-2 hover:underline"
        >
          <ArrowLeft className="size-3.5" /> Back to Salesman Management
        </Link>
      </div>

      <PageHeader
        title={s.full_name}
        description={`${s.email}${s.employee_code ? ` · ${s.employee_code}` : ""}${s.department ? ` · ${s.department}` : ""}${s.designation ? ` · ${s.designation}` : ""} — period ${data.period.from} → ${data.period.to} (Asia/Dhaka).`}
        actions={
          <>
            <PeriodFilter from={period.from} to={period.to} onChange={setPeriod} />
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
            >
              <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} /> Refresh
            </button>
          </>
        }
      />

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <SalesmanStatusBadge active status={s.status} />
              <span className="text-xs text-muted">
                Salesman since{" "}
                {s.salesman_assigned_at
                  ? new Date(s.salesman_assigned_at).toLocaleDateString()
                  : "—"}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <Link2 className="size-3.5" />
              <span className="font-medium text-ink">
                {s.salesman_referral_code ?? "No referral code"}
              </span>
              {data.referral_link_path ? (
                <>
                  <span className="truncate">{data.referral_link_path}</span>
                  <button
                    type="button"
                    onClick={copyReferral}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-ink/15 bg-white px-2 py-1 text-[11px] font-medium text-ink transition-colors hover:bg-nav"
                  >
                    <Copy className="size-3" /> Copy
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Overall score"
          value={`${data.overall_score.toFixed(1)} / 100`}
          sub="Weighted across 4 components"
          icon={Trophy}
          tone="info"
        />
        <StatCard
          label="New customers"
          value={data.onboarding.new_customers}
          sub={`Target ${data.onboarding.target} · ${data.onboarding.total_attributed_customers} attributed all time`}
          icon={UserPlus}
          tone="success"
        />
        <StatCard
          label="Confirmation rate"
          value={`${data.orders.confirmation_rate.toFixed(1)}%`}
          sub={`${data.orders.confirmed_orders} confirmed · ${data.orders.pending_orders} pending · ${data.orders.cancelled_orders} cancelled`}
          icon={CheckCircle2}
          tone="neutral"
        />
        <StatCard
          label="Follow-ups completed"
          value={data.followups.completed}
          sub={`${data.followups.pending} pending · ${data.followups.overdue} overdue · rate ${data.followups.completion_rate.toFixed(1)}%`}
          icon={CalendarClock}
          tone={data.followups.overdue > 0 ? "warning" : "success"}
        />
        <StatCard
          label="Attendance score"
          value={data.attendance.score.toFixed(1)}
          sub={`${data.attendance.present_days}/${data.attendance.scheduled_days} days present · ${data.attendance.late_days} late`}
          icon={Clock}
          tone="neutral"
        />
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-lg border border-ink/8 bg-nav/60 p-1" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={cn(
              "cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium transition-colors",
              tab === item.key ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "performance" && (
        <div className="space-y-5">
          <ScoreBreakdown metrics={data} />
          <div className="grid gap-5 lg:grid-cols-2">
            <Card
              title="Order metrics"
              description="Breakdown of the confirmation component. Orders are distinct rows — no double counting."
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { label: "Assigned orders", value: data.orders.assigned_orders },
                  { label: "Confirmed orders", value: data.orders.confirmed_orders },
                  { label: "Confirmed from queue", value: data.orders.confirmed_from_queue },
                  { label: "Pending orders", value: data.orders.pending_orders },
                  { label: "Cancelled orders", value: data.orders.cancelled_orders },
                  { label: "Shipped orders", value: data.orders.shipped_orders },
                  { label: "Delivered orders", value: data.orders.delivered_orders },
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
            <Card
              title="Onboarding metrics"
              description="Only verified attributions are counted as onboarded customers; existing customers are never re-attributed."
            >
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "New verified customers (period)", value: data.onboarding.new_customers },
                  { label: "Onboarding target", value: data.onboarding.target },
                  { label: "Via referral link", value: data.onboarding.by_method.referral_link },
                  {
                    label: "Via assisted registration",
                    value: data.onboarding.by_method.assisted_registration,
                  },
                  { label: "Onboarding score", value: data.onboarding.score.toFixed(1) },
                  {
                    label: "Attributed customers (all time)",
                    value: data.onboarding.total_attributed_customers,
                  },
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
        </div>
      )}

      {tab === "orders" && <AdminSalesmanOrdersPanel salesmanId={id} />}
      {tab === "customers" && (
        <AdminCustomersPanel fixedSalesmanId={id} salesmen={[s]} />
      )}
      {tab === "followups" && <AdminFollowupsPanel fixedSalesmanId={id} salesmen={[s]} />}
      {tab === "attendance" && <AttendanceBreakdown attendance={data.attendance} />}
    </div>
  );
}

export default function AdminSalesmanDetailPage() {
  return (
    <PermissionGate moduleKey="salesman">
      <Suspense fallback={<PageLoader label="Loading salesman details..." />}>
        <SalesmanDetailContent />
      </Suspense>
    </PermissionGate>
  );
}
