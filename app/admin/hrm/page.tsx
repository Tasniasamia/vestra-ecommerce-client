"use client";

import { useMoney } from "@/hooks/use-money";
import { Suspense } from "react";

import Link from "next/link";
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  CalendarOff,
  Clock,
  LayoutDashboard,
  Trophy,
  UserCog,
  Users,
} from "lucide-react";
import { useHrmDashboard } from "@/hooks/api/use-hrm";
import { useMe } from "@/hooks/api/use-auth";
import { hasPermission } from "@/lib/hrm-permissions";
import { formatDate, formatDateTime, humanize } from "@/lib/hrm-format";
import { getApiErrorMessage } from "@/lib/api/client";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PageLoader,
  ProgressBar,
  StatCard,
  statusTone,
} from "@/components/hrm/ui";

const QUICK_LINKS = [
  {
    href: "/admin/hrm/employees",
    label: "Employees",
    description: "Profiles, salary history & permissions",
    icon: UserCog,
    permission: "hrm_employees" as const,
  },
  {
    href: "/admin/hrm/roles",
    label: "Roles & Permissions",
    description: "Role model & granular module access",
    icon: UserCog,
    permission: "hrm_employees" as const,
  },
  {
    href: "/admin/hrm/schedules",
    label: "Shifts & Schedules",
    description: "Shifts, rosters & bulk assignment",
    icon: CalendarDays,
    permission: "hrm_schedules" as const,
  },
  {
    href: "/admin/hrm/attendance",
    label: "Attendance",
    description: "Daily records, lates & corrections",
    icon: Clock,
    permission: "hrm_attendance" as const,
  },
  {
    href: "/admin/hrm/leave",
    label: "Leave & Holidays",
    description: "Requests, balances, holidays & types",
    icon: CalendarOff,
    permission: "hrm_leave" as const,
  },
  {
    href: "/admin/hrm/shift-exchanges",
    label: "Shift Exchanges",
    description: "Review employee swap requests",
    icon: ArrowLeftRight,
    permission: "hrm_shift_exchange" as const,
  },
  {
    href: "/admin/hrm/payroll",
    label: "Payroll",
    description: "Policies, runs & adjustments",
    icon: Banknote,
    permission: "hrm_payroll" as const,
  },
  {
    href: "/admin/hrm/payouts",
    label: "Payouts",
    description: "Stripe Checkout & cash confirmation",
    icon: Banknote,
    permission: "hrm_payments" as const,
  },
  {
    href: "/admin/hrm/performance",
    label: "Performance",
    description: "Attendance-based leaderboard",
    icon: Trophy,
    permission: "hrm_performance" as const,
  },
  {
    href: "/admin/hrm/activity",
    label: "Activity Log",
    description: "Audit trail across HRM actions",
    icon: Activity,
    permission: "hrm_activity" as const,
  },
];

function HrmDashboardContent() {
  const money = useMoney();
  const { data, isLoading, isError, error, refetch } = useHrmDashboard();
  const { data: me } = useMe();
  const role = me?.user?.role;
  const permissions = me?.permissions;

  if (isLoading) return <PageLoader label="Loading HRM dashboard..." />;
  if (isError || !data) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={getApiErrorMessage(error, "Unable to load the HRM dashboard.")} />
        <button
          type="button"
          onClick={() => refetch()}
          className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const maxDepartment = Math.max(1, ...data.departments.map((d) => d.count));
  const quickLinks = QUICK_LINKS.filter((item) =>
    hasPermission(role, permissions, item.permission, "view"),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="HRM Dashboard"
        description={`Workforce overview for ${formatDate(data.date)} — headcount, attendance, pending requests and payroll status.`}
        actions={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-muted shadow-xs">
            <LayoutDashboard className="size-3.5" />
            {formatDate(data.date)}
          </span>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Employees"
          value={data.employees.total}
          sub={`${data.employees.active} active · ${data.employees.on_leave} on leave · ${data.employees.new_this_month} new this month`}
          icon={Users}
          tone="neutral"
        />
        <StatCard
          label="Present Today"
          value={data.attendance_today.present_like}
          sub={`${data.attendance_today.late} late · ${data.attendance_today.half_day} half-day · ${data.attendance_today.absent} absent`}
          icon={Clock}
          tone="success"
        />
        <StatCard
          label="Open Clock-ins"
          value={data.attendance_today.open_clock_ins}
          sub={`${data.attendance_today.clocked_in} attendance records today`}
          icon={CalendarDays}
          tone="info"
        />
        <StatCard
          label="Pending Requests"
          value={data.pending_leave_requests + data.pending_shift_exchanges}
          sub={`${data.pending_leave_requests} leave · ${data.pending_shift_exchanges} shift exchanges`}
          icon={ArrowLeftRight}
          tone="warning"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card
          title="Departments"
          description="Active and on-leave employees by department"
          className="xl:col-span-1"
        >
          {data.departments.length === 0 ? (
            <EmptyState
              title="No departments yet"
              description="Add employees with departments to see the headcount split."
              icon={Users}
            />
          ) : (
            <ul className="space-y-4">
              {data.departments.map((dept) => (
                <li key={dept.department}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-ink">{dept.department}</span>
                    <span className="tabular-nums text-muted">{dept.count}</span>
                  </div>
                  <ProgressBar value={dept.count} max={maxDepartment} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Latest Payroll Runs"
          description="Most recent payroll periods"
          className="xl:col-span-2"
          actions={
            hasPermission(role, permissions, "hrm_payroll", "view") ? (
              <Link
                href="/admin/hrm/payroll"
                className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
              >
                Open payroll <ArrowUpRight className="size-3.5" />
              </Link>
            ) : null
          }
        >
          {data.latest_payroll_runs.length === 0 ? (
            <EmptyState
              title="No payroll runs yet"
              description="Configure a payroll policy, then create a monthly run."
              icon={Banknote}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Period</th>
                    <th className="px-4 py-2.5">Pay date</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Net payable</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.latest_payroll_runs.map((run) => (
                    <tr key={run.id} className="hover:bg-nav/40">
                      <td className="px-4 py-3 font-medium text-ink">
                        {String(run.period_month).padStart(2, "0")}/{run.period_year}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">{formatDate(run.pay_date)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone(run.status)}>{humanize(run.status)}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink">
                        {money(run.total_net, run.currency)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/hrm/payroll/${run.id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
                        >
                          View <ArrowUpRight className="size-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card
          title="Upcoming Holidays"
          description="Next public/company holidays"
          actions={
            hasPermission(role, permissions, "hrm_leave", "view") ? (
              <Link
                href="/admin/hrm/leave"
                className="text-xs font-medium text-ink hover:underline"
              >
                Manage
              </Link>
            ) : null
          }
        >
          {data.upcoming_holidays.length === 0 ? (
            <EmptyState title="No upcoming holidays" icon={CalendarOff} />
          ) : (
            <ul className="divide-y divide-border">
              {data.upcoming_holidays.map((holiday) => (
                <li key={holiday.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{holiday.name}</p>
                    <p className="text-xs text-muted">{formatDate(holiday.holiday_date)}</p>
                  </div>
                  <Badge tone={holiday.is_paid ? "success" : "warning"}>
                    {holiday.is_paid ? "Paid" : "Unpaid"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Recent Activity"
          description="Latest HRM audit events"
          className="xl:col-span-2"
          actions={
            hasPermission(role, permissions, "hrm_activity", "view") ? (
              <Link
                href="/admin/hrm/activity"
                className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
              >
                Full log <ArrowUpRight className="size-3.5" />
              </Link>
            ) : null
          }
        >
          {data.recent_activity.length === 0 ? (
            <EmptyState title="No HRM activity recorded yet" icon={Activity} />
          ) : (
            <ul className="divide-y divide-border">
              {data.recent_activity.map((log) => (
                <li key={log.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-ink">
                      <span className="font-medium">{log.actor_name ?? "System"}</span>{" "}
                      <span className="text-muted">{humanize(log.action)}</span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      {humanize(log.entity_type)}
                      {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] whitespace-nowrap text-muted">
                    {formatDateTime(log.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {quickLinks.length > 0 ? (
        <Card title="HRM Workspace" description="Jump to a module">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-start gap-3 rounded-lg border border-ink/8 bg-white p-4 transition-colors hover:border-ink/25 hover:bg-nav/40"
                >
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-nav text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                    <Icon className="size-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">{item.label}</span>
                    <span className="mt-0.5 block text-xs text-muted">{item.description}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}

export default function AdminHrmDashboardPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_dashboard">
      <HrmDashboardContent />
    </PermissionGate>
    </Suspense>
  );
}
