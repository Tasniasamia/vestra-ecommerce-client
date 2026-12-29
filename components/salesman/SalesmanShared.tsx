"use client";

import type { ReactNode } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Percent,
  UserPlus,
} from "lucide-react";
import { Badge, Card, ProgressBar, StatCard, inputClass } from "@/components/hrm/ui";
import type {
  SalesmanAttendanceMetrics,
  SalesmanFollowup,
  SalesmanMetrics,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** ISO timestamp → value usable by `<input type="datetime-local">` (local time). */
export function toDateTimeLocalValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `<input type="datetime-local">` value → ISO string (empty string → null). */
export function fromDateTimeLocalValue(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isFollowupOverdue(f: {
  status: string;
  follow_up_at: string;
}): boolean {
  return f.status === "pending" && new Date(f.follow_up_at).getTime() < Date.now();
}

export function formatHours(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
}

export function FollowupStatusBadge({ followup }: { followup: SalesmanFollowup }) {
  if (followup.status === "completed") {
    return <Badge tone="success">Completed</Badge>;
  }
  if (isFollowupOverdue(followup)) {
    return <Badge tone="danger">Overdue</Badge>;
  }
  return <Badge tone="warning">Pending</Badge>;
}

export function PeriodFilter({
  from,
  to,
  onChange,
  className,
}: {
  from: string;
  to: string;
  onChange: (next: { from: string; to: string }) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end gap-2", className)}>
      <label className="block">
        <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
          From
        </span>
        <input
          type="date"
          aria-label="Period start date"
          value={from}
          max={to || undefined}
          onChange={(e) => onChange({ from: e.target.value, to })}
          className={`${inputClass} w-[150px] py-1.5 text-xs`}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
          To
        </span>
        <input
          type="date"
          aria-label="Period end date"
          value={to}
          min={from || undefined}
          onChange={(e) => onChange({ from, to: e.target.value })}
          className={`${inputClass} w-[150px] py-1.5 text-xs`}
        />
      </label>
      {(from || to) && (
        <button
          type="button"
          onClick={() => onChange({ from: "", to: "" })}
          className="cursor-pointer rounded-md border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:text-ink"
        >
          Current month
        </button>
      )}
    </div>
  );
}

export function ScoreBreakdown({ metrics }: { metrics: SalesmanMetrics }) {
  const { scoring, overall_score, onboarding, orders, followups, attendance } = metrics;
  const components = scoring.components ?? {
    onboarding_score: onboarding.score,
    confirmation_score: orders.confirmation_rate,
    followup_score: followups.completion_rate,
    attendance_score: attendance.score,
  };
  const rows: Array<{
    key: string;
    label: string;
    value: string;
    detail: string;
    score: number;
    weight: number;
    icon: typeof UserPlus;
    tone: "info" | "success" | "warning" | "neutral";
  }> = [
    {
      key: "onboarding",
      label: "Customer onboarding",
      value: `${onboarding.new_customers} / ${onboarding.target} customers`,
      detail: `Target ${onboarding.target} verified new customers · ${onboarding.total_attributed_customers} attributed in total`,
      score: components.onboarding_score,
      weight: scoring.weights.onboarding,
      icon: UserPlus,
      tone: "info",
    },
    {
      key: "confirmation",
      label: "Order confirmation",
      value: `${orders.confirmed_orders} confirmed · ${orders.pending_orders} pending · ${orders.cancelled_orders} cancelled`,
      detail: `${orders.assigned_orders} assigned orders · ${orders.confirmed_from_queue} confirmed from the unassigned queue · rate ${orders.confirmation_rate.toFixed(1)}%`,
      score: components.confirmation_score,
      weight: scoring.weights.confirmation,
      icon: CheckCircle2,
      tone: "success",
    },
    {
      key: "followup",
      label: "Customer follow-ups",
      value: `${followups.completed} completed · ${followups.pending} pending`,
      detail: `${followups.overdue} overdue overall · completion rate ${followups.completion_rate.toFixed(1)}%`,
      score: components.followup_score,
      weight: scoring.weights.followup,
      icon: CalendarClock,
      tone: "warning",
    },
    {
      key: "attendance",
      label: "Attendance & working time",
      value: `${attendance.present_days} present / ${attendance.scheduled_days} scheduled`,
      detail: `Source: existing HRM attendance engine · punctuality ${attendance.punctuality_rate.toFixed(1)}% · compliance ${attendance.compliance_rate.toFixed(1)}%`,
      score: components.attendance_score,
      weight: scoring.weights.attendance,
      icon: Clock,
      tone: "neutral",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-ink/10 bg-ink p-5 text-white shadow-[0_6px_24px_rgba(24,34,45,0.12)]">
          <p className="text-xs font-medium text-white/70">Overall score</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
            {overall_score.toFixed(1)}
            <span className="ml-1 text-sm font-normal text-white/60">/ 100</span>
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-300"
              style={{ width: `${Math.min(100, Math.max(0, overall_score))}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-white/60">
            Weighted, transparent calculation from the four components below.
          </p>
        </div>
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <StatCard
              key={row.key}
              label={row.label}
              value={`${row.score.toFixed(1)}`}
              sub={`${Math.round(row.weight * 100)}% weight · ${row.value}`}
              icon={Icon}
              tone={row.tone}
            />
          );
        })}
      </div>

      <Card
        title="How this score is calculated"
        description={`Period ${metrics.period.from} → ${metrics.period.to} (Asia/Dhaka dates). Every order, follow-up and customer row is counted once — no double counting.`}
      >
        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-3 py-2.5">Component</th>
                <th className="px-3 py-2.5">Period figures</th>
                <th className="px-3 py-2.5">Component score</th>
                <th className="px-3 py-2.5">Weight</th>
                <th className="px-3 py-2.5">Weighted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.key} className="align-top">
                  <td className="px-3 py-3">
                    <p className="m-0 font-medium text-ink">{row.label}</p>
                    <p className="m-0 mt-1 text-[11px] leading-relaxed text-muted">{row.detail}</p>
                    {scoring.definitions?.[`${row.key}_score` as keyof typeof scoring.definitions] ? (
                      <p className="m-0 mt-1 text-[11px] leading-relaxed text-muted/80">
                        {scoring.definitions[`${row.key}_score` as keyof typeof scoring.definitions]}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 text-xs text-ink">{row.value}</td>
                  <td className="px-3 py-3">
                    <span className="font-medium text-ink tabular-nums">{row.score.toFixed(1)}</span>
                    <div className="mt-1.5 w-24">
                      <ProgressBar value={row.score} max={100} />
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-ink tabular-nums">
                    {Math.round(row.weight * 100)}%
                    <span className="block text-[10px] text-muted">
                      configured {Math.round((scoring.configured_weights[row.key as keyof typeof scoring.configured_weights] ?? 0) * 100)}%
                    </span>
                  </td>
                  <td className="px-3 py-3 text-xs font-medium text-ink tabular-nums">
                    {(row.score * row.weight).toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 rounded-lg bg-nav/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
          {scoring.formula}
        </p>
      </Card>
    </div>
  );
}

export function AttendanceBreakdown({
  attendance,
}: {
  attendance: SalesmanAttendanceMetrics;
}) {
  const items: Array<{ label: string; value: string; hint?: string }> = [
    { label: "Scheduled days", value: String(attendance.scheduled_days) },
    { label: "Present days", value: String(attendance.present_days) },
    { label: "Absent days", value: String(attendance.absent_days) },
    { label: "Approved leave", value: String(attendance.approved_leave_days) },
    { label: "Late arrivals", value: String(attendance.late_days), hint: `${attendance.total_late_minutes} min total` },
    { label: "Early departures", value: String(attendance.early_leave_days), hint: `${attendance.total_early_minutes} min total` },
    { label: "Half days", value: String(attendance.half_days) },
    { label: "Worked time", value: formatHours(attendance.worked_minutes), hint: `${attendance.worked_hours} h` },
    { label: "Overtime", value: formatHours(attendance.overtime_minutes) },
    { label: "Attendance rate", value: `${attendance.attendance_rate.toFixed(1)}%` },
    { label: "Punctuality rate", value: `${attendance.punctuality_rate.toFixed(1)}%` },
    { label: "Compliance rate", value: `${attendance.compliance_rate.toFixed(1)}%` },
  ];
  return (
    <Card
      title="Attendance & working time"
      description={`Pulled from the existing HRM system (${attendance.source}); scheduled vs actual hours, late arrivals, early departures, absence and compliance for the selected period.`}
      actions={
        <Badge tone="info">
          <Percent className="size-3" /> HRM score {attendance.score.toFixed(1)}
        </Badge>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="rounded-lg border border-ink/8 bg-nav/30 px-3.5 py-3">
            <p className="m-0 text-[11px] font-medium text-muted">{item.label}</p>
            <p className="m-0 mt-1 text-lg font-semibold text-ink tabular-nums">{item.value}</p>
            {item.hint ? <p className="m-0 mt-0.5 text-[11px] text-muted">{item.hint}</p> : null}
          </div>
        ))}
      </div>
    </Card>
  );
}

export function InlineNotice({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "warning" | "success";
}) {
  const tones = {
    neutral: "border-ink/10 bg-nav/50 text-muted",
    warning: "border-amber-600/20 bg-amber-50 text-amber-800",
    success: "border-emerald-600/20 bg-emerald-50 text-emerald-800",
  };
  return (
    <div className={cn("rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed", tones[tone])}>
      {children}
    </div>
  );
}
