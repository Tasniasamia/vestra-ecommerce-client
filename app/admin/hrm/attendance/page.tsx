"use client";

import { Suspense, useMemo, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Hourglass,
  Pencil,
  Plus,
  Timer,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCreateAttendance,
  useDeleteAttendance,
  useHrmAttendance,
  useHrmEmployeeDirectory,
  useUpdateAttendance,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatExactDuration,
  formatTime,
  humanize,
  isoToLocalDateTime,
  localDateTimeToIso,
  shiftDate,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type {
  HrmAttendanceRecord,
  HrmAttendanceStatus,
} from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import { Pagination } from "@/components/common/Pagination";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  StatCard,
  inputClass,
  selectClass,
  statusTone,
} from "@/components/hrm/ui";

const ATTENDANCE_STATUSES: HrmAttendanceStatus[] = [
  "present",
  "late",
  "early_leave",
  "late_and_early",
  "half_day",
  "absent",
];

interface AttendanceForm {
  employee_id: string;
  work_date: string;
  clock_in_at: string;
  clock_out_at: string;
  status: HrmAttendanceStatus | "";
  note: string;
}

function defaultClockInValue() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T09:00`;
}

function defaultClockOutValue() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T18:00`;
}

function AttendanceContent() {
  const canCreate = useHrmCan("hrm_attendance", "create");
  const canUpdate = useHrmCan("hrm_attendance", "update");
  const canDelete = useHrmCan("hrm_attendance", "delete");

  const [from, setFrom] = useState(shiftDate(todayDhakaDate(), -7));
  const [to, setTo] = useState(todayDhakaDate());
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<HrmAttendanceStatus | "">("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const filters = useMemo(
    () => ({
      page,
      limit,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(employeeFilter ? { employee_id: employeeFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    }),
    [page, limit, from, to, employeeFilter, statusFilter],
  );

  const { data, isLoading, isError, error, refetch } = useHrmAttendance(filters);
  const { data: dirData } = useHrmEmployeeDirectory();
  const employees = dirData?.employees ?? [];

  const createMutation = useCreateAttendance();
  const updateMutation = useUpdateAttendance();
  const deleteMutation = useDeleteAttendance();

  const records = data?.records ?? [];
  const pagination = data?.pagination;

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<AttendanceForm>({
    employee_id: "",
    work_date: todayDhakaDate(),
    clock_in_at: defaultClockInValue(),
    clock_out_at: defaultClockOutValue(),
    status: "",
    note: "",
  });

  const [editRecord, setEditRecord] = useState<HrmAttendanceRecord | null>(null);
  const [editForm, setEditForm] = useState({
    clock_in_at: "",
    clock_out_at: "",
    status: "" as HrmAttendanceStatus | "",
    note: "",
  });

  const summary = useMemo(() => {
    const counts = {
      present: 0,
      late: 0,
      early: 0,
      absent: 0,
      half: 0,
      overtime: 0,
    };
    for (const r of records) {
      if (r.status === "present") counts.present += 1;
      if (r.status === "late" || r.status === "late_and_early") counts.late += 1;
      if (r.status === "early_leave" || r.status === "late_and_early") counts.early += 1;
      if (r.status === "absent") counts.absent += 1;
      if (r.status === "half_day") counts.half += 1;
      counts.overtime += r.overtime_minutes ?? 0;
    }
    return counts;
  }, [records]);

  const openCreate = () => {
    setForm({
      employee_id: employees[0]?.id ?? "",
      work_date: todayDhakaDate(),
      clock_in_at: defaultClockInValue(),
      clock_out_at: defaultClockOutValue(),
      status: "",
      note: "",
    });
    setCreateOpen(true);
  };

  const handleCreate = () => {
    if (!form.employee_id) {
      toast.error("Select an employee.");
      return;
    }
    if (!form.work_date || !form.clock_in_at) {
      toast.error("Work date and clock-in time are required.");
      return;
    }
    if (form.clock_out_at && form.clock_out_at <= form.clock_in_at) {
      toast.error("Clock-out must be after clock-in.");
      return;
    }
    createMutation.mutate(
      {
        employee_id: form.employee_id,
        work_date: form.work_date,
        clock_in_at: localDateTimeToIso(form.clock_in_at),
        clock_out_at: form.clock_out_at ? localDateTimeToIso(form.clock_out_at) : null,
        ...(form.status ? { status: form.status } : {}),
        note: form.note.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success("Attendance recorded.");
          setCreateOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const openEdit = (record: HrmAttendanceRecord) => {
    setEditRecord(record);
    setEditForm({
      clock_in_at: isoToLocalDateTime(record.clock_in_at),
      clock_out_at: record.clock_out_at ? isoToLocalDateTime(record.clock_out_at) : "",
      status: record.status,
      note: record.note ?? "",
    });
  };

  const handleEdit = () => {
    if (!editRecord) return;
    if (!editForm.clock_in_at) {
      toast.error("Clock-in time is required.");
      return;
    }
    if (editForm.clock_out_at && editForm.clock_out_at <= editForm.clock_in_at) {
      toast.error("Clock-out must be after clock-in.");
      return;
    }
    updateMutation.mutate(
      {
        id: editRecord.id,
        payload: {
          clock_in_at: localDateTimeToIso(editForm.clock_in_at),
          clock_out_at: editForm.clock_out_at ? localDateTimeToIso(editForm.clock_out_at) : null,
          ...(editForm.status ? { status: editForm.status } : {}),
          note: editForm.note.trim() || null,
        },
      },
      {
        onSuccess: () => {
          toast.success("Attendance updated and metrics recalculated.");
          setEditRecord(null);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleDelete = (record: HrmAttendanceRecord) => {
    if (
      !window.confirm(
        `Delete ${record.employee_name}'s attendance for ${formatDate(record.work_date)}? This cannot be undone.`,
      )
    ) {
      return;
    }
    deleteMutation.mutate(record.id, {
      onSuccess: () => toast.success("Attendance record removed."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Track daily attendance with late, early-leave, half-day and overtime metrics derived from assigned shift rules."
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              <Plus className="size-4" /> Record Attendance
            </button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="On-time / Present"
          value={summary.present}
          sub="In selected page results"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Late Arrivals"
          value={summary.late}
          sub={`${summary.early} early-leave records`}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Absent / Half Day"
          value={`${summary.absent} / ${summary.half}`}
          sub="Missing or partial workdays"
          icon={XCircle}
          tone="danger"
        />
        <StatCard
          label="Overtime"
          value={formatDuration(summary.overtime)}
          sub="Across listed records"
          icon={Timer}
          tone="info"
        />
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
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
          <Field label="Employee">
            <select
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All employees</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.full_name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as HrmAttendanceStatus | "");
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All statuses</option>
              {ATTENDANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setFrom(shiftDate(todayDhakaDate(), -7));
                setTo(todayDhakaDate());
                setEmployeeFilter("");
                setStatusFilter("");
                setPage(1);
              }}
              className="w-full cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {isError ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <ErrorBanner message={getApiErrorMessage(error, "Unable to load attendance.")} />
            <button
              type="button"
              onClick={() => refetch()}
              className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink hover:bg-nav"
            >
              Retry
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <p className="py-12 text-center text-xs text-muted">Loading attendance records...</p>
        ) : records.length === 0 ? (
          <EmptyState
            title="No attendance records found"
            description="Try widening the date range, or record attendance for an employee manually."
            icon={CalendarClock}
            action={
              canCreate ? (
                <button
                  type="button"
                  onClick={openCreate}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                >
                  <Plus className="size-4" /> Record Attendance
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-3">Shift</th>
                  <th className="px-4 py-2.5">Clock In</th>
                  <th className="px-4 py-2.5">Clock Out</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Late / Early</th>
                  <th className="px-4 py-2.5">Worked</th>
                  <th className="px-4 py-2.5">Overtime</th>
                  <th className="px-4 py-2.5">Source</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-nav/40">
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-ink">{r.employee_name}</p>
                      <p className="text-[11px] text-muted">{r.employee_code ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink whitespace-nowrap">
                      {formatDate(r.work_date)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{r.shift_name ?? "No shift"}</td>
                    <td className="px-4 py-3 text-xs text-ink whitespace-nowrap">
                      {formatTime(r.clock_in_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink whitespace-nowrap">
                      {r.clock_out_at ? formatTime(r.clock_out_at) : <span className="text-amber-700">Open</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(r.status)}>{humanize(r.status)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          (r.late_seconds ?? r.late_minutes * 60) > 0
                            ? "font-medium text-amber-700"
                            : "text-muted"
                        }
                      >
                        {formatExactDuration(r.late_seconds ?? r.late_minutes * 60)} late
                      </span>
                      <span className="mx-1 text-muted">/</span>
                      <span
                        className={
                          (r.early_leave_seconds ?? r.early_leave_minutes * 60) > 0
                            ? "font-medium text-amber-700"
                            : "text-muted"
                        }
                      >
                        {formatExactDuration(
                          r.early_leave_seconds ?? r.early_leave_minutes * 60,
                        )}{" "}
                        early
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink tabular-nums">
                      {formatExactDuration(r.worked_seconds ?? r.worked_minutes * 60)}
                    </td>
                    <td className="px-4 py-3 text-xs tabular-nums">
                      {(r.overtime_seconds ?? 0) > 0 || r.overtime_minutes > 0 ? (
                        <span className="font-medium text-emerald-700">
                          +{formatExactDuration(r.overtime_seconds ?? r.overtime_minutes * 60)}
                        </span>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={r.source === "self" ? "info" : "neutral"}>
                        {r.source === "self" ? "Self" : "Admin"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {canUpdate ? (
                          <button
                            type="button"
                            onClick={() => openEdit(r)}
                            title="Edit / correct record"
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/12 text-ink hover:bg-nav"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            disabled={deleteMutation.isPending}
                            title="Delete record"
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        ) : null}
                      </div>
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
            limitOptions={[10, 20, 50]}
            itemLabel="records"
          />
        ) : null}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Record Attendance"
        description="Metrics are computed automatically from the employee's scheduled shift and grace settings."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={createMutation.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createMutation.isPending ? "Saving..." : "Save Attendance"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Employee" required>
            <select
              value={form.employee_id}
              onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
              className={selectClass}
            >
              <option value="">Select employee</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.full_name} {e.employee_code ? `(${e.employee_code})` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Work date" required>
            <input
              type="date"
              value={form.work_date}
              onChange={(e) => setForm({ ...form, work_date: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Clock in" required>
            <input
              type="datetime-local"
              value={form.clock_in_at}
              onChange={(e) => setForm({ ...form, clock_in_at: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Clock out (optional)" hint="Leave empty for an open session.">
            <input
              type="datetime-local"
              value={form.clock_out_at}
              onChange={(e) => setForm({ ...form, clock_out_at: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Status override (optional)" hint="Leave auto to use computed status.">
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as HrmAttendanceStatus | "" })
              }
              className={selectClass}
            >
              <option value="">Auto-compute</option>
              {ATTENDANCE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Note (optional)" className="sm:col-span-2">
            <textarea
              rows={2}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className={inputClass}
              placeholder="Reason for manual entry or correction"
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={Boolean(editRecord)}
        onClose={() => setEditRecord(null)}
        title="Edit Attendance"
        description={
          editRecord
            ? `${editRecord.employee_name} · ${formatDate(editRecord.work_date)} · source ${editRecord.source}`
            : undefined
        }
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditRecord(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleEdit}
              disabled={updateMutation.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {updateMutation.isPending ? "Saving..." : "Save Correction"}
            </button>
          </>
        }
      >
        {editRecord ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Clock in" required>
                <input
                  type="datetime-local"
                  value={editForm.clock_in_at}
                  onChange={(e) => setEditForm({ ...editForm, clock_in_at: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Clock out">
                <input
                  type="datetime-local"
                  value={editForm.clock_out_at}
                  onChange={(e) => setEditForm({ ...editForm, clock_out_at: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label="Status">
                <select
                  value={editForm.status}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      status: e.target.value as HrmAttendanceStatus | "",
                    })
                  }
                  className={selectClass}
                >
                  {ATTENDANCE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {humanize(s)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Note" className="sm:col-span-2">
                <textarea
                  rows={2}
                  value={editForm.note}
                  onChange={(e) => setEditForm({ ...editForm, note: e.target.value })}
                  className={inputClass}
                />
              </Field>
            </div>
            <p className="rounded-lg bg-nav/60 px-4 py-2.5 text-[11px] text-muted">
              Original record: {formatDateTime(editRecord.clock_in_at)} →{" "}
              {editRecord.clock_out_at ? formatDateTime(editRecord.clock_out_at) : "open"} ·{" "}
              {humanize(editRecord.status)}
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default function AdminHrmAttendancePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_attendance">
      <AttendanceContent />
    </PermissionGate>
    </Suspense>
  );
}
