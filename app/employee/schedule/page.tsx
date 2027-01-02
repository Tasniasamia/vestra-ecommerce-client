"use client";

import { Suspense, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCancelMyShiftExchange,
  useMySchedules,
  useMyShiftExchanges,
  useRequestShiftExchange,
  useShiftExchangeCalendar,
  useShiftExchangeColleagueDetail,
  useShiftExchangeColleagues,
} from "@/hooks/api/use-hrm";
import { useMe } from "@/hooks/api/use-auth";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatTime,
  formatWorkingDays,
  humanize,
  shiftDate,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type { HrmShiftExchange, ShiftExchangeScheduleView } from "@/lib/api/types";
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
  scheduleStatusLabel,
  selectClass,
  statusTone,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

const STATUS_LABELS: Record<string, string> = {
  pending_target: "Awaiting colleague",
  pending_approval: "Awaiting approver",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
  expired: "Expired",
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const REASON_LABELS: Record<string, string> = {
  past: "Past",
  today: "Today",
  weekly_off: "Off",
  holiday: "Holiday",
  leave: "Leave",
  existing_exchange: "Exchange",
  no_schedule: "Unavailable",
};

function shiftMonth(month: string, delta: number): string {
  const [year, mon] = month.split("-").map(Number);
  const d = new Date(Date.UTC(year, mon - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthTitle(month: string): string {
  const [year, mon] = month.split("-").map(Number);
  return new Date(Date.UTC(year, mon - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function ShiftDetails({ schedule }: { schedule: ShiftExchangeScheduleView }) {
  return (
    <div className="rounded-xl border border-ink/8 bg-nav/40 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-ink">{schedule.shift_name}</p>
        <Badge tone="info">{schedule.employment_type_label}</Badge>
      </div>
      <p className="mt-1.5 text-muted">
        {formatTime(schedule.scheduled_start)} – {formatTime(schedule.scheduled_end)}
        {schedule.crosses_midnight ? " (+1 day)" : ""} · Break {schedule.break_minutes} min
      </p>
      {schedule.source === "exchange" ? (
        <p className="mt-1 text-[10px] font-medium text-emerald-700">Confirmed exchange shift</p>
      ) : null}
    </div>
  );
}

function EmployeeSchedulePageContent() {
  const today = todayDhakaDate();
  const [from, setFrom] = useState(() => shiftDate(today, -31));
  const [to, setTo] = useState(() => shiftDate(today, 31));
  const [schedulePage, setSchedulePage] = useState(1);
  const scheduleLimit = 20;

  const { data: meData } = useMe();
  const myEmployeeId = meData?.employee?.id;

  const scheduleFilters = useMemo(
    () => ({ from, to, page: schedulePage, limit: scheduleLimit }),
    [from, to, schedulePage],
  );
  const {
    data: scheduleData,
    isLoading: schedulesLoading,
    isError: schedulesError,
    error: schedulesErrorObj,
    refetch: refetchSchedules,
    isFetching,
  } = useMySchedules(scheduleFilters);

  // Recorded schedule records only: completed past days and confirmed exchanges.
  const pagedSchedules = scheduleData?.schedules ?? [];
  const schedulePagination = scheduleData?.pagination;
  const workConfig = scheduleData?.work_config;

  /* --------------------------- Shift exchange form ----------------------- */
  const [calendarMonth, setCalendarMonth] = useState(() => today.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedColleagueId, setSelectedColleagueId] = useState("");
  const [requesterNote, setRequesterNote] = useState("");

  const {
    data: calendarData,
    isLoading: calendarLoading,
    isError: calendarError,
    error: calendarErrorObj,
  } = useShiftExchangeCalendar(calendarMonth);

  const calendarDays = useMemo(() => calendarData?.days ?? [], [calendarData]);
  const firstWeekday = useMemo(() => {
    const [year, mon] = calendarMonth.split("-").map(Number);
    return new Date(Date.UTC(year, mon - 1, 1)).getUTCDay();
  }, [calendarMonth]);
  const selectedDay = useMemo(
    () => calendarDays.find((day) => day.date === selectedDate) ?? null,
    [calendarDays, selectedDate],
  );

  const {
    data: colleaguesData,
    isLoading: colleaguesLoading,
    isError: colleaguesError,
    error: colleaguesErrorObj,
  } = useShiftExchangeColleagues(selectedDate || undefined);

  const {
    data: colleagueDetailData,
    isLoading: colleagueDetailLoading,
    isError: colleagueDetailError,
    error: colleagueDetailErrorObj,
  } = useShiftExchangeColleagueDetail(
    selectedDate || undefined,
    selectedColleagueId || undefined,
  );

  const availableColleagues = colleaguesData?.colleagues ?? [];
  const requesterSchedule = colleaguesData?.requester_schedule ?? selectedDay?.schedule ?? null;
  const selectedColleague =
    availableColleagues.find((item) => item.employee_id === selectedColleagueId) ?? null;
  const targetSchedule =
    colleagueDetailData?.schedule ?? selectedColleague?.schedule ?? null;

  const requestExchange = useRequestShiftExchange();
  const cancelExchange = useCancelMyShiftExchange();

  const handleMonthChange = (delta: number) => {
    setCalendarMonth((prev) => shiftMonth(prev, delta));
    setSelectedDate("");
    setSelectedColleagueId("");
  };

  const selectDay = (date: string) => {
    setSelectedDate(date);
    setSelectedColleagueId("");
  };

  const submitExchange = () => {
    if (!selectedDate || !selectedColleagueId) {
      toast.error("Select a working date and an available colleague to exchange with.");
      return;
    }
    requestExchange.mutate(
      {
        work_date: selectedDate,
        target_employee_id: selectedColleagueId,
        ...(requesterNote.trim() ? { requester_note: requesterNote.trim() } : {}),
      },
      {
        onSuccess: () => {
          toast.success(
            "Shift exchange request sent. Your colleague has been emailed a secure response link.",
          );
          setSelectedDate("");
          setSelectedColleagueId("");
          setRequesterNote("");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  /* ---------------------------- My exchanges ----------------------------- */
  const [exPage, setExPage] = useState(1);
  const exLimit = 10;
  const exFilters = useMemo(() => ({ page: exPage, limit: exLimit }), [exPage]);
  const { data: exData, isLoading: exLoading } = useMyShiftExchanges(exFilters);
  const exchanges = exData?.requests ?? [];
  const exPagination = exData?.pagination;

  const handleCancel = (req: HrmShiftExchange) => {
    const reason = window.prompt("Cancel this shift exchange request? Optional reason:", "");
    if (reason === null) return;
    cancelExchange.mutate(
      { id: req.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => toast.success("Shift exchange request cancelled."),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const pendingCount = exchanges.filter(
    (r) => r.status === "pending_target" || r.status === "pending_approval",
  ).length;
  const approvedCount = exchanges.filter((r) => r.status === "approved").length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Schedule & Shift Exchange"
        description="Review recorded schedules from completed days and confirmed exchanges. Request a same-date shift exchange with a colleague whose shift overlaps yours; it becomes active only after colleague acceptance and approver approval."
        actions={
          <button
            type="button"
            onClick={() => refetchSchedules()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Recorded schedules"
          value={schedulePagination?.total ?? pagedSchedules.length}
          sub="Completed days + confirmed exchanges"
          icon={CalendarDays}
        />
        <StatCard
          label="Exchange requests"
          value={exPagination?.total ?? exchanges.length}
          sub="All requests involving you"
          icon={ArrowLeftRight}
          tone="info"
        />
        <StatCard
          label="Pending responses"
          value={pendingCount}
          sub="On this page"
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Approved swaps"
          value={approvedCount}
          sub="On this page"
          icon={Check}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card
          title="Request a Shift Exchange"
          description="Pick a future working date, then choose an available colleague whose shift overlaps yours on that same date. They receive a secure email link to accept or reject."
          className="lg:col-span-2"
        >
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-ink">
                  Exchange date <span className="text-red-500">*</span>
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMonthChange(-1)}
                    disabled={calendarMonth <= today.slice(0, 7)}
                    aria-label="Previous month"
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/12 text-ink hover:bg-nav disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <span className="min-w-[110px] text-center text-xs font-medium text-ink">
                    {monthTitle(calendarMonth)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleMonthChange(1)}
                    disabled={calendarMonth >= shiftMonth(today.slice(0, 7), 12)}
                    aria-label="Next month"
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/12 text-ink hover:bg-nav disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>

              {calendarError ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                  {getApiErrorMessage(calendarErrorObj, "Unable to load exchange calendar.")}
                </p>
              ) : (
                <div className="rounded-xl border border-ink/8 p-2">
                  <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-muted">
                    {WEEKDAY_LABELS.map((label) => (
                      <div key={label} className="py-1">
                        {label}
                      </div>
                    ))}
                  </div>
                  {calendarLoading ? (
                    <p className="py-10 text-center text-xs text-muted">Loading calendar...</p>
                  ) : (
                    <div className="grid grid-cols-7 gap-1">
                      {Array.from({ length: firstWeekday }).map((_, index) => (
                        <div key={`blank-${index}`} />
                      ))}
                      {calendarDays.map((day) => {
                        const isSelected = selectedDate === day.date;
                        const reasonLabel = day.reason ? REASON_LABELS[day.reason] ?? day.reason : "";
                        const label = day.selectable
                          ? `${formatDate(day.date)}${
                              day.schedule
                                ? ` · ${day.schedule.shift_name} (${formatTime(
                                    day.schedule.scheduled_start,
                                  )}–${formatTime(day.schedule.scheduled_end)})`
                                : ""
                            }`
                          : `${formatDate(day.date)} · ${reasonLabel}`;
                        return (
                          <button
                            key={day.date}
                            type="button"
                            disabled={!day.selectable}
                            onClick={() => selectDay(day.date)}
                            title={label}
                            aria-label={label}
                            aria-pressed={isSelected}
                            className={`flex min-h-[46px] flex-col items-center justify-center rounded-lg border px-1 py-1 text-[11px] transition-colors ${
                              isSelected
                                ? "border-ink bg-ink font-semibold text-white"
                                : day.selectable
                                  ? "cursor-pointer border-ink/8 bg-white text-ink hover:border-ink/30 hover:bg-nav"
                                  : "cursor-not-allowed border-transparent bg-nav/50 text-muted/60"
                            }`}
                          >
                            <span>{Number(day.date.slice(8, 10))}</span>
                            {!day.selectable ? (
                              <span className="max-w-full truncate text-[8px] leading-tight">
                                {reasonLabel}
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
              <p className="mt-1.5 text-[11px] text-muted">
                Today, past dates, weekly off days, holidays, approved leave days and dates with an
                existing exchange request are disabled.
              </p>
            </div>

            {selectedDate && requesterSchedule ? (
              <div>
                <p className="mb-1.5 text-[11px] font-medium text-muted">
                  Your shift on {formatDate(selectedDate)}
                </p>
                <ShiftDetails schedule={requesterSchedule} />
              </div>
            ) : null}

            <Field label="Available colleagues" required>
              <select
                value={selectedColleagueId}
                onChange={(e) => setSelectedColleagueId(e.target.value)}
                className={selectClass}
                disabled={!selectedDate || colleaguesLoading || availableColleagues.length === 0}
              >
                <option value="">
                  {!selectedDate
                    ? "Select a working date first"
                    : colleaguesLoading
                      ? "Loading available colleagues..."
                      : availableColleagues.length === 0
                        ? "No available colleagues on this date"
                        : "Select an available colleague"}
                </option>
                {availableColleagues.map((c) => (
                  <option key={c.employee_id} value={c.employee_id}>
                    {c.full_name}
                    {c.employee_code ? ` (${c.employee_code})` : ""}
                    {c.designation ? ` · ${c.designation}` : ""} — {c.schedule.shift_name} (
                    {formatTime(c.schedule.scheduled_start)}–
                    {formatTime(c.schedule.scheduled_end)})
                  </option>
                ))}
              </select>
            </Field>

            {selectedDate && colleaguesError ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                {getApiErrorMessage(
                  colleaguesErrorObj,
                  "Unable to load available colleagues for this date.",
                )}
              </p>
            ) : null}
            {selectedDate && !colleaguesLoading && !colleaguesError && availableColleagues.length === 0 ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                No colleagues have a working shift that overlaps yours on{" "}
                {formatDate(selectedDate)}.
              </p>
            ) : null}

            {selectedColleagueId && selectedDate ? (
              <div>
                <p className="mb-1.5 text-[11px] font-medium text-muted">
                  {colleagueDetailData?.employee.full_name ?? selectedColleague?.full_name ?? "Colleague"}
                  &apos;s shift on {formatDate(selectedDate)}
                </p>
                {colleagueDetailLoading ? (
                  <p className="rounded-xl border border-ink/8 bg-nav/40 p-3 text-[11px] text-muted">
                    Loading colleague&apos;s shift...
                  </p>
                ) : colleagueDetailError ? (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-700">
                    {getApiErrorMessage(
                      colleagueDetailErrorObj,
                      "Unable to load this colleague's shift for the selected date.",
                    )}
                  </p>
                ) : targetSchedule ? (
                  <ShiftDetails schedule={targetSchedule} />
                ) : null}
              </div>
            ) : null}

            <Field label="Note to colleague (optional)">
              <textarea
                rows={2}
                value={requesterNote}
                onChange={(e) => setRequesterNote(e.target.value)}
                className={inputClass}
                placeholder="e.g. Family event — can we swap?"
                maxLength={500}
              />
            </Field>

            {selectedDate && requesterSchedule && targetSchedule && selectedColleagueId ? (
              <div className="rounded-xl border border-ink/8 bg-nav/40 p-3.5 text-xs">
                <p className="mb-2 text-[10px] font-semibold tracking-wide text-muted uppercase">
                  Same-date exchange preview
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">
                    You: {formatDate(selectedDate)} · {requesterSchedule.shift_name} (
                    {formatTime(requesterSchedule.scheduled_start)}–
                    {formatTime(requesterSchedule.scheduled_end)})
                  </Badge>
                  <ArrowLeftRight className="size-3.5 text-muted" />
                  <Badge tone="info">
                    {colleagueDetailData?.employee.full_name ?? selectedColleague?.full_name ?? "Colleague"}
                    : {formatDate(selectedDate)} · {targetSchedule.shift_name} (
                    {formatTime(targetSchedule.scheduled_start)}–
                    {formatTime(targetSchedule.scheduled_end)})
                  </Badge>
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  If accepted by your colleague and approved, you will work{" "}
                  {targetSchedule.shift_name} ({formatTime(targetSchedule.scheduled_start)} –{" "}
                  {formatTime(targetSchedule.scheduled_end)}) on {formatDate(selectedDate)} and they
                  will work your {requesterSchedule.shift_name} ({formatTime(requesterSchedule.scheduled_start)}{" "}
                  – {formatTime(requesterSchedule.scheduled_end)}) on the same date.
                </p>
              </div>
            ) : null}

            <button
              type="button"
              onClick={submitExchange}
              disabled={
                requestExchange.isPending ||
                !selectedDate ||
                !selectedColleagueId ||
                !targetSchedule ||
                colleagueDetailLoading ||
                colleagueDetailError
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="size-4" />
              {requestExchange.isPending ? "Sending request..." : "Send Exchange Request"}
            </button>
          </div>
        </Card>

        <Card
          title="My Recorded Schedule"
          description={`${formatDate(scheduleData?.from ?? from)} – ${formatDate(
            scheduleData?.to ?? to,
          )} · Completed days are recorded by the daily job; confirmed exchanges appear for their exchanged date only.`}
          className="lg:col-span-3"
          actions={
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setSchedulePage(1);
                }}
                className={`${inputClass} w-auto py-1.5 text-xs`}
                aria-label="Schedule from date"
              />
              <span className="text-xs text-muted">to</span>
              <input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setSchedulePage(1);
                }}
                className={`${inputClass} w-auto py-1.5 text-xs`}
                aria-label="Schedule to date"
              />
            </div>
          }
        >
          {workConfig?.effective_shift?.startTime ? (
            <div className="mb-4 grid grid-cols-2 gap-3 rounded-lg border border-ink/8 bg-nav/40 px-3.5 py-3 text-[11px] sm:grid-cols-4">
              <div>
                <p className="text-muted">Employment</p>
                <p className="mt-0.5 font-medium text-ink">
                  {humanize(workConfig.employment_type)}
                </p>
              </div>
              <div>
                <p className="text-muted">Assigned shift</p>
                <p className="mt-0.5 font-medium text-ink">
                  {workConfig.effective_shift.shiftName ??
                    (workConfig.effective_shift.source === "custom"
                      ? "Custom schedule"
                      : "—")}
                </p>
              </div>
              <div>
                <p className="text-muted">Working days</p>
                <p className="mt-0.5 font-medium text-ink">
                  {formatWorkingDays(workConfig.working_days, "Policy default")}
                </p>
              </div>
              <div>
                <p className="text-muted">Effective time</p>
                <p className="mt-0.5 font-medium text-ink">
                  {formatTime(workConfig.effective_shift.startTime)} –{" "}
                  {formatTime(workConfig.effective_shift.endTime)}
                  {workConfig.effective_shift.crossesMidnight ? " (+1 day)" : ""} · break{" "}
                  {workConfig.effective_shift.breakMinutes}m
                  {workConfig.effective_shift.dailyWorkingMinutes
                    ? ` · ${Math.floor(workConfig.effective_shift.dailyWorkingMinutes / 60)}h ${
                        workConfig.effective_shift.dailyWorkingMinutes % 60
                      }m`
                    : ""}
                </p>
              </div>
            </div>
          ) : workConfig ? (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] text-amber-800">
              No shift template or custom times are configured on your profile yet — ask HR/Admin
              to assign your shift and working days. Until then, payroll policy defaults apply.
            </div>
          ) : null}

          {schedulesError ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ErrorBanner
                message={getApiErrorMessage(schedulesErrorObj, "Unable to load your schedule.")}
              />
              <button
                type="button"
                onClick={() => refetchSchedules()}
                className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
              >
                Retry
              </button>
            </div>
          ) : schedulesLoading ? (
            <p className="py-12 text-center text-xs text-muted">Loading schedule...</p>
          ) : pagedSchedules.length === 0 ? (
            <EmptyState
              title="No recorded schedules"
              description="Completed workdays appear here after the daily schedule job runs at day end, and confirmed exchanges appear immediately for their exchanged date."
              icon={CalendarDays}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass()}>
                  <tr>
                    <th className={tableCellClass()}>Date</th>
                    <th className={tableCellClass()}>Shift</th>
                    <th className={tableCellClass()}>Start</th>
                    <th className={tableCellClass()}>End</th>
                    <th className={tableCellClass()}>Break</th>
                    <th className={tableCellClass()}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pagedSchedules.map((s) => {
                    const breakMinutes = s.break_minutes ?? s.shift_break_minutes ?? 0;
                    const crossesMidnight =
                      s.crosses_midnight ?? s.shift_crosses_midnight ?? false;
                    const isExchange = Boolean(s.shift_exchange_request_id);
                    return (
                      <tr key={s.id} className="hover:bg-nav/40">
                        <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                          {formatDate(s.work_date)}
                          {isExchange ? (
                            <span className="ml-1.5 text-[10px] text-blue-700">Exchange</span>
                          ) : null}
                        </td>
                        <td className={`${tableCellClass()} text-xs text-ink`}>{s.shift_name}</td>
                        <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                          {formatTime(s.scheduled_start)}
                        </td>
                        <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                          {formatTime(s.scheduled_end)}
                          {crossesMidnight ? (
                            <span className="ml-1 text-[10px]">(+1 day)</span>
                          ) : null}
                        </td>
                        <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                          {breakMinutes} min
                        </td>
                        <td className={tableCellClass()}>
                          <Badge tone={statusTone(s.status)}>
                            {scheduleStatusLabel(s.status, isExchange)}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {schedulePagination && schedulePagination.total > scheduleLimit ? (
            <Pagination
              page={schedulePagination.page}
              totalPages={schedulePagination.totalPages}
              total={schedulePagination.total}
              limit={scheduleLimit}
              onPageChange={setSchedulePage}
              onLimitChange={() => undefined}
              limitOptions={[scheduleLimit]}
              itemLabel="shifts"
            />
          ) : null}
        </Card>
      </div>

      <Card
        title="My Shift Exchange Requests"
        description="Same-date exchanges you created or that involve you. Pending requests can be cancelled by the requester; an approved exchange becomes active only for that date."
      >
        {exLoading ? (
          <p className="py-12 text-center text-xs text-muted">Loading exchange requests...</p>
        ) : exchanges.length === 0 ? (
          <EmptyState
            title="No shift exchange requests"
            description="Use the form above to request a same-date swap with an available colleague."
            icon={ArrowLeftRight}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className={tableHeadClass()}>
                <tr>
                  <th className={tableCellClass()}>Created</th>
                  <th className={tableCellClass()}>Exchange Date</th>
                  <th className={tableCellClass()}>Requester Shift</th>
                  <th className={tableCellClass()}>Colleague Shift</th>
                  <th className={tableCellClass()}>Status</th>
                  <th className={tableCellClass()}>Notes</th>
                  <th className={tableCellClass()}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {exchanges.map((req) => {
                  const isMine = req.requester_employee_id === myEmployeeId;
                  const canCancel =
                    isMine &&
                    (req.status === "pending_target" || req.status === "pending_approval");
                  return (
                    <tr key={req.id} className="hover:bg-nav/40">
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {formatDate(req.created_at)}
                      </td>
                      <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                        {formatDate(req.work_date || req.requester_work_date)}
                      </td>
                      <td className={tableCellClass()}>
                        <p className="text-xs font-medium text-ink">
                          {req.requester_name}
                          {isMine ? (
                            <span className="ml-1.5 text-[10px] text-muted">(You)</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-muted">
                          {req.requester_shift_name} · {formatTime(req.requester_scheduled_start)}–
                          {formatTime(req.requester_scheduled_end)}
                          {req.requester_crosses_midnight ? " (+1d)" : ""}
                        </p>
                        <p className="text-[10px] text-muted">
                          {req.requester_employment_type.replace(/_/g, " ")} · break{" "}
                          {req.requester_break_minutes ?? 0}m
                        </p>
                      </td>
                      <td className={tableCellClass()}>
                        <p className="text-xs font-medium text-ink">
                          {req.target_name}
                          {req.target_employee_id === myEmployeeId ? (
                            <span className="ml-1.5 text-[10px] text-muted">(You)</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-muted">
                          {req.target_shift_name} · {formatTime(req.target_scheduled_start)}–
                          {formatTime(req.target_scheduled_end)}
                          {req.target_crosses_midnight ? " (+1d)" : ""}
                        </p>
                        <p className="text-[10px] text-muted">
                          {req.target_employment_type.replace(/_/g, " ")} · break{" "}
                          {req.target_break_minutes ?? 0}m
                        </p>
                        <p className="text-[10px] text-muted">{req.target_email}</p>
                      </td>
                      <td className={tableCellClass()}>
                        <Badge tone={statusTone(req.status)}>
                          {STATUS_LABELS[req.status] ?? humanize(req.status)}
                        </Badge>
                      </td>
                      <td className={`${tableCellClass()} max-w-[220px] text-[11px] text-muted`}>
                        {req.requester_note ? (
                          <p className="truncate" title={req.requester_note}>
                            Request: {req.requester_note}
                          </p>
                        ) : null}
                        {req.target_note ? (
                          <p className="truncate" title={req.target_note}>
                            Colleague: {req.target_note}
                          </p>
                        ) : null}
                        {req.approver_note ? (
                          <p className="truncate" title={req.approver_note}>
                            Approver: {req.approver_note}
                          </p>
                        ) : null}
                        {!req.requester_note && !req.target_note && !req.approver_note
                          ? "—"
                          : null}
                      </td>
                      <td className={tableCellClass()}>
                        {canCancel ? (
                          <button
                            type="button"
                            onClick={() => handleCancel(req)}
                            disabled={cancelExchange.isPending}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
                          >
                            <X className="size-3" /> Cancel
                          </button>
                        ) : (
                          <span className="text-[11px] text-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {exPagination ? (
          <Pagination
            page={exPagination.page}
            totalPages={exPagination.totalPages}
            total={exPagination.total}
            limit={exLimit}
            onPageChange={setExPage}
            onLimitChange={() => undefined}
            limitOptions={[exLimit]}
            itemLabel="requests"
          />
        ) : null}
      </Card>
    </div>
  );
}

export default function EmployeeSchedulePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeeSchedulePageContent />
    </Suspense>
  );
}
