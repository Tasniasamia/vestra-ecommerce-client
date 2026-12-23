"use client";

import { Suspense, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  LogIn,
  LogOut,
  RefreshCw,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import {
  useClockIn,
  useClockOut,
  useEmployeeDashboard,
  useMyAttendance,
} from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatExactDuration,
  formatTime,
  formatWorkingDays,
  humanize,
  monthStart,
  shiftDate,
  todayDhakaDate,
} from "@/lib/hrm-format";
import { Pagination } from "@/components/common/Pagination";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  StatCard,
  inputClass,
  statusTone,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

function EmployeeAttendancePageContent() {
  const today = todayDhakaDate();
  const [from, setFrom] = useState(monthStart(today));
  const [to, setTo] = useState(today);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [note, setNote] = useState("");

  const filters = useMemo(
    () => ({
      page,
      limit,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    }),
    [page, limit, from, to],
  );

  const { data, isLoading, isError, error, refetch, isFetching } =
    useMyAttendance(filters);
  const { data: dashboard } = useEmployeeDashboard();
  const clockIn = useClockIn();
  const clockOut = useClockOut();

  const records = data?.records ?? [];
  const pagination = data?.pagination;
  const todayRecord = dashboard?.today_attendance ?? null;
  const clockedIn = Boolean(todayRecord && !todayRecord.clock_out_at);
  const monthly = dashboard?.monthly_attendance;
  const todaySchedule = dashboard?.today_schedule ?? null;
  const todayNote = dashboard?.today_note ?? null;
  const todayOff =
    dashboard?.today_is_working_day === false && !todaySchedule && !todayRecord;

  const handleClockIn = () => {
    clockIn.mutate(note.trim() || undefined, {
      onSuccess: () => {
        toast.success("Clocked in successfully.");
        setNote("");
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleClockOut = () => {
    clockOut.mutate(note.trim() || undefined, {
      onSuccess: () => {
        toast.success("Clocked out successfully.");
        setNote("");
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const resetRange = () => {
    const now = todayDhakaDate();
    setFrom(monthStart(now));
    setTo(now);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Attendance"
        description="Clock in and out, review your daily attendance records, late minutes and overtime."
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
          label="Today"
          value={clockedIn ? "Working" : todayRecord?.clock_out_at ? "Completed" : "Not started"}
          sub={
            todayRecord
              ? `${formatTime(todayRecord.clock_in_at)} → ${
                  todayRecord.clock_out_at ? formatTime(todayRecord.clock_out_at) : "now"
                }`
              : formatDate(today)
          }
          icon={Clock}
          tone={clockedIn ? "success" : todayRecord?.clock_out_at ? "info" : "warning"}
        />
        <StatCard
          label="Present this month"
          value={monthly ? monthly.present_days + monthly.late_days : 0}
          sub={monthly ? `${monthly.late_days} late · ${monthly.half_days} half day` : "—"}
          icon={CalendarDays}
          tone="info"
        />
        <StatCard
          label="Worked this month"
          value={
            monthly
              ? formatExactDuration(monthly.worked_seconds ?? monthly.worked_minutes * 60)
              : "—"
          }
          sub={
            monthly
              ? `Late ${formatExactDuration(
                  monthly.total_late_seconds ?? monthly.total_late_minutes * 60,
                )}`
              : "—"
          }
          icon={Timer}
          tone="success"
        />
        <StatCard
          label="Overtime this month"
          value={monthly ? formatDuration(monthly.overtime_minutes) : "—"}
          sub={monthly ? `${monthly.absent_days} absent days` : "—"}
          icon={Timer}
          tone="warning"
        />
      </div>

      <Card
        title="Time Clock"
        description={`Today is ${formatDate(today)}. Clock-in is compared to your exact scheduled start time (any delay is recorded in minutes and seconds).`}
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            <div className="rounded-xl border border-ink/8 bg-white p-3.5 text-xs">
              <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">
                Today&apos;s schedule
              </p>
              {todaySchedule ? (
                <div className="mt-1.5 space-y-1">
                  <p className="font-medium text-ink">
                    {todaySchedule.shiftName} · {formatTime(todaySchedule.scheduledStart)} –{" "}
                    {formatTime(todaySchedule.scheduledEnd)}
                    {todaySchedule.crossesMidnight ? " (+1 day)" : ""}
                  </p>
                  <p className="text-muted">
                    Break {todaySchedule.breakMinutes} min · Late is counted from{" "}
                    {formatTime(todaySchedule.scheduledStart)} with no grace at attendance time.
                  </p>
                </div>
              ) : todayOff ? (
                <p className="mt-1.5 text-muted">
                  Today is a non-working day
                  {dashboard?.work_config?.working_days
                    ? ` (your working days: ${formatWorkingDays(
                        dashboard.work_config.working_days,
                      )}).`
                    : "."}
                </p>
              ) : (
                <p className="mt-1.5 text-muted">
                  No personal shift is configured for today; standard company attendance rules
                  apply.
                </p>
              )}
              {todayNote ? (
                <p className="mt-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                  {todayNote}
                </p>
              ) : null}
            </div>
            <div className="rounded-xl border border-ink/8 bg-nav/40 p-4">
              {todayRecord ? (
                <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
                  <div>
                    <p className="text-muted">Clock in</p>
                    <p className="mt-1 text-base font-semibold text-ink">
                      {formatTime(todayRecord.clock_in_at)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">Clock out</p>
                    <p className="mt-1 text-base font-semibold text-ink">
                      {todayRecord.clock_out_at ? formatTime(todayRecord.clock_out_at) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">Worked</p>
                    <p className="mt-1 text-base font-semibold text-ink">
                      {formatExactDuration(
                        todayRecord.worked_seconds ?? todayRecord.worked_minutes * 60,
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">Status</p>
                    <div className="mt-1">
                      <Badge tone={statusTone(todayRecord.status)}>
                        {humanize(todayRecord.status)}
                      </Badge>
                    </div>
                  </div>
                  <div className="col-span-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted sm:col-span-4">
                    <span
                      className={
                        (todayRecord.late_seconds ?? todayRecord.late_minutes * 60) > 0
                          ? "font-medium text-amber-700"
                          : ""
                      }
                    >
                      Late:{" "}
                      {formatExactDuration(
                        todayRecord.late_seconds ?? todayRecord.late_minutes * 60,
                      )}
                    </span>
                    <span>
                      Early leave:{" "}
                      {formatExactDuration(
                        todayRecord.early_leave_seconds ?? todayRecord.early_leave_minutes * 60,
                      )}
                    </span>
                    <span>
                      Overtime:{" "}
                      {formatExactDuration(
                        todayRecord.overtime_seconds ?? todayRecord.overtime_minutes * 60,
                      )}
                    </span>
                    {todayRecord.note ? <span>Note: {todayRecord.note}</span> : null}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted">
                  You have not clocked in today. Use the button to start your attendance record.
                </p>
              )}
            </div>
          </div>
          <div className="space-y-3">
            <Field label="Optional note">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={inputClass}
                placeholder="e.g. Working from client office"
                maxLength={300}
              />
            </Field>
            {clockedIn ? (
              <button
                type="button"
                onClick={handleClockOut}
                disabled={clockOut.isPending}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
              >
                <LogOut className="size-4" />
                {clockOut.isPending ? "Clocking out..." : "Clock Out"}
              </button>
            ) : todayRecord?.clock_out_at ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
                Today&apos;s attendance is complete.
              </p>
            ) : todayOff ? (
              <p className="rounded-lg bg-nav px-3 py-2.5 text-xs text-muted">
                {todayNote ?? "Today is a weekly off / non-working day."}
              </p>
            ) : (
              <button
                type="button"
                onClick={handleClockIn}
                disabled={clockIn.isPending}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
              >
                <LogIn className="size-4" />
                {clockIn.isPending ? "Clocking in..." : "Clock In"}
              </button>
            )}
          </div>
        </div>
      </Card>

      <Card
        title="Attendance Records"
        actions={
          <button
            type="button"
            onClick={resetRange}
            className="cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-nav"
          >
            This Month
          </button>
        }
      >
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="From">
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
              className={inputClass}
            />
          </Field>
          <Field label="To">
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
              className={inputClass}
            />
          </Field>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                const now = todayDhakaDate();
                setFrom(shiftDate(now, -30));
                setTo(now);
                setPage(1);
              }}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Last 30 days
            </button>
          </div>
        </div>

        {isError ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <ErrorBanner
              message={getApiErrorMessage(error, "Unable to load attendance records.")}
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
          <p className="py-12 text-center text-xs text-muted">Loading attendance...</p>
        ) : records.length === 0 ? (
          <EmptyState
            title="No attendance records"
            description="No records exist in the selected date range."
            icon={CalendarDays}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className={tableHeadClass()}>
                <tr>
                  <th className={tableCellClass()}>Date</th>
                  <th className={tableCellClass()}>Clock in</th>
                  <th className={tableCellClass()}>Clock out</th>
                  <th className={tableCellClass()}>Worked</th>
                  <th className={tableCellClass()}>Late</th>
                  <th className={tableCellClass()}>Early leave</th>
                  <th className={tableCellClass()}>Overtime</th>
                  <th className={tableCellClass()}>Status</th>
                  <th className={tableCellClass()}>Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-nav/40">
                    <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                      {formatDate(r.work_date)}
                    </td>
                    <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                      {formatTime(r.clock_in_at)}
                    </td>
                    <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                      {r.clock_out_at ? formatTime(r.clock_out_at) : "—"}
                    </td>
                    <td className={`${tableCellClass()} text-xs text-ink whitespace-nowrap`}>
                      {formatExactDuration(r.worked_seconds ?? r.worked_minutes * 60)}
                    </td>
                    <td className={`${tableCellClass()} text-xs whitespace-nowrap ${(r.late_seconds ?? r.late_minutes * 60) > 0 ? "text-amber-700" : "text-muted"}`}>
                      {(r.late_seconds ?? 0) > 0 || r.late_minutes > 0
                        ? formatExactDuration(r.late_seconds ?? r.late_minutes * 60)
                        : "—"}
                    </td>
                    <td className={`${tableCellClass()} text-xs whitespace-nowrap ${(r.early_leave_seconds ?? r.early_leave_minutes * 60) > 0 ? "text-amber-700" : "text-muted"}`}>
                      {(r.early_leave_seconds ?? 0) > 0 || r.early_leave_minutes > 0
                        ? formatExactDuration(r.early_leave_seconds ?? r.early_leave_minutes * 60)
                        : "—"}
                    </td>
                    <td className={`${tableCellClass()} text-xs whitespace-nowrap ${(r.overtime_seconds ?? r.overtime_minutes * 60) > 0 ? "text-emerald-700" : "text-muted"}`}>
                      {(r.overtime_seconds ?? 0) > 0 || r.overtime_minutes > 0
                        ? formatExactDuration(r.overtime_seconds ?? r.overtime_minutes * 60)
                        : "—"}
                    </td>
                    <td className={tableCellClass()}>
                      <Badge tone={statusTone(r.status)}>{humanize(r.status)}</Badge>
                    </td>
                    <td
                      className={`${tableCellClass()} max-w-[220px] truncate text-xs text-muted`}
                      title={r.note ?? undefined}
                    >
                      {r.note || "—"}
                      <p className="text-[10px] text-muted/70">
                        {formatDateTime(r.updated_at)}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination ? (
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={(l) => {
              setLimit(l);
              setPage(1);
            }}
            limitOptions={[10, 15, 25, 50]}
            itemLabel="records"
          />
        ) : null}
      </Card>
    </div>
  );
}

export default function EmployeeAttendancePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeeAttendancePageContent />
    </Suspense>
  );
}
