"use client";

import { Suspense, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarOff,
  CalendarPlus,
  Check,
  Clock,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCancelMyLeaveRequest,
  useMyHolidays,
  useMyLeaveBalances,
  useMyLeaveRequests,
  useMyLeaveTypes,
  useSubmitLeaveRequest,
} from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  currentYear,
  formatDate,
  formatDays,
  humanize,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type { HrmLeaveRequest, HrmLeaveStatus } from "@/lib/api/types";
import { Pagination } from "@/components/common/Pagination";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  ProgressBar,
  inputClass,
  selectClass,
  statusTone,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => currentYear() - 2 + i);

function EmployeeLeavePageContent() {
  const year = currentYear();
  const [statusFilter, setStatusFilter] = useState<HrmLeaveStatus | "">("");
  const [page, setPage] = useState(1);
  const limit = 10;

  const {
    data: balanceData,
    isLoading: balancesLoading,
    isError: balancesError,
    error: balancesErrorObj,
  } = useMyLeaveBalances(year);
  const { data: typesData } = useMyLeaveTypes();
  const leaveTypes = useMemo(
    () => (typesData?.leave_types ?? []).filter((t) => t.is_active),
    [typesData],
  );
  const balances = balanceData?.balances ?? [];

  const reqFilters = useMemo(
    () => ({
      page,
      limit,
      ...(statusFilter ? { status: statusFilter } : {}),
    }),
    [page, statusFilter],
  );
  const {
    data: reqData,
    isLoading: reqLoading,
    isError: reqError,
    error: reqErrorObj,
    refetch: refetchRequests,
  } = useMyLeaveRequests(reqFilters);
  const requests = reqData?.requests ?? [];
  const pagination = reqData?.pagination;

  const [holidayYear, setHolidayYear] = useState(year);
  const { data: holidayData } = useMyHolidays({ year: holidayYear });
  const holidays = holidayData?.holidays ?? [];
  const specialDays = holidayData?.special_working_days ?? [];

  const submitLeave = useSubmitLeaveRequest();
  const cancelLeave = useCancelMyLeaveRequest();

  const [form, setForm] = useState({
    leave_type_id: "",
    start_date: todayDhakaDate(),
    end_date: todayDhakaDate(),
    is_partial_day: false,
    partial_hours: "",
    reason: "",
  });

  const requestedDays = useMemo(() => {
    if (!form.start_date || !form.end_date || form.end_date < form.start_date) return 0;
    const start = new Date(`${form.start_date}T00:00:00Z`).getTime();
    const end = new Date(`${form.end_date}T00:00:00Z`).getTime();
    return Math.round((end - start) / 86_400_000) + 1;
  }, [form.start_date, form.end_date]);

  const selectedBalance = balances.find((b) => b.leave_type_id === form.leave_type_id);

  const handleSubmit = () => {
    if (!form.leave_type_id) {
      toast.error("Select a leave type.");
      return;
    }
    if (!form.start_date) {
      toast.error("Please choose a date.");
      return;
    }
    if (form.is_partial_day) {
      const hours = Number(form.partial_hours);
      if (!form.partial_hours.trim() || !Number.isFinite(hours) || hours <= 0 || hours > 8) {
        toast.error("Enter partial hours greater than 0 and up to the 8-hour workday.");
        return;
      }
    } else {
      if (!form.end_date) {
        toast.error("Start and end dates are required.");
        return;
      }
      if (form.end_date < form.start_date) {
        toast.error("End date must be on or after the start date.");
        return;
      }
    }
    if (!form.reason.trim()) {
      toast.error("Please provide a reason for your leave request.");
      return;
    }
    submitLeave.mutate(
      {
        leave_type_id: form.leave_type_id,
        start_date: form.start_date,
        end_date: form.is_partial_day ? form.start_date : form.end_date,
        is_partial_day: form.is_partial_day,
        ...(form.is_partial_day ? { partial_hours: Number(form.partial_hours) } : {}),
        reason: form.reason.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Leave request submitted for approval.");
          setForm({
            leave_type_id: "",
            start_date: todayDhakaDate(),
            end_date: todayDhakaDate(),
            is_partial_day: false,
            partial_hours: "",
            reason: "",
          });
          setPage(1);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleCancel = (request: HrmLeaveRequest) => {
    const reason = window.prompt("Cancel this leave request? Optional reason:", "");
    if (reason === null) return;
    cancelLeave.mutate(
      { id: request.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => toast.success("Leave request cancelled."),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leave & Holidays"
        description="Check your leave balances, request time off and view the holiday calendar and special working days."
        actions={
          <Badge tone="neutral">Leave year {year}</Badge>
        }
      />

      <div>
        <h2 className="mb-3 text-sm font-semibold text-ink">Leave Balances</h2>
        {balancesError ? (
          <ErrorBanner
            message={getApiErrorMessage(balancesErrorObj, "Unable to load leave balances.")}
          />
        ) : balancesLoading ? (
          <p className="py-6 text-center text-xs text-muted">Loading balances...</p>
        ) : balances.length === 0 ? (
          <EmptyState
            title="No leave balances"
            description="Leave types will appear once configured by HR."
            icon={CalendarOff}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {balances.map((b) => (
              <div
                key={b.leave_type_id}
                className="rounded-xl border border-ink/10 bg-white p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">{b.name}</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {b.is_paid ? "Paid leave" : "Unpaid leave"}
                    </p>
                  </div>
                  <Badge tone={b.available_days > 0 ? "success" : "neutral"}>
                    {formatDays(b.available_days)} left
                  </Badge>
                </div>
                <div className="mt-3">
                  <ProgressBar
                    value={
                      b.annual_quota_days > 0
                        ? (b.available_days / b.annual_quota_days) * 100
                        : 0
                    }
                    tone={b.available_days > 0 ? "emerald" : "amber"}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                  <span>Quota {formatDays(b.annual_quota_days)} days</span>
                  <span>Pending {formatDays(b.pending_days)} days</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
        <Card
          title="Request Leave"
          description="Submitting a request reserves pending days until HR approves or rejects it. Approved leave is reflected in attendance."
          className="lg:col-span-2"
        >
          <div className="space-y-4">
            <Field label="Leave type" required>
              <select
                value={form.leave_type_id}
                onChange={(e) => setForm({ ...form, leave_type_id: e.target.value })}
                className={selectClass}
              >
                <option value="">Select leave type</option>
                {leaveTypes.map((t) => {
                  const bal = balances.find((b) => b.leave_type_id === t.id);
                  return (
                    <option key={t.id} value={t.id}>
                      {t.name}
                      {bal ? ` (${formatDays(bal.available_days)} days available)` : ""}
                    </option>
                  );
                })}
              </select>
            </Field>
            {form.is_partial_day ? (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date" required>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) =>
                      setForm({ ...form, start_date: e.target.value, end_date: e.target.value })
                    }
                    className={inputClass}
                  />
                </Field>
                <Field label="Partial hours" required>
                  <input
                    type="number"
                    min="0.25"
                    max="8"
                    step="0.5"
                    value={form.partial_hours}
                    onChange={(e) => setForm({ ...form, partial_hours: e.target.value })}
                    className={inputClass}
                    placeholder="e.g. 4"
                  />
                </Field>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Start date" required>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label="End date" required>
                  <input
                    type="date"
                    value={form.end_date}
                    min={form.start_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    className={inputClass}
                  />
                </Field>
              </div>
            )}
            <label className="flex cursor-pointer items-start gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={form.is_partial_day}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setForm({
                    ...form,
                    is_partial_day: checked,
                    end_date: checked ? form.start_date : form.end_date,
                    partial_hours: checked ? form.partial_hours || "4" : "",
                  });
                }}
                className="mt-0.5 size-3.5 cursor-pointer accent-ink"
              />
              <span>
                Partial day
                <span className="block text-[11px] text-muted">
                  Single date only. Attendance is not marked as full-day leave; unpaid leave
                  deducts only the approved partial hours in payroll.
                </span>
              </span>
            </label>
            <div className="rounded-lg bg-nav/50 px-3 py-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted">Requested duration</span>
                <span className="font-semibold text-ink">
                  {form.is_partial_day
                    ? `${Number(form.partial_hours || 0)} hour(s) · ${formatDays(Number(form.partial_hours || 0) / 8)} day(s)`
                    : `${requestedDays} calendar day(s)`}
                </span>
              </div>
              {selectedBalance ? (
                <p className="mt-1 text-[11px] text-muted">
                  {selectedBalance.name}: {formatDays(selectedBalance.available_days)} day(s)
                  available for {year}. Weekends and holidays within the range may not count as
                  leave days.
                </p>
              ) : null}
            </div>
            <Field label="Reason" required>
              <textarea
                rows={3}
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                className={inputClass}
                placeholder="Briefly explain the reason for your leave"
                maxLength={1000}
              />
            </Field>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitLeave.isPending}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              <Send className="size-4" />
              {submitLeave.isPending ? "Submitting..." : "Submit Leave Request"}
            </button>
          </div>
        </Card>

        <Card
          title="My Leave Requests"
          description="Track approval status and cancel pending or approved requests."
          className="lg:col-span-3"
          actions={
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as HrmLeaveStatus | "");
                setPage(1);
              }}
              className={`${selectClass} w-auto py-1.5 text-xs`}
              aria-label="Filter leave requests by status"
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          }
        >
          {reqError ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ErrorBanner
                message={getApiErrorMessage(reqErrorObj, "Unable to load leave requests.")}
              />
              <button
                type="button"
                onClick={() => refetchRequests()}
                className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
              >
                Retry
              </button>
            </div>
          ) : reqLoading ? (
            <p className="py-12 text-center text-xs text-muted">Loading leave requests...</p>
          ) : requests.length === 0 ? (
            <EmptyState
              title="No leave requests"
              description="Submit a request using the form to get started."
              icon={CalendarPlus}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass()}>
                  <tr>
                    <th className={tableCellClass()}>Type</th>
                    <th className={tableCellClass()}>Dates</th>
                    <th className={tableCellClass()}>Days</th>
                    <th className={tableCellClass()}>Status</th>
                    <th className={tableCellClass()}>Decision</th>
                    <th className={tableCellClass()}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {requests.map((req) => {
                    const cancellable =
                      req.status === "pending" || req.status === "approved";
                    return (
                      <tr key={req.id} className="hover:bg-nav/40">
                        <td className={tableCellClass()}>
                          <p className="text-xs font-medium text-ink">
                            {req.leave_type_name}
                          </p>
                          <Badge tone={req.is_paid ? "success" : "neutral"}>
                            {req.is_paid ? "Paid" : "Unpaid"}
                          </Badge>
                        </td>
                        <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                          {formatDate(req.start_date)}
                          {req.start_date !== req.end_date ? (
                            <>
                              <br />
                              {formatDate(req.end_date)}
                            </>
                          ) : null}
                        </td>
                        <td className={`${tableCellClass()} text-xs font-medium text-ink tabular-nums`}>
                          {formatDays(req.total_days)}
                          {req.is_partial_day ? (
                            <p className="text-[10px] font-normal text-muted">
                              {Number(req.partial_hours ?? 0)}h partial
                            </p>
                          ) : null}
                        </td>
                        <td className={tableCellClass()}>
                          <Badge tone={statusTone(req.status)}>{humanize(req.status)}</Badge>
                        </td>
                        <td className={`${tableCellClass()} max-w-[200px] text-[11px] text-muted`}>
                          {req.decision_note || "—"}
                          {req.reviewer_name ? (
                            <p className="text-[10px]">by {req.reviewer_name}</p>
                          ) : null}
                        </td>
                        <td className={tableCellClass()}>
                          {cancellable ? (
                            <button
                              type="button"
                              onClick={() => handleCancel(req)}
                              disabled={cancelLeave.isPending}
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
          {pagination ? (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={limit}
              onPageChange={setPage}
              onLimitChange={() => undefined}
              limitOptions={[limit]}
              itemLabel="requests"
            />
          ) : null}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card
          title={`Holidays ${holidayYear}`}
          description="Company holidays. Weekly off days and holidays are excluded from leave deductions."
          actions={
            <select
              value={holidayYear}
              onChange={(e) => setHolidayYear(Number(e.target.value))}
              className={`${selectClass} w-auto py-1.5 text-xs`}
              aria-label="Holiday year"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          }
        >
          {holidays.length === 0 ? (
            <EmptyState
              title={`No holidays for ${holidayYear}`}
              description="Public and company holidays published by HR will be listed here."
              icon={CalendarCheck}
            />
          ) : (
            <ul className="divide-y divide-border">
              {holidays.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-ink">{h.name}</p>
                    <p className="mt-0.5 text-muted">{formatDate(h.holiday_date)}</p>
                  </div>
                  <Badge tone={h.is_paid ? "success" : "warning"}>
                    {h.is_paid ? "Paid" : "Unpaid"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title={`Special Working Days ${holidayYear}`}
          description="Dates declared as working days even if they fall on a weekly off day. These count as scheduled workdays for attendance and payroll."
        >
          {specialDays.length === 0 ? (
            <EmptyState
              title={`No special working days for ${holidayYear}`}
              description="Special working days declared by HR will be listed here."
              icon={Clock}
            />
          ) : (
            <ul className="divide-y divide-border">
              {specialDays.map((d) => (
                <li key={d.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-ink">{d.name}</p>
                    <p className="mt-0.5 text-muted">{formatDate(d.work_date)}</p>
                    {d.note ? (
                      <p className="mt-0.5 text-[11px] text-muted">{d.note}</p>
                    ) : null}
                  </div>
                  <Badge tone="info">Working day</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function EmployeeLeavePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeeLeavePageContent />
    </Suspense>
  );
}
