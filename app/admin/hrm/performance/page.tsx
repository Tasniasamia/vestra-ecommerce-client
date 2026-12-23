"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  BarChart3,
  Info,
  Medal,
  RefreshCw,
  Save,
  Settings2,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import {
  useHrmPerformance,
  useHrmPerformanceSettings,
  useUpdatePerformanceSettings,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDuration,
  monthStart,
  todayDhakaDate,
} from "@/lib/hrm-format";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  ProgressBar,
  StatCard,
  inputClass,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

function endOfMonth(date: string): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${date.slice(0, 8)}${String(last).padStart(2, "0")}`;
}

function PerformanceContent() {
  const canUpdate = useHrmCan("hrm_performance", "update");
  const today = todayDhakaDate();
  const [from, setFrom] = useState(monthStart(today));
  const [to, setTo] = useState(endOfMonth(today));
  const [department, setDepartment] = useState("");

  const filters = useMemo(
    () => ({
      from: from || undefined,
      to: to || undefined,
      ...(department.trim() ? { department: department.trim() } : {}),
      limit: 100,
    }),
    [from, to, department],
  );

  const { data, isLoading, isError, error, refetch, isFetching } = useHrmPerformance(filters);
  const { data: settingsData, isLoading: settingsLoading } = useHrmPerformanceSettings();
  const updateSettings = useUpdatePerformanceSettings();

  const leaderboard = data?.leaderboard ?? [];
  const scoring = data?.scoring;

  const [form, setForm] = useState({
    attendance_weight: "0.65",
    punctuality_weight: "0.25",
    overtime_weight: "0.1",
    overtime_points_per_hour: "10",
  });

  useEffect(() => {
    if (!settingsData?.settings) return;
    const s = settingsData.settings;
    setForm({
      attendance_weight: String(s.attendance_weight),
      punctuality_weight: String(s.punctuality_weight),
      overtime_weight: String(s.overtime_weight),
      overtime_points_per_hour: String(s.overtime_points_per_hour),
    });
  }, [settingsData]);

  const weightSum =
    Number(form.attendance_weight || 0) +
    Number(form.punctuality_weight || 0) +
    Number(form.overtime_weight || 0);

  const saveSettings = () => {
    if (Math.abs(weightSum - 1) > 0.001) {
      toast.error("Weights must add up to 1.0 (100%).");
      return;
    }
    if (Number(form.overtime_points_per_hour) < 0) {
      toast.error("Overtime points per hour cannot be negative.");
      return;
    }
    updateSettings.mutate(
      {
        attendance_weight: Number(form.attendance_weight || 0),
        punctuality_weight: Number(form.punctuality_weight || 0),
        overtime_weight: Number(form.overtime_weight || 0),
        overtime_points_per_hour: Number(form.overtime_points_per_hour || 0),
      },
      {
        onSuccess: () => toast.success("Performance scoring settings saved."),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const resetToCurrentMonth = () => {
    const now = todayDhakaDate();
    setFrom(monthStart(now));
    setTo(endOfMonth(now));
    setDepartment("");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Performance Leaderboard"
        description="Transparent, configurable employee performance scoring based on attendance, punctuality and overtime for the selected period."
        actions={
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Employees scored"
          value={data?.total_employees ?? 0}
          sub={data ? `${formatDate(data.period.from)} – ${formatDate(data.period.to)}` : "—"}
          icon={BarChart3}
        />
        <StatCard
          label="Average score"
          value={data ? data.average_score.toFixed(2) : "—"}
          sub="Out of 100"
          icon={Award}
          tone="info"
        />
        <StatCard
          label="Top score"
          value={leaderboard[0] ? leaderboard[0].score.toFixed(2) : "—"}
          sub={leaderboard[0]?.full_name ?? "No data"}
          icon={Trophy}
          tone="success"
        />
        <StatCard
          label="Overtime points/hr"
          value={scoring?.overtime_points_per_hour ?? "—"}
          sub={
            scoring
              ? `Weights ${scoring.weights.attendance} / ${scoring.weights.punctuality} / ${scoring.weights.overtime}`
              : "—"
          }
          icon={Settings2}
          tone="warning"
        />
      </div>

      <Card
        title="Scoring Period & Filters"
        actions={
          <button
            type="button"
            onClick={resetToCurrentMonth}
            className="cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-nav"
          >
            Current Month
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="From">
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="To">
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Department">
            <input
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className={inputClass}
              placeholder="Filter by department"
            />
          </Field>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setFrom("");
                setTo("");
                setDepartment("");
              }}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Clear Filters
            </button>
          </div>
        </div>
        {scoring ? (
          <p className="mt-4 flex items-start gap-2 rounded-lg bg-nav/60 px-4 py-3 text-xs text-muted">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>
              <span className="font-medium text-ink">Formula: </span>
              {scoring.formula ??
                "score = attendance_rate × attendance_weight + punctuality_rate × punctuality_weight + min(100, overtime_hours × overtime_points_per_hour) × overtime_weight"}
              . Current weights: attendance {scoring.weights.attendance}, punctuality{" "}
              {scoring.weights.punctuality}, overtime {scoring.weights.overtime}; overtime points per
              hour {scoring.overtime_points_per_hour}.
              {scoring.updated_at ? ` Last updated ${formatDate(scoring.updated_at.slice(0, 10))}.` : ""}
            </span>
          </p>
        ) : null}
      </Card>

      {isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ErrorBanner
            message={getApiErrorMessage(error, "Unable to load the performance leaderboard.")}
          />
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
          >
            Retry
          </button>
        </div>
      ) : null}

      <Card
        title="Leaderboard"
        description="Attendance rate = present-equivalent days ÷ scheduled days; punctuality rate = on-time days ÷ attended days."
      >
        {isLoading ? (
          <p className="py-12 text-center text-xs text-muted">Calculating performance...</p>
        ) : leaderboard.length === 0 ? (
          <EmptyState
            title="No performance data for this period"
            description="No active employees or attendance records were found for the selected period and filters."
            icon={Trophy}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className={tableHeadClass()}>
                <tr>
                  <th className={tableCellClass()}>Rank</th>
                  <th className={tableCellClass()}>Employee</th>
                  <th className={tableCellClass()}>Department</th>
                  <th className={tableCellClass()}>Attendance</th>
                  <th className={tableCellClass()}>Punctuality</th>
                  <th className={tableCellClass()}>Overtime</th>
                  <th className={tableCellClass()}>Score</th>
                  <th className={tableCellClass()}>Breakdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {leaderboard.map((row) => (
                  <tr key={row.employee_id} className="hover:bg-nav/40">
                    <td className={tableCellClass()}>
                      <span className="inline-flex items-center gap-1.5">
                        {row.rank <= 3 ? (
                          <Medal
                            className={`size-4 ${
                              row.rank === 1
                                ? "text-amber-500"
                                : row.rank === 2
                                  ? "text-slate-400"
                                  : "text-amber-700"
                            }`}
                          />
                        ) : null}
                        <span className="text-xs font-semibold text-ink tabular-nums">
                          #{row.rank}
                        </span>
                      </span>
                    </td>
                    <td className={tableCellClass()}>
                      <Link
                        href={`/admin/hrm/employees/${row.employee_id}`}
                        className="text-xs font-medium text-ink hover:underline"
                      >
                        {row.full_name}
                      </Link>
                      <p className="text-[11px] text-muted">
                        {row.employee_code ?? "—"} · {row.designation ?? "—"}
                      </p>
                    </td>
                    <td className={`${tableCellClass()} text-xs text-muted`}>
                      {row.department ?? "—"}
                    </td>
                    <td className={tableCellClass()}>
                      <p className="text-xs font-medium text-ink tabular-nums">
                        {row.breakdown.attendance_rate.toFixed(1)}%
                      </p>
                      <div className="mt-1 w-24">
                        <ProgressBar
                          value={row.breakdown.attendance_rate}
                          tone={row.breakdown.attendance_rate >= 80 ? "emerald" : "amber"}
                        />
                      </div>
                    </td>
                    <td className={tableCellClass()}>
                      <p className="text-xs font-medium text-ink tabular-nums">
                        {row.breakdown.punctuality_rate.toFixed(1)}%
                      </p>
                      <div className="mt-1 w-24">
                        <ProgressBar
                          value={row.breakdown.punctuality_rate}
                          tone={row.breakdown.punctuality_rate >= 80 ? "emerald" : "amber"}
                        />
                      </div>
                    </td>
                    <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                      {formatDuration(row.overtime_minutes)}
                      <p className="text-[11px]">score {row.breakdown.overtime_score.toFixed(1)}</p>
                    </td>
                    <td className={tableCellClass()}>
                      <span className="inline-flex min-w-[56px] items-center justify-center rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
                        {row.score.toFixed(2)}
                      </span>
                    </td>
                    <td className={`${tableCellClass()} text-[11px] text-muted`}>
                      <div className="flex flex-wrap gap-1">
                        <Badge tone="neutral">Present {row.present_days}</Badge>
                        <Badge tone="neutral">Scheduled {row.scheduled_days}</Badge>
                        <Badge tone="warning">Late {row.late_days}</Badge>
                        <Badge tone="danger">Absent {row.absent_days}</Badge>
                        <Badge tone="info">Leave {row.approved_leave_days}</Badge>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card
        title="Scoring Configuration"
        description="Weights must total 1.0. Changes apply to future leaderboard calculations and are recorded in the audit log."
      >
        {settingsLoading ? (
          <p className="py-6 text-center text-xs text-muted">Loading scoring settings...</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Attendance weight" hint="0 to 1">
              <input
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={form.attendance_weight}
                onChange={(e) => setForm({ ...form, attendance_weight: e.target.value })}
                className={inputClass}
                disabled={!canUpdate}
              />
            </Field>
            <Field label="Punctuality weight" hint="0 to 1">
              <input
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={form.punctuality_weight}
                onChange={(e) => setForm({ ...form, punctuality_weight: e.target.value })}
                className={inputClass}
                disabled={!canUpdate}
              />
            </Field>
            <Field label="Overtime weight" hint="0 to 1">
              <input
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={form.overtime_weight}
                onChange={(e) => setForm({ ...form, overtime_weight: e.target.value })}
                className={inputClass}
                disabled={!canUpdate}
              />
            </Field>
            <Field label="Overtime points per hour" hint="Overtime score capped at 100">
              <input
                type="number"
                min="0"
                max="1000"
                step="0.5"
                value={form.overtime_points_per_hour}
                onChange={(e) => setForm({ ...form, overtime_points_per_hour: e.target.value })}
                className={inputClass}
                disabled={!canUpdate}
              />
            </Field>
            <div className="sm:col-span-2 lg:col-span-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-nav/60 px-4 py-3">
                <p className="text-xs text-muted">
                  Weight sum:{" "}
                  <span
                    className={`font-semibold tabular-nums ${
                      Math.abs(weightSum - 1) <= 0.001 ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {weightSum.toFixed(2)}
                  </span>{" "}
                  / 1.00
                  {!canUpdate ? " · You have view-only access to performance settings." : ""}
                </p>
                {canUpdate ? (
                  <button
                    type="button"
                    onClick={saveSettings}
                    disabled={updateSettings.isPending}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
                  >
                    <Save className="size-4" />
                    {updateSettings.isPending ? "Saving..." : "Save Scoring Settings"}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export default function AdminHrmPerformancePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_performance">
      <PerformanceContent />
    </PermissionGate>
    </Suspense>
  );
}
