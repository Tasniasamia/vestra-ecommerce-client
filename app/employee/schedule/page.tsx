"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  Clock,
  RefreshCw,
  Send,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCancelMyShiftExchange,
  useColleagueSchedules,
  useEnsureMySchedules,
  useHrmDirectory,
  useMySchedules,
  useMyShiftExchanges,
  useRequestShiftExchange,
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
import type { HrmShiftExchange } from "@/lib/api/types";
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

function EmployeeSchedulePageContent() {
  const today = todayDhakaDate();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(shiftDate(today, 30));
  const [schedulePage, setSchedulePage] = useState(1);
  const scheduleLimit = 20;

  const { data: meData } = useMe();
  const myEmployeeId = meData?.employee?.id;

  const scheduleFilters = useMemo(() => ({ from, to }), [from, to]);
  const {
    data: scheduleData,
    isLoading: schedulesLoading,
    isError: schedulesError,
    error: schedulesErrorObj,
    refetch: refetchSchedules,
    isFetching,
  } = useMySchedules(scheduleFilters);

  const ensureSchedules = useEnsureMySchedules();
  const ensuredRef = useRef(false);
  useEffect(() => {
    if (ensuredRef.current) return;
    ensuredRef.current = true;
    ensureSchedules.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allSchedules = scheduleData?.schedules ?? [];
  const workConfig = scheduleData?.work_config;
  const scheduledForExchange = useMemo(
    () =>
      allSchedules.filter(
        (s) =>
          s.status === "scheduled" &&
          s.work_date >= today &&
          !s.is_derived &&
          !String(s.id).startsWith("derived-"),
      ),
    [allSchedules, today],
  );
  const totalSchedulePages = Math.max(
    1,
    Math.ceil(allSchedules.length / scheduleLimit),
  );
  const pagedSchedules = allSchedules.slice(
    (schedulePage - 1) * scheduleLimit,
    schedulePage * scheduleLimit,
  );

  /* --------------------------- Shift exchange form ----------------------- */
  const { data: dirData, isLoading: dirLoading } = useHrmDirectory();
  const colleagues = useMemo(
    () => (dirData?.employees ?? []).filter((e) => e.id !== myEmployeeId),
    [dirData, myEmployeeId],
  );

  const [requesterScheduleId, setRequesterScheduleId] = useState("");
  const [targetEmployeeId, setTargetEmployeeId] = useState("");
  const [targetScheduleId, setTargetScheduleId] = useState("");
  const [requesterNote, setRequesterNote] = useState("");

  const {
    data: colleagueData,
    isLoading: colleagueLoading,
    isError: colleagueError,
  } = useColleagueSchedules(targetEmployeeId || undefined);

  useEffect(() => {
    setTargetScheduleId("");
  }, [targetEmployeeId]);

  const requestExchange = useRequestShiftExchange();
  const cancelExchange = useCancelMyShiftExchange();

  const submitExchange = () => {
    if (!requesterScheduleId || !targetEmployeeId || !targetScheduleId) {
      toast.error("Select your shift, a colleague and their shift to exchange.");
      return;
    }
    requestExchange.mutate(
      {
        requester_schedule_id: requesterScheduleId,
        target_schedule_id: targetScheduleId,
        target_employee_id: targetEmployeeId,
        ...(requesterNote.trim() ? { requester_note: requesterNote.trim() } : {}),
      },
      {
        onSuccess: () => {
          toast.success(
            "Shift exchange request sent. Your colleague has been emailed a secure response link.",
          );
          setRequesterScheduleId("");
          setTargetEmployeeId("");
          setTargetScheduleId("");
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
  const selectedMine = scheduledForExchange.find((s) => s.id === requesterScheduleId);
  const selectedTarget = (colleagueData?.schedules ?? []).find(
    (s) => s.id === targetScheduleId,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Schedule & Shift Exchange"
        description="Review your assigned shifts and request a swap with a colleague. Exchanges require the colleague's acceptance and approver/admin approval before schedules are swapped."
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
          label="Upcoming shifts"
          value={scheduledForExchange.length}
          sub={`${formatDate(from)} – ${formatDate(to)}`}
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
          description="Pick one of your upcoming shifts and a colleague's scheduled shift. They will receive a secure email link to accept or reject."
          className="lg:col-span-2"
        >
          <div className="space-y-4">
            <Field label="My shift" required>
              <select
                value={requesterScheduleId}
                onChange={(e) => setRequesterScheduleId(e.target.value)}
                className={selectClass}
              >
                <option value="">Select one of my scheduled shifts</option>
                {scheduledForExchange.map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDate(s.work_date)} · {s.shift_name} ({formatTime(s.scheduled_start)} –{" "}
                    {formatTime(s.scheduled_end)})
                  </option>
                ))}
              </select>
              {scheduledForExchange.length === 0 ? (
                <span className="mt-1 block text-[11px] text-amber-700">
                  No upcoming scheduled shifts available for exchange.
                </span>
              ) : null}
            </Field>

            <Field label="Colleague" required>
              <select
                value={targetEmployeeId}
                onChange={(e) => setTargetEmployeeId(e.target.value)}
                className={selectClass}
                disabled={dirLoading}
              >
                <option value="">
                  {dirLoading ? "Loading colleagues..." : "Select a colleague"}
                </option>
                {colleagues.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name}
                    {c.employee_code ? ` (${c.employee_code})` : ""}
                    {c.designation ? ` · ${c.designation}` : ""}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Colleague's shift" required>
              <select
                value={targetScheduleId}
                onChange={(e) => setTargetScheduleId(e.target.value)}
                className={selectClass}
                disabled={!targetEmployeeId || colleagueLoading}
              >
                <option value="">
                  {!targetEmployeeId
                    ? "Select a colleague first"
                    : colleagueLoading
                      ? "Loading shifts..."
                      : "Select their scheduled shift"}
                </option>
                {(colleagueData?.schedules ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {formatDate(s.work_date)} · {s.shift_name} (
                    {formatTime(s.scheduled_start)} – {formatTime(s.scheduled_end)})
                  </option>
                ))}
              </select>
              {colleagueError ? (
                <span className="mt-1 block text-[11px] text-red-600">
                  Unable to load colleague shifts.
                </span>
              ) : null}
              {targetEmployeeId && !colleagueLoading && !colleagueError &&
              (colleagueData?.schedules ?? []).length === 0 ? (
                <span className="mt-1 block text-[11px] text-amber-700">
                  This colleague has no scheduled shifts in the next 30 days.
                </span>
              ) : null}
            </Field>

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

            {selectedMine && selectedTarget ? (
              <div className="rounded-xl border border-ink/8 bg-nav/40 p-3.5 text-xs">
                <p className="mb-2 text-[10px] font-semibold tracking-wide text-muted uppercase">
                  Exchange preview
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">
                    You: {formatDate(selectedMine.work_date)} · {selectedMine.shift_name}
                  </Badge>
                  <ArrowLeftRight className="size-3.5 text-muted" />
                  <Badge tone="info">
                    {selectedTarget.employee_name}: {formatDate(selectedTarget.work_date)} ·{" "}
                    {selectedTarget.shift_name}
                  </Badge>
                </div>
                <p className="mt-2 text-[11px] text-muted">
                  If approved, you will work {selectedTarget.employee_name}&apos;s shift on{" "}
                  {formatDate(selectedTarget.work_date)} and they will work yours on{" "}
                  {formatDate(selectedMine.work_date)}. Late deductions are calculated against the
                  actual swapped schedule.
                </p>
              </div>
            ) : null}

            <button
              type="button"
              onClick={submitExchange}
              disabled={
                requestExchange.isPending ||
                !requesterScheduleId ||
                !targetEmployeeId ||
                !targetScheduleId
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="size-4" />
              {requestExchange.isPending ? "Sending request..." : "Send Exchange Request"}
            </button>
          </div>
        </Card>

        <Card
          title="My Schedule"
          description={`${formatDate(scheduleData?.from ?? from)} – ${formatDate(
            scheduleData?.to ?? to,
          )}`}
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
              title="No shifts scheduled"
              description="No working days fall within the selected date range for your configured schedule."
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
                  {pagedSchedules.map((s) => (
                    <tr key={s.id} className="hover:bg-nav/40">
                      <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                        {formatDate(s.work_date)}
                        {s.work_date === today ? (
                          <span className="ml-1.5 text-[10px] text-emerald-700">Today</span>
                        ) : null}
                      </td>
                      <td className={`${tableCellClass()} text-xs text-ink`}>{s.shift_name}</td>
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {formatTime(s.scheduled_start)}
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {formatTime(s.scheduled_end)}
                        {s.crosses_midnight ? (
                          <span className="ml-1 text-[10px]">(+1 day)</span>
                        ) : null}
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {s.break_minutes} min
                      </td>
                      <td className={tableCellClass()}>
                        <Badge tone={statusTone(s.status)}>{humanize(s.status)}</Badge>
                        {s.source_schedule_id ? (
                          <p className="mt-1 text-[10px] text-muted">Swapped shift</p>
                        ) : null}
                        {s.is_derived ? (
                          <p className="mt-1 text-[10px] text-sky-700">Weekly pattern</p>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {allSchedules.length > scheduleLimit ? (
            <Pagination
              page={schedulePage}
              totalPages={totalSchedulePages}
              total={allSchedules.length}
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
        description="Requests you created or that involve your shifts. Pending requests can be cancelled by the requester."
      >
        {exLoading ? (
          <p className="py-12 text-center text-xs text-muted">Loading exchange requests...</p>
        ) : exchanges.length === 0 ? (
          <EmptyState
            title="No shift exchange requests"
            description="Use the form above to request a swap with a colleague."
            icon={ArrowLeftRight}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className={tableHeadClass()}>
                <tr>
                  <th className={tableCellClass()}>Created</th>
                  <th className={tableCellClass()}>Requester</th>
                  <th className={tableCellClass()}>Requester shift</th>
                  <th className={tableCellClass()}>Colleague</th>
                  <th className={tableCellClass()}>Colleague shift</th>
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
                      <td className={tableCellClass()}>
                        <p className="text-xs font-medium text-ink">
                          {req.requester_name}
                          {isMine ? (
                            <span className="ml-1.5 text-[10px] text-muted">(You)</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-muted">
                          {formatDate(req.requester_work_date)} · {req.requester_shift_name}
                        </p>
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted`}>
                        {formatDate(req.requester_work_date)}
                        <p className="text-[11px]">{req.requester_shift_name}</p>
                      </td>
                      <td className={tableCellClass()}>
                        <p className="text-xs font-medium text-ink">
                          {req.target_name}
                          {req.target_employee_id === myEmployeeId ? (
                            <span className="ml-1.5 text-[10px] text-muted">(You)</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-muted">{req.target_email}</p>
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted`}>
                        {formatDate(req.target_work_date)}
                        <p className="text-[11px]">{req.target_shift_name}</p>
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

      <Card
        title="Colleague Directory"
        description="Active colleagues you can request a shift exchange with."
        actions={
          <span className="inline-flex items-center gap-1 text-[11px] text-muted">
            <Users className="size-3.5" /> {colleagues.length} colleagues
          </span>
        }
      >
        {dirLoading ? (
          <p className="py-6 text-center text-xs text-muted">Loading directory...</p>
        ) : colleagues.length === 0 ? (
          <p className="text-xs text-muted">No other active employees found.</p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {colleagues.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-ink/8 px-3 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{c.full_name}</p>
                  <p className="truncate text-[11px] text-muted">
                    {c.designation ?? "—"}
                    {c.department ? ` · ${c.department}` : ""}
                  </p>
                </div>
                <Badge tone="neutral">{c.employee_code ?? "—"}</Badge>
              </div>
            ))}
          </div>
        )}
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
