"use client";

import { Suspense, useMemo, useState } from "react";
import {
  Award,
  BarChart3,
  CalendarDays,
  Info,
  Medal,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { useMyPerformance } from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDuration,
  monthStart,
  todayDhakaDate,
} from "@/lib/hrm-format";
import {
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  ProgressBar,
  StatCard,
  inputClass,
} from "@/components/hrm/ui";

function endOfMonth(date: string): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${date.slice(0, 8)}${String(last).padStart(2, "0")}`;
}

function EmployeePerformancePageContent() {
  const today = todayDhakaDate();
  const [from, setFrom] = useState(monthStart(today));
  const [to, setTo] = useState(endOfMonth(today));

  const filters = useMemo(
    () => ({ ...(from ? { from } : {}), ...(to ? { to } : {}) }),
    [from, to],
  );

  const { data, isLoading, isError, error, refetch, isFetching } =
    useMyPerformance(filters);
  const perf = data?.performance ?? null;
  const scoring = data?.scoring;

  const resetMonth = () => {
    const now = todayDhakaDate();
    setFrom(monthStart(now));
    setTo(endOfMonth(now));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Performance"
        description="Transparent performance score based on attendance, punctuality and overtime. The scoring weights and formula are shown below."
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

      <Card
        title="Scoring Period"
        actions={
          <button
            type="button"
            onClick={resetMonth}
            className="cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-nav"
          >
            Current Month
          </button>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setFrom("");
                setTo("");
              }}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Clear Dates
            </button>
          </div>
        </div>
        {scoring ? (
          <p className="mt-4 flex items-start gap-2 rounded-lg bg-nav/60 px-4 py-3 text-xs text-muted">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>
              <span className="font-medium text-ink">Formula: </span>
              score = attendance_rate × {scoring.weights.attendance} + punctuality_rate ×{" "}
              {scoring.weights.punctuality} + min(100, overtime_hours ×{" "}
              {scoring.overtime_points_per_hour}) × {scoring.weights.overtime}. Weights always add
              up to 1.0.
            </span>
          </p>
        ) : null}
      </Card>

      {isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ErrorBanner
            message={getApiErrorMessage(error, "Unable to load your performance.")}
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

      {isLoading ? (
        <p className="py-12 text-center text-xs text-muted">Calculating performance...</p>
      ) : !perf ? (
        <Card>
          <EmptyState
            title="No performance data"
            description="No performance score is available for the selected period. Try another period or wait until attendance is recorded."
            icon={Award}
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard
              label="Overall score"
              value={perf.score.toFixed(2)}
              sub="Out of 100"
              icon={Award}
              tone="success"
            />
            <StatCard
              label="Rank"
              value={`#${perf.rank}`}
              sub={data ? `${formatDate(data.period.from)} – ${formatDate(data.period.to)}` : "—"}
              icon={Medal}
              tone="info"
            />
            <StatCard
              label="Attendance rate"
              value={`${perf.breakdown.attendance_rate.toFixed(1)}%`}
              sub={`${perf.present_days} present of ${perf.scheduled_days} scheduled`}
              icon={BarChart3}
            />
            <StatCard
              label="Punctuality rate"
              value={`${perf.breakdown.punctuality_rate.toFixed(1)}%`}
              sub={`${perf.late_days} late days`}
              icon={TrendingUp}
              tone="warning"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card
              title="Score Breakdown"
              description="Each component is scored 0–100 and multiplied by its configured weight."
            >
              <div className="space-y-4">
                <BreakdownRow
                  label="Attendance"
                  description="Present-equivalent days ÷ scheduled workdays"
                  rate={perf.breakdown.attendance_rate}
                  weight={perf.breakdown.weights.attendance}
                />
                <BreakdownRow
                  label="Punctuality"
                  description="On-time days ÷ attended days"
                  rate={perf.breakdown.punctuality_rate}
                  weight={perf.breakdown.weights.punctuality}
                />
                <BreakdownRow
                  label="Overtime"
                  description={`Overtime hours × ${
                    scoring?.overtime_points_per_hour ?? "—"
                  } points per hour (capped at 100)`}
                  rate={perf.breakdown.overtime_score}
                  weight={perf.breakdown.weights.overtime}
                />
                <div className="rounded-xl bg-ink px-4 py-3 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-white/70">Final weighted score</span>
                    <span className="text-xl font-semibold tabular-nums">
                      {perf.score.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            <Card
              title="Attendance Details"
              description="Raw counts used to compute your score for this period."
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Tile label="Scheduled days" value={perf.scheduled_days} />
                <Tile label="Attendance records" value={perf.attendance_records} />
                <Tile label="Present days" value={perf.present_days} tone="emerald" />
                <Tile label="Late days" value={perf.late_days} tone="amber" />
                <Tile label="Early leave days" value={perf.early_leave_days} tone="amber" />
                <Tile label="Half days" value={perf.half_days} tone="sky" />
                <Tile label="Absent days" value={perf.absent_days} tone="red" />
                <Tile label="Approved leave" value={perf.approved_leave_days} tone="sky" />
                <Tile
                  label="Overtime"
                  value={formatDuration(perf.overtime_minutes)}
                  tone="emerald"
                />
                <Tile
                  label="Late minutes"
                  value={perf.total_late_minutes}
                  tone="amber"
                />
                <Tile
                  label="Early minutes"
                  value={perf.total_early_minutes}
                  tone="amber"
                />
                <Tile
                  label="Worked"
                  value={formatDuration(perf.worked_minutes)}
                  tone="sky"
                />
              </div>
              <p className="mt-4 flex items-start gap-2 rounded-lg bg-nav/60 px-3 py-2.5 text-[11px] text-muted">
                <CalendarDays className="mt-0.5 size-3.5 shrink-0" />
                Approved leave counts toward attendance and is not penalised. Weekly off days and
                holidays are excluded from scheduled workdays.
              </p>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function BreakdownRow({
  label,
  description,
  rate,
  weight,
}: {
  label: string;
  description: string;
  rate: number;
  weight: number;
}) {
  const contribution = rate * weight;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-3 text-xs">
        <div>
          <p className="font-medium text-ink">{label}</p>
          <p className="text-[11px] text-muted">{description}</p>
        </div>
        <div className="text-right whitespace-nowrap">
          <p className="font-semibold text-ink tabular-nums">{rate.toFixed(1)}%</p>
          <p className="text-[10px] text-muted">
            × {weight} = {contribution.toFixed(2)}
          </p>
        </div>
      </div>
      <ProgressBar value={rate} tone={rate >= 80 ? "emerald" : "amber"} />
    </div>
  );
}

function Tile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone?: "emerald" | "amber" | "red" | "sky";
}) {
  const toneClass =
    tone === "emerald"
      ? "bg-emerald-50 text-emerald-800 border-emerald-100"
      : tone === "amber"
        ? "bg-amber-50 text-amber-800 border-amber-100"
        : tone === "red"
          ? "bg-red-50 text-red-700 border-red-100"
          : tone === "sky"
            ? "bg-sky-50 text-sky-800 border-sky-100"
            : "bg-nav/60 text-ink border-transparent";
  return (
    <div className={`rounded-lg border px-3 py-2.5 ${toneClass}`}>
      <p className="text-[10px] font-medium tracking-wide uppercase opacity-80">{label}</p>
      <p className="mt-0.5 text-base font-semibold tabular-nums">{value}</p>
    </div>
  );
}

export default function EmployeePerformancePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeePerformancePageContent />
    </Suspense>
  );
}
