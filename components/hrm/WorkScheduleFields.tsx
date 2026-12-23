"use client";

import type { HrmEmployeeDetail, HrmShift } from "@/lib/api/types";
import { formatTime, humanize } from "@/lib/hrm-format";
import { Field, inputClass, selectClass } from "@/components/hrm/ui";

export const WEEKDAY_OPTIONS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
] as const;

export interface WorkConfigFormValue {
  assigned_shift_id: string;
  working_days: number[];
  schedule_start_time: string;
  schedule_end_time: string;
  schedule_break_minutes: string;
  schedule_crosses_midnight: boolean;
}

export function emptyWorkConfigForm(assignedShiftId = ""): WorkConfigFormValue {
  return {
    assigned_shift_id: assignedShiftId,
    working_days: [1, 2, 3, 4, 5],
    schedule_start_time: "",
    schedule_end_time: "",
    schedule_break_minutes: "",
    schedule_crosses_midnight: false,
  };
}

export function workConfigFormFromEmployee(employee: HrmEmployeeDetail): WorkConfigFormValue {
  return {
    assigned_shift_id: employee.assigned_shift_id ?? "",
    working_days: [...(employee.working_days ?? [])],
    schedule_start_time: employee.schedule_start_time
      ? employee.schedule_start_time.slice(0, 5)
      : "",
    schedule_end_time: employee.schedule_end_time ? employee.schedule_end_time.slice(0, 5) : "",
    schedule_break_minutes:
      employee.schedule_break_minutes === null || employee.schedule_break_minutes === undefined
        ? ""
        : String(employee.schedule_break_minutes),
    schedule_crosses_midnight: Boolean(employee.schedule_crosses_midnight),
  };
}

export function workConfigPayload(value: WorkConfigFormValue) {
  const sortedDays = Array.from(new Set(value.working_days)).sort((a, b) => a - b);
  const hasCustomTimes = Boolean(value.schedule_start_time && value.schedule_end_time);
  const breakRaw = value.schedule_break_minutes.trim();
  const breakMinutes = breakRaw === "" ? null : Number(breakRaw);
  return {
    assigned_shift_id: value.assigned_shift_id || null,
    working_days: sortedDays.length > 0 ? sortedDays : null,
    schedule_start_time: hasCustomTimes ? value.schedule_start_time : null,
    schedule_end_time: hasCustomTimes ? value.schedule_end_time : null,
    schedule_break_minutes:
      breakMinutes !== null && Number.isFinite(breakMinutes) ? Math.max(0, Math.round(breakMinutes)) : null,
    schedule_crosses_midnight: hasCustomTimes ? value.schedule_crosses_midnight : null,
  };
}

function timeToMinutes(value: string): number {
  const [h, m] = value.split(":").map((p) => Number(p));
  return (h || 0) * 60 + (m || 0);
}

function spanMinutes(start: string, end: string, crossesMidnight: boolean): number {
  const startM = timeToMinutes(start);
  const endM = timeToMinutes(end);
  const crosses = crossesMidnight || endM <= startM;
  const span = crosses ? 1440 - startM + endM : endM - startM;
  return span > 0 ? span : 0;
}

export function validateWorkConfigForm(
  value: WorkConfigFormValue,
  shifts: HrmShift[],
): string | null {
  const hasStart = Boolean(value.schedule_start_time);
  const hasEnd = Boolean(value.schedule_end_time);
  if (hasStart !== hasEnd) {
    return "Provide both custom start and end times, or leave both blank to use the assigned shift.";
  }
  const hasCustomTimes = hasStart && hasEnd;
  const shift = shifts.find((s) => s.id === value.assigned_shift_id) ?? null;
  if (value.working_days.length > 0 && !shift && !hasCustomTimes) {
    return "Select a shift template or enter custom start and end times for the chosen working days.";
  }
  if (hasCustomTimes) {
    const start = value.schedule_start_time;
    const end = value.schedule_end_time;
    const crosses = value.schedule_crosses_midnight || end <= start;
    if (start === end) return "Shift start and end times cannot be identical.";
    if (end <= start && !value.schedule_crosses_midnight) {
      return "End time is before start time. Enable “Crosses midnight” for overnight shifts.";
    }
    if (value.schedule_crosses_midnight && end > start) {
      // Overnight toggle with end after start is allowed but unusual; still require positive span.
    }
    const span = spanMinutes(start, end, crosses);
    const breakRaw = value.schedule_break_minutes.trim();
    const breakMinutes = breakRaw === "" ? 0 : Number(breakRaw);
    if (Number.isNaN(breakMinutes) || breakMinutes < 0) {
      return "Break duration must be a non-negative number of minutes.";
    }
    if (span > 0 && breakMinutes >= span) {
      return "Break duration must be shorter than the scheduled shift duration.";
    }
  } else if (shift) {
    const breakRaw = value.schedule_break_minutes.trim();
    const breakMinutes = breakRaw === "" ? shift.break_minutes : Number(breakRaw);
    const span = spanMinutes(shift.start_time, shift.end_time, shift.crosses_midnight);
    if (Number.isNaN(breakMinutes) || breakMinutes < 0) {
      return "Break duration must be a non-negative number of minutes.";
    }
    if (breakMinutes >= span) {
      return "Break duration must be shorter than the scheduled shift duration.";
    }
  }
  return null;
}

export function WorkScheduleFields({
  value,
  onChange,
  shifts,
  disabled = false,
}: {
  value: WorkConfigFormValue;
  onChange: (next: WorkConfigFormValue) => void;
  shifts: HrmShift[];
  disabled?: boolean;
}) {
  const setField = <K extends keyof WorkConfigFormValue>(
    key: K,
    next: WorkConfigFormValue[K],
  ) => onChange({ ...value, [key]: next });

  const shift = shifts.find((s) => s.id === value.assigned_shift_id) ?? null;
  const hasCustomTimes = Boolean(value.schedule_start_time && value.schedule_end_time);
  const effectiveStart = hasCustomTimes
    ? value.schedule_start_time
    : shift?.start_time?.slice(0, 5) ?? null;
  const effectiveEnd = hasCustomTimes
    ? value.schedule_end_time
    : shift?.end_time?.slice(0, 5) ?? null;
  const effectiveCrosses = hasCustomTimes
    ? value.schedule_crosses_midnight || (Boolean(effectiveStart && effectiveEnd) && value.schedule_end_time <= value.schedule_start_time)
    : Boolean(shift?.crosses_midnight);
  const breakRaw = value.schedule_break_minutes.trim();
  const effectiveBreak = hasCustomTimes || breakRaw !== ""
    ? Number(breakRaw === "" ? 0 : breakRaw)
    : shift?.break_minutes ?? 0;
  const span =
    effectiveStart && effectiveEnd
      ? spanMinutes(effectiveStart, effectiveEnd, effectiveCrosses)
      : null;
  const netMinutes =
    span !== null && Number.isFinite(effectiveBreak) && effectiveBreak < span
      ? span - effectiveBreak
      : null;

  const toggleDay = (day: number) => {
    const next = value.working_days.includes(day)
      ? value.working_days.filter((d) => d !== day)
      : [...value.working_days, day].sort((a, b) => a - b);
    setField("working_days", next);
  };

  const activeShifts = shifts.filter(
    (s) => s.is_active || s.id === value.assigned_shift_id,
  );

  return (
    <div className="space-y-4 rounded-lg border border-ink/8 bg-nav/30 p-4">
      <div>
        <p className="text-sm font-medium text-ink">Work schedule</p>
        <p className="text-[11px] text-muted">
          Attendance, late calculations and payroll follow this schedule. Custom times and break
          override the selected shift template for this employee only.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Assigned shift" hint="Default shift templates are available in Shifts & Schedules.">
          <select
            value={value.assigned_shift_id}
            onChange={(e) => setField("assigned_shift_id", e.target.value)}
            className={selectClass}
            disabled={disabled}
          >
            <option value="">No shift template (custom times only)</option>
            {activeShifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatTime(s.start_time)}–{formatTime(s.end_time)}, break{" "}
                {s.break_minutes}m)
              </option>
            ))}
          </select>
        </Field>
        <Field
          label="Break override (minutes)"
          hint={
            shift && !hasCustomTimes
              ? `Leave blank to use the shift break (${shift.break_minutes} min).`
              : "Break is unpaid and excluded from working time."
          }
        >
          <input
            type="number"
            min="0"
            step="1"
            value={value.schedule_break_minutes}
            onChange={(e) => setField("schedule_break_minutes", e.target.value)}
            className={inputClass}
            placeholder={shift ? String(shift.break_minutes) : "0"}
            disabled={disabled}
          />
        </Field>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-ink">Working days</p>
        <div className="flex flex-wrap gap-2">
          {WEEKDAY_OPTIONS.map((d) => {
            const checked = value.working_days.includes(d.value);
            return (
              <label
                key={d.value}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  checked
                    ? "border-ink bg-ink text-white"
                    : "border-ink/15 bg-white text-muted hover:text-ink"
                } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleDay(d.value)}
                  className="sr-only"
                  disabled={disabled}
                />
                {d.label}
              </label>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setField("working_days", [1, 2, 3, 4, 5])}
            disabled={disabled}
            className="cursor-pointer rounded-md border border-ink/12 bg-white px-2 py-1 text-[11px] font-medium text-muted hover:text-ink disabled:opacity-50"
          >
            Mon–Fri
          </button>
          <button
            type="button"
            onClick={() => setField("working_days", [0, 1, 2, 3, 4, 5, 6])}
            disabled={disabled}
            className="cursor-pointer rounded-md border border-ink/12 bg-white px-2 py-1 text-[11px] font-medium text-muted hover:text-ink disabled:opacity-50"
          >
            All days
          </button>
          <button
            type="button"
            onClick={() => setField("working_days", [])}
            disabled={disabled}
            className="cursor-pointer rounded-md border border-ink/12 bg-white px-2 py-1 text-[11px] font-medium text-muted hover:text-ink disabled:opacity-50"
          >
            Clear
          </button>
          <span className="text-[11px] text-muted">
            {value.working_days.length > 0
              ? `${value.working_days.length} day${value.working_days.length === 1 ? "" : "s"} per week`
              : "No weekly pattern — falls back to payroll policy weekly offs."}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field
          label="Custom start time"
          hint="Leave blank to use the shift start."
        >
          <input
            type="time"
            value={value.schedule_start_time}
            onChange={(e) => setField("schedule_start_time", e.target.value)}
            className={inputClass}
            disabled={disabled}
          />
        </Field>
        <Field label="Custom end time" hint="Leave blank to use the shift end.">
          <input
            type="time"
            value={value.schedule_end_time}
            onChange={(e) => setField("schedule_end_time", e.target.value)}
            className={inputClass}
            disabled={disabled}
          />
        </Field>
        <div className="flex flex-col justify-end">
          <label
            className={`inline-flex items-center gap-2 rounded-lg border border-ink/10 bg-white px-3 py-2 text-xs font-medium text-ink ${
              hasCustomTimes ? "cursor-pointer" : "opacity-60"
            }`}
          >
            <input
              type="checkbox"
              checked={value.schedule_crosses_midnight}
              onChange={(e) => setField("schedule_crosses_midnight", e.target.checked)}
              disabled={disabled || !hasCustomTimes}
              className="size-3.5 accent-ink"
            />
            Crosses midnight
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border border-ink/8 bg-white px-3 py-2.5 text-xs">
        {effectiveStart && effectiveEnd ? (
          <>
            <span className="text-muted">
              Effective time:{" "}
              <strong className="font-medium text-ink">
                {effectiveStart}–{effectiveEnd}
                {effectiveCrosses ? " (+1 day)" : ""}
              </strong>
            </span>
            <span className="text-muted">
              Break: <strong className="font-medium text-ink">{Number.isFinite(effectiveBreak) ? effectiveBreak : 0} min</strong>
            </span>
            <span className="text-muted">
              Scheduled working time:{" "}
              <strong className="font-medium text-ink">
                {netMinutes !== null
                  ? `${Math.floor(netMinutes / 60)}h ${netMinutes % 60}m (${netMinutes} min/day)`
                  : "Invalid break — must be shorter than shift span"}
              </strong>
            </span>
            {hasCustomTimes ? (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                Custom time override
              </span>
            ) : shift ? (
              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-700">
                {humanize(shift.name)}
              </span>
            ) : null}
          </>
        ) : (
          <span className="text-muted">
            Assign a shift template or enter custom start and end times to activate the schedule.
          </span>
        )}
      </div>
    </div>
  );
}
