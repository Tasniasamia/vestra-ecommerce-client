"use client";

import { useId } from "react";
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
  weekend_days: number[];
  schedule_custom_enabled: boolean;
  schedule_start_time: string;
  schedule_end_time: string;
  schedule_break_minutes: string;
  schedule_crosses_midnight: boolean;
}

export function emptyWorkConfigForm(assignedShiftId = ""): WorkConfigFormValue {
  return {
    assigned_shift_id: assignedShiftId,
    working_days: [1, 2, 3, 4, 5],
    weekend_days: [],
    schedule_custom_enabled: false,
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
    weekend_days: [...(employee.weekend_days ?? [])],
    schedule_custom_enabled: Boolean(employee.schedule_custom_enabled),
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
  const sortedWeekend = Array.from(new Set(value.weekend_days))
    .filter((d) => d >= 0 && d <= 6)
    .sort((a, b) => a - b)
    .slice(0, 2);
  // Weekend days never stay in standard working days.
  const sortedDays = Array.from(new Set(value.working_days))
    .filter((d) => !sortedWeekend.includes(d))
    .sort((a, b) => a - b);
  const base = {
    assigned_shift_id: value.assigned_shift_id || null,
    working_days: sortedDays.length > 0 ? sortedDays : null,
    weekend_days: sortedWeekend.length > 0 ? sortedWeekend : null,
  };

  if (!value.schedule_custom_enabled) {
    // Unchecked: use the selected shift template defaults and store no custom timings.
    return {
      ...base,
      schedule_custom_enabled: false,
      schedule_start_time: null,
      schedule_end_time: null,
      schedule_break_minutes: null,
      schedule_crosses_midnight: null,
    };
  }

  const start = value.schedule_start_time.trim();
  const end = value.schedule_end_time.trim();
  const breakRaw = value.schedule_break_minutes.trim();
  const breakNumber = breakRaw === "" ? 0 : Number(breakRaw);
  return {
    ...base,
    schedule_custom_enabled: true,
    schedule_start_time: start || null,
    schedule_end_time: end || null,
    schedule_break_minutes: Number.isFinite(breakNumber)
      ? Math.max(0, Math.round(breakNumber))
      : null,
    schedule_crosses_midnight: value.schedule_crosses_midnight,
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
  if (value.weekend_days.length > 2) {
    return "Select at most 2 weekend days.";
  }
  if (value.weekend_days.some((day) => value.working_days.includes(day))) {
    return "Weekend days cannot overlap with standard working days.";
  }
  if (value.schedule_custom_enabled) {
    const start = value.schedule_start_time.trim();
    const end = value.schedule_end_time.trim();
    if (!start || !end) {
      return "Enter both Custom Start Time and Custom End Time.";
    }
    if (start === end) {
      return "Shift start and end times cannot be identical.";
    }
    if (end <= start && !value.schedule_crosses_midnight) {
      return "End time is before start time. Enable “Crosses midnight” for overnight shifts.";
    }
    const crosses = value.schedule_crosses_midnight || end <= start;
    const span = spanMinutes(start, end, crosses);
    const breakRaw = value.schedule_break_minutes.trim();
    const breakMinutes = breakRaw === "" ? 0 : Number(breakRaw);
    if (!Number.isFinite(breakMinutes) || breakMinutes < 0) {
      return "Custom Break Duration must be a non-negative number of minutes.";
    }
    if (breakMinutes >= span) {
      return "Custom Break Duration must be shorter than the custom shift duration.";
    }
    return null;
  }

  const shift = shifts.find((s) => s.id === value.assigned_shift_id) ?? null;
  if (value.working_days.length > 0 && !shift) {
    return "Select a shift template or enable custom schedule time for the chosen working days.";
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
  const customToggleId = useId();
  const setField = <K extends keyof WorkConfigFormValue>(
    key: K,
    next: WorkConfigFormValue[K],
  ) => onChange({ ...value, [key]: next });

  const shift = shifts.find((s) => s.id === value.assigned_shift_id) ?? null;
  const customEnabled = value.schedule_custom_enabled;
  const customStart = value.schedule_start_time;
  const customEnd = value.schedule_end_time;
  const effectiveStart = customEnabled
    ? customStart
    : shift?.start_time?.slice(0, 5) ?? null;
  const effectiveEnd = customEnabled ? customEnd : shift?.end_time?.slice(0, 5) ?? null;
  const effectiveCrosses = customEnabled
    ? value.schedule_crosses_midnight ||
      (Boolean(customStart && customEnd) && customEnd <= customStart)
    : Boolean(shift?.crosses_midnight);
  const breakRaw = value.schedule_break_minutes.trim();
  const effectiveBreak = customEnabled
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
    if (value.weekend_days.includes(day)) return;
    const next = value.working_days.includes(day)
      ? value.working_days.filter((d) => d !== day)
      : [...value.working_days, day].sort((a, b) => a - b);
    setField("working_days", next);
  };

  const toggleWeekend = (day: number) => {
    if (value.weekend_days.includes(day)) {
      setField(
        "weekend_days",
        value.weekend_days.filter((d) => d !== day),
      );
      return;
    }
    if (value.weekend_days.length >= 2) return;
    // Selecting a weekend day removes it from working days to prevent overlaps.
    onChange({
      ...value,
      weekend_days: [...value.weekend_days, day].sort((a, b) => a - b),
      working_days: value.working_days.filter((d) => d !== day),
    });
  };

  const toggleCustomSchedule = (enabled: boolean) => {
    if (enabled) {
      onChange({ ...value, schedule_custom_enabled: true });
      return;
    }
    // Unchecking restores the shift template defaults and clears stored overrides.
    onChange({
      ...value,
      schedule_custom_enabled: false,
      schedule_start_time: "",
      schedule_end_time: "",
      schedule_break_minutes: "",
      schedule_crosses_midnight: false,
    });
  };

  const activeShifts = shifts.filter(
    (s) => s.is_active || s.id === value.assigned_shift_id,
  );

  return (
    <div className="space-y-4 rounded-lg border border-ink/8 bg-nav/30 p-4">
      <div>
        <p className="text-sm font-medium text-ink">Work schedule</p>
        <p className="text-[11px] text-muted">
          Attendance, late calculations, automatic clock-out and payroll follow this schedule.
          Custom times override the selected shift template for this employee only and never
          change the shift template itself.
        </p>
      </div>

      <Field
        label="Assigned shift"
        hint="Default shift templates are available in Shifts & Schedules."
      >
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

      <div>
        <p className="mb-2 text-xs font-medium text-ink">Working days</p>
        <div className="flex flex-wrap gap-2">
          {WEEKDAY_OPTIONS.map((d) => {
            const isWeekend = value.weekend_days.includes(d.value);
            const checked = value.working_days.includes(d.value) && !isWeekend;
            return (
              <label
                key={d.value}
                title={isWeekend ? "Configured as weekend" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isWeekend
                    ? "cursor-not-allowed border-amber-200 bg-amber-50 text-amber-700 opacity-70"
                    : checked
                      ? "cursor-pointer border-ink bg-ink text-white"
                      : "cursor-pointer border-ink/15 bg-white text-muted hover:text-ink"
                } ${disabled || isWeekend ? "cursor-not-allowed opacity-60" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleDay(d.value)}
                  className="sr-only"
                  disabled={disabled || isWeekend}
                />
                {d.label}
              </label>
            );
          })}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setField(
                "working_days",
                [1, 2, 3, 4, 5].filter((d) => !value.weekend_days.includes(d)),
              )
            }
            disabled={disabled}
            className="cursor-pointer rounded-md border border-ink/12 bg-white px-2 py-1 text-[11px] font-medium text-muted hover:text-ink disabled:opacity-50"
          >
            Mon–Fri
          </button>
          <button
            type="button"
            onClick={() =>
              setField(
                "working_days",
                [0, 1, 2, 3, 4, 5, 6].filter((d) => !value.weekend_days.includes(d)),
              )
            }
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

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-ink">Weekend</p>
          <span className="text-[11px] text-muted">
            {value.weekend_days.length}/2 selected · weekend days are never working days
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {[6, 5, 4, 3, 2, 1, 0].map((day) => {
            const option = WEEKDAY_OPTIONS.find((d) => d.value === day);
            if (!option) return null;
            const checked = value.weekend_days.includes(day);
            const atMax = !checked && value.weekend_days.length >= 2;
            return (
              <label
                key={day}
                title={atMax ? "Maximum 2 weekend days" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  checked
                    ? "cursor-pointer border-ink bg-ink text-white"
                    : atMax
                      ? "cursor-not-allowed border-ink/10 bg-nav text-muted opacity-60"
                      : "cursor-pointer border-ink/15 bg-white text-muted hover:text-ink"
                } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleWeekend(day)}
                  className="sr-only"
                  disabled={disabled || atMax}
                />
                {option.label}
              </label>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-muted">
          Select 1 or 2 weekend days (Saturday–Friday). Choosing a weekend day removes it from
          standard working days so both never overlap.
        </p>
        {value.working_days.some((day) => value.weekend_days.includes(day)) ? (
          <p className="mt-1 text-[11px] font-medium text-red-600">
            Weekend days cannot overlap with standard working days.
          </p>
        ) : null}
      </div>

      <div className="rounded-lg border border-ink/8 bg-white px-3.5 py-3">
        <div className="flex items-start gap-2">
          <input
            id={customToggleId}
            type="checkbox"
            checked={customEnabled}
            onChange={(e) => toggleCustomSchedule(e.target.checked)}
            disabled={disabled}
            className="mt-0.5 size-4 cursor-pointer accent-ink disabled:cursor-not-allowed"
          />
          <label
            htmlFor={customToggleId}
            className={`text-xs font-medium text-ink ${
              disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
            }`}
          >
            Do you want to setup custom schedule time?
          </label>
        </div>
        <p className="mt-1 pl-6 text-[11px] text-muted">
          {customEnabled
            ? "Custom times apply to this employee only; the assigned shift template stays unchanged."
            : "Leave unchecked to use the selected shift's default start, end and break. Custom timings are not stored."}
        </p>
      </div>

      {customEnabled ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Custom Start Time" required>
            <input
              type="time"
              value={value.schedule_start_time}
              onChange={(e) => setField("schedule_start_time", e.target.value)}
              className={inputClass}
              disabled={disabled}
            />
          </Field>
          <Field label="Custom End Time" required>
            <input
              type="time"
              value={value.schedule_end_time}
              onChange={(e) => setField("schedule_end_time", e.target.value)}
              className={inputClass}
              disabled={disabled}
            />
          </Field>
          <Field
            label="Custom Break Duration"
            hint="Unpaid break in minutes. Leave blank for 0."
          >
            <input
              type="number"
              min="0"
              step="1"
              value={value.schedule_break_minutes}
              onChange={(e) => setField("schedule_break_minutes", e.target.value)}
              className={inputClass}
              placeholder="0"
              disabled={disabled}
            />
          </Field>
          <div className="sm:col-span-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ink/10 bg-white px-3 py-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={value.schedule_crosses_midnight}
                onChange={(e) =>
                  setField("schedule_crosses_midnight", e.target.checked)
                }
                disabled={disabled}
                className="size-3.5 accent-ink"
              />
              Crosses midnight
            </label>
          </div>
        </div>
      ) : null}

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
              Break:{" "}
              <strong className="font-medium text-ink">
                {Number.isFinite(effectiveBreak) ? effectiveBreak : 0} min
              </strong>
            </span>
            <span className="text-muted">
              Scheduled working time:{" "}
              <strong className="font-medium text-ink">
                {netMinutes !== null
                  ? `${Math.floor(netMinutes / 60)}h ${netMinutes % 60}m (${netMinutes} min/day)`
                  : "Invalid break — must be shorter than shift span"}
              </strong>
            </span>
            {customEnabled ? (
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
            Select a shift template or enable custom schedule time with start and end times to
            activate the schedule.
          </span>
        )}
      </div>
    </div>
  );
}
