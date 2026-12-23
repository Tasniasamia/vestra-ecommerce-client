"use client";

import type {
  EmployeePayslip,
  PayrollCalculationBreakdown,
  PayrollItem,
} from "@/lib/api/types";
import {
  formatDays,
  formatExactDuration,
  formatMoney,
  formatTime,
  formatWorkingDays,
  humanize,
} from "@/lib/hrm-format";

type BreakdownItem = Pick<
  PayrollItem | EmployeePayslip,
  | "gross_salary"
  | "currency"
  | "standard_workdays"
  | "present_days"
  | "unpaid_leave_days"
  | "absent_days"
  | "half_days"
  | "total_late_minutes"
  | "total_early_minutes"
  | "late_count"
  | "late_deduction"
  | "early_leave_deduction"
  | "absence_deduction"
  | "unpaid_leave_deduction"
  | "unpaid_holiday_deduction"
  | "half_day_deduction"
  | "overtime_minutes"
  | "overtime_pay"
  | "adjustments_addition"
  | "adjustments_deduction"
  | "total_deductions"
  | "net_pay"
> & {
  calculation_breakdown?: PayrollCalculationBreakdown | null;
};

/**
 * Transparent salary deduction breakdown shared by employee dashboard,
 * employee payslips and admin payroll run items.
 */
export function PayrollBreakdown({
  item,
  breakdown,
  showPaySummary = false,
}: {
  item: BreakdownItem;
  breakdown?: PayrollCalculationBreakdown | null;
  showPaySummary?: boolean;
}) {
  const data = breakdown ?? item.calculation_breakdown ?? null;
  const late = data?.lateDeduction;
  const schedule = data?.workSchedule;
  const rates = data?.rates;
  const policy = data?.policy as Record<string, unknown> | undefined;
  const currency = item.currency || "BDT";

  const dailyRate =
    Number(rates?.dailyRate ?? 0) ||
    (item.standard_workdays > 0 ? Number(item.gross_salary) / item.standard_workdays : 0);
  const absenceMultiplier = Number(policy?.absencePenaltyMultiplier ?? 1) || 1;
  const unpaidLeaveMultiplier = Number(policy?.unpaidLeavePenaltyMultiplier ?? 1) || 1;

  const totalLateSeconds =
    Number(late?.totalLateSeconds ?? 0) || Number(item.total_late_minutes) * 60;
  const chargeableLateSeconds = Number(late?.chargeableLateSeconds ?? 0);
  const totalScheduledWorkingMinutes = Number(late?.totalScheduledWorkingMinutes ?? 0);
  const method = String(late?.method ?? policy?.lateDeductionMethod ?? "per_minute");
  const formula =
    late?.formula ??
    (method === "flat_per_occurrence"
      ? "Chargeable late occurrences × late penalty amount"
      : "Monthly gross ÷ total scheduled working minutes in month × chargeable late minutes");

  const workScheduleRow = schedule ? (
    <div className="rounded-lg border border-ink/8 bg-white px-3.5 py-3">
      <p className="mb-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
        Salary calculation schedule
      </p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] sm:grid-cols-4">
        <div>
          <dt className="text-muted">Employment type</dt>
          <dd className="mt-0.5 font-medium text-ink">
            {schedule.employmentType ? humanize(schedule.employmentType) : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Shift</dt>
          <dd className="mt-0.5 font-medium text-ink">
            {schedule.shiftName ?? (schedule.source === "custom" ? "Custom schedule" : "—")}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Working days</dt>
          <dd className="mt-0.5 font-medium text-ink">
            {formatWorkingDays(schedule.workingDays, "Policy weekly offs")}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Effective time</dt>
          <dd className="mt-0.5 font-medium text-ink">
            {schedule.startTime && schedule.endTime
              ? `${formatTime(schedule.startTime)}–${formatTime(schedule.endTime)}`
              : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Break</dt>
          <dd className="mt-0.5 font-medium text-ink">
            {schedule.breakMinutes !== null && schedule.breakMinutes !== undefined
              ? `${schedule.breakMinutes} min`
              : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Scheduled / day</dt>
          <dd className="mt-0.5 font-medium text-ink">
            {schedule.dailyWorkingMinutes
              ? `${schedule.dailyWorkingMinutes} min`
              : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Daily minutes source</dt>
          <dd className="mt-0.5 font-medium text-ink">
            {schedule.dailyWorkingMinutesSource === "employee_shift"
              ? "Employee shift"
              : "Policy default"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Standard workdays</dt>
          <dd className="mt-0.5 font-medium text-ink">{item.standard_workdays}</dd>
        </div>
      </dl>
    </div>
  ) : null;

  return (
    <div className="space-y-3 text-xs">
      {workScheduleRow}

      <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 px-3.5 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-amber-900 uppercase">
              Late arrival deduction
            </p>
            <p className="mt-1 max-w-xl text-[11px] leading-relaxed text-amber-900/80">
              {formula}
            </p>
          </div>
          <p className="text-sm font-semibold text-amber-900 tabular-nums">
            {formatMoney(item.late_deduction, currency)}
          </p>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] sm:grid-cols-4">
          <div>
            <dt className="text-amber-900/70">
              {method === "flat_per_occurrence" ? "Chargeable occurrences" : "Monthly gross"}
            </dt>
            <dd className="mt-0.5 font-medium text-ink">
              {method === "flat_per_occurrence"
                ? late?.chargeableLateOccurrences ?? item.late_count
                : formatMoney(late?.monthlyGross ?? item.gross_salary, currency)}
            </dd>
          </div>
          <div>
            <dt className="text-amber-900/70">Scheduled minutes in month</dt>
            <dd className="mt-0.5 font-medium text-ink tabular-nums">
              {totalScheduledWorkingMinutes > 0 ? totalScheduledWorkingMinutes : "—"}
              {totalScheduledWorkingMinutes > 0 ? " min" : ""}
            </dd>
          </div>
          <div>
            <dt className="text-amber-900/70">Total late ({item.late_count} late day{item.late_count === 1 ? "" : "s"})</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {item.total_late_minutes} min
              <span className="ml-1 text-muted">
                ({formatExactDuration(totalLateSeconds)})
              </span>
            </dd>
          </div>
          <div>
            <dt className="text-amber-900/70">
              Chargeable late after grace
              {Number(late?.graceLateMinutes ?? policy?.lateGraceMinutes ?? 0) > 0
                ? ` (±${String(late?.graceLateMinutes ?? policy?.lateGraceMinutes)}m grace)`
                : ""}
            </dt>
            <dd className="mt-0.5 font-medium text-ink">
              {late?.chargeableLateMinutes ?? item.total_late_minutes} min
              {late?.chargeableLateSeconds !== undefined ? (
                <span className="ml-1 text-muted">
                  ({formatExactDuration(chargeableLateSeconds)})
                </span>
              ) : null}
            </dd>
          </div>
        </dl>
        {Number(late?.lateFreeOccurrences ?? policy?.lateFreeOccurrences ?? 0) > 0 ? (
          <p className="mt-2 text-[10px] text-amber-900/70">
            First {String(late?.lateFreeOccurrences ?? policy?.lateFreeOccurrences)} late
            occurrence(s) are free each month.
          </p>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-lg border border-ink/8">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-nav/70 text-[10px] font-medium tracking-wide text-muted uppercase">
            <tr>
              <th className="px-3 py-2">Other deduction</th>
              <th className="px-3 py-2">Basis</th>
              <th className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-white">
            <tr>
              <td className="px-3 py-2 font-medium text-ink">Unpaid leave</td>
              <td className="px-3 py-2 text-muted">
                {formatDays(item.unpaid_leave_days)} day(s) ×{" "}
                {formatMoney(dailyRate, currency)}
                {unpaidLeaveMultiplier !== 1 ? ` × ${unpaidLeaveMultiplier}` : ""}
              </td>
              <td className="px-3 py-2 text-right font-medium text-ink tabular-nums">
                {formatMoney(item.unpaid_leave_deduction, currency)}
              </td>
            </tr>
            <tr>
              <td className="px-3 py-2 font-medium text-ink">Absence</td>
              <td className="px-3 py-2 text-muted">
                {formatDays(item.absent_days)} day(s) × {formatMoney(dailyRate, currency)}
                {absenceMultiplier !== 1 ? ` × ${absenceMultiplier}` : ""}
              </td>
              <td className="px-3 py-2 text-right font-medium text-ink tabular-nums">
                {formatMoney(item.absence_deduction, currency)}
              </td>
            </tr>
            <tr>
              <td className="px-3 py-2 font-medium text-ink">Half days</td>
              <td className="px-3 py-2 text-muted">
                {formatDays(item.half_days)} half day(s)
              </td>
              <td className="px-3 py-2 text-right font-medium text-ink tabular-nums">
                {formatMoney(item.half_day_deduction, currency)}
              </td>
            </tr>
            <tr>
              <td className="px-3 py-2 font-medium text-ink">Early leave</td>
              <td className="px-3 py-2 text-muted">
                Total {item.total_early_minutes} min early departure
              </td>
              <td className="px-3 py-2 text-right font-medium text-ink tabular-nums">
                {formatMoney(item.early_leave_deduction, currency)}
              </td>
            </tr>
            {Number(item.unpaid_holiday_deduction) > 0 ? (
              <tr>
                <td className="px-3 py-2 font-medium text-ink">Unpaid holidays</td>
                <td className="px-3 py-2 text-muted">
                  {formatMoney(dailyRate, currency)} per unpaid holiday
                </td>
                <td className="px-3 py-2 text-right font-medium text-ink tabular-nums">
                  {formatMoney(item.unpaid_holiday_deduction, currency)}
                </td>
              </tr>
            ) : null}
            <tr className="bg-nav/40">
              <td className="px-3 py-2 font-semibold text-ink" colSpan={2}>
                Total deductions
              </td>
              <td className="px-3 py-2 text-right font-semibold text-ink tabular-nums">
                {formatMoney(item.total_deductions, currency)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {showPaySummary ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-lg bg-nav/50 px-3 py-2">
            <p className="text-[10px] tracking-wide text-muted uppercase">Gross</p>
            <p className="mt-0.5 font-medium text-ink tabular-nums">
              {formatMoney(item.gross_salary, currency)}
            </p>
          </div>
          <div className="rounded-lg bg-nav/50 px-3 py-2">
            <p className="text-[10px] tracking-wide text-muted uppercase">Overtime</p>
            <p className="mt-0.5 font-medium text-ink tabular-nums">
              {formatMoney(item.overtime_pay, currency)}
              <span className="ml-1 text-[10px] text-muted">({item.overtime_minutes}m)</span>
            </p>
          </div>
          <div className="rounded-lg bg-nav/50 px-3 py-2">
            <p className="text-[10px] tracking-wide text-muted uppercase">Adjustments</p>
            <p className="mt-0.5 font-medium text-ink tabular-nums">
              +{formatMoney(item.adjustments_addition, currency)} / −
              {formatMoney(item.adjustments_deduction, currency)}
            </p>
          </div>
          <div className="rounded-lg bg-emerald-50 px-3 py-2">
            <p className="text-[10px] tracking-wide text-emerald-700 uppercase">Net pay</p>
            <p className="mt-0.5 font-semibold text-emerald-800 tabular-nums">
              {formatMoney(item.net_pay, currency)}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
