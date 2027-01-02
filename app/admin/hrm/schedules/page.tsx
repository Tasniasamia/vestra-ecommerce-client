"use client";

import { Suspense, useMemo, useState } from "react";
import {
  CalendarRange,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCancelSchedule,
  useCreateShift,
  useDeleteShift,
  useHrmEmployeeDirectory,
  useHrmSchedules,
  useHrmShifts,
  useUpdateSchedule,
  useUpdateShift,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatTime,
  shiftDate,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type {
  CreateShiftPayload,
  HrmSchedule,
  HrmScheduleStatus,
  HrmShift,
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
  inputClass,
  scheduleStatusLabel,
  selectClass,
  statusTone,
  Tabs,
} from "@/components/hrm/ui";

interface ShiftFormState {
  name: string;
  start_time: string;
  end_time: string;
  crosses_midnight: boolean;
  break_minutes: string;
  grace_late_minutes: string;
  grace_early_minutes: string;
  is_active: boolean;
}

const emptyShiftForm = (): ShiftFormState => ({
  name: "",
  start_time: "09:00",
  end_time: "18:00",
  crosses_midnight: false,
  break_minutes: "60",
  grace_late_minutes: "5",
  grace_early_minutes: "5",
  is_active: true,
});

function SchedulesContent() {
  const canCreate = useHrmCan("hrm_schedules", "create");
  const canUpdate = useHrmCan("hrm_schedules", "update");
  const canDelete = useHrmCan("hrm_schedules", "delete");

  const [tab, setTab] = useState("schedules");

  /* ------------------------------ Schedules ----------------------------- */
  const [from, setFrom] = useState(shiftDate(todayDhakaDate(), -7));
  const [to, setTo] = useState(shiftDate(todayDhakaDate(), 30));
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<HrmScheduleStatus | "">("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const scheduleFilters = useMemo(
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

  const { data, isLoading, isError, error, refetch } = useHrmSchedules(scheduleFilters);
  const { data: dirData } = useHrmEmployeeDirectory();
  const { data: shiftsData } = useHrmShifts();
  const employees = dirData?.employees ?? [];
  const shifts = shiftsData?.shifts ?? [];

  const updateSchedule = useUpdateSchedule();
  const cancelSchedule = useCancelSchedule();

  const schedules = data?.schedules ?? [];
  const pagination = data?.pagination;

  const [editSchedule, setEditSchedule] = useState<HrmSchedule | null>(null);
  const [editForm, setEditForm] = useState({ shift_id: "", work_date: "" });

  /* -------------------------------- Shifts ------------------------------ */
  const [shiftOpen, setShiftOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<HrmShift | null>(null);
  const [shiftForm, setShiftForm] = useState<ShiftFormState>(emptyShiftForm);
  const createShift = useCreateShift();
  const updateShift = useUpdateShift();
  const deleteShift = useDeleteShift();
  const [deleteShiftTarget, setDeleteShiftTarget] = useState<HrmShift | null>(null);

  const confirmDeleteShift = () => {
    if (!deleteShiftTarget) return;
    deleteShift.mutate(deleteShiftTarget.id, {
      onSuccess: (data) => {
        toast.success(
          data.result.mode === "deactivated"
            ? "Shift has historical or employee references, so it was deactivated instead of deleted and can no longer be assigned."
            : "Shift deleted successfully.",
        );
        setDeleteShiftTarget(null);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const openCreateShift = () => {
    setEditingShift(null);
    setShiftForm(emptyShiftForm());
    setShiftOpen(true);
  };

  const openEditShift = (shift: HrmShift) => {
    setEditingShift(shift);
    setShiftForm({
      name: shift.name,
      start_time: shift.start_time.slice(0, 5),
      end_time: shift.end_time.slice(0, 5),
      crosses_midnight: shift.crosses_midnight,
      break_minutes: String(shift.break_minutes),
      grace_late_minutes: String(shift.grace_late_minutes),
      grace_early_minutes: String(shift.grace_early_minutes),
      is_active: shift.is_active,
    });
    setShiftOpen(true);
  };

  const saveShift = () => {
    if (!shiftForm.name.trim()) {
      toast.error("Shift name is required.");
      return;
    }
    if (!shiftForm.start_time || !shiftForm.end_time) {
      toast.error("Start and end times are required.");
      return;
    }
    if (!shiftForm.crosses_midnight && shiftForm.end_time <= shiftForm.start_time) {
      toast.error("End time must be after start time, or enable crosses midnight.");
      return;
    }
    const payload: CreateShiftPayload = {
      name: shiftForm.name.trim(),
      start_time: shiftForm.start_time,
      end_time: shiftForm.end_time,
      crosses_midnight: shiftForm.crosses_midnight,
      break_minutes: Number(shiftForm.break_minutes || 0),
      grace_late_minutes: Number(shiftForm.grace_late_minutes || 0),
      grace_early_minutes: Number(shiftForm.grace_early_minutes || 0),
      is_active: shiftForm.is_active,
    };
    if (editingShift) {
      updateShift.mutate(
        { id: editingShift.id, payload },
        {
          onSuccess: () => {
            toast.success("Shift updated.");
            setShiftOpen(false);
          },
          onError: (err) => toast.error(getApiErrorMessage(err)),
        },
      );
    } else {
      createShift.mutate(payload, {
        onSuccess: () => {
          toast.success("Shift created.");
          setShiftOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      });
    }
  };

  const openEditSchedule = (schedule: HrmSchedule) => {
    setEditSchedule(schedule);
    setEditForm({
      shift_id: schedule.shift_id ?? "",
      work_date: schedule.work_date.slice(0, 10),
    });
  };

  const saveEditSchedule = () => {
    if (!editSchedule) return;
    updateSchedule.mutate(
      {
        id: editSchedule.id,
        payload: {
          ...(editForm.shift_id ? { shift_id: editForm.shift_id } : {}),
          ...(editForm.work_date ? { work_date: editForm.work_date } : {}),
        },
      },
      {
        onSuccess: () => {
          toast.success("Schedule updated.");
          setEditSchedule(null);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleCancelSchedule = (schedule: HrmSchedule) => {
    if (!window.confirm(`Cancel ${schedule.employee_name}'s ${formatDate(schedule.work_date)} shift?`)) return;
    cancelSchedule.mutate(schedule.id, {
      onSuccess: () => toast.success("Schedule cancelled."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Shifts & Recorded Schedules"
        description="Define shift templates and review recorded schedules. Completed days are recorded automatically after day end from recurring work patterns; confirmed shift exchanges add only their exchanged-date assignment."
        actions={
          tab === "shifts" && canCreate ? (
            <button
              type="button"
              onClick={openCreateShift}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              <Plus className="size-4" /> Add Shift
            </button>
          ) : null
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "schedules", label: "Recorded Schedules", count: pagination?.total },
          { id: "shifts", label: "Shift Templates", count: shifts.length },
        ]}
      />

      {tab === "schedules" ? (
        <Card>
          <div className="mb-4 rounded-lg border border-ink/8 bg-nav/40 px-3.5 py-2.5 text-[11px] text-muted">
            This view lists recorded schedules only: completed past dates generated by the daily
            day-end job and confirmed exchange assignments for their exchanged date. Recurring
            future patterns are calculated dynamically when needed and are not pre-generated rows.
          </div>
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
                  setStatusFilter(e.target.value as HrmScheduleStatus | "");
                  setPage(1);
                }}
                className={selectClass}
              >
                <option value="">All statuses</option>
                <option value="worked">Worked</option>
                <option value="attempt">Attempt</option>
                <option value="absent">Absent</option>
                <option value="assigned">Confirmed exchange / legacy</option>
                <option value="completed">Completed (historical)</option>
                <option value="swapped">Swapped (historical)</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </Field>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setFrom(shiftDate(todayDhakaDate(), -7));
                  setTo(shiftDate(todayDhakaDate(), 30));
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
              <ErrorBanner message={getApiErrorMessage(error, "Unable to load schedules.")} />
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
            <p className="py-12 text-center text-xs text-muted">Loading schedules...</p>
          ) : schedules.length === 0 ? (
            <EmptyState
              title="No recorded schedules found"
              description="Adjust the date range or filters. Records are created automatically after each day ends and when a shift exchange is approved, so there is no manual future schedule generation."
              icon={CalendarRange}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Employee</th>
                    <th className="px-4 py-2.5">Work Date</th>
                    <th className="px-4 py-2.5">Shift</th>
                    <th className="px-4 py-2.5">Window</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {schedules.map((s) => {
                    const breakMinutes = s.break_minutes ?? s.shift_break_minutes ?? 0;
                    const crossesMidnight =
                      s.crosses_midnight ?? s.shift_crosses_midnight ?? false;
                    const isExchange = Boolean(s.shift_exchange_request_id);
                    const isEditableLegacy = s.status === "assigned" && !isExchange;
                    return (
                      <tr key={s.id} className="hover:bg-nav/40">
                        <td className="px-4 py-3">
                          <p className="font-medium text-ink">{s.employee_name}</p>
                          <p className="text-xs text-muted">{s.employee_code ?? "—"}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-ink whitespace-nowrap">
                          {formatDate(s.work_date)}
                          {isExchange ? (
                            <p className="mt-0.5 text-[10px] text-blue-700">Shift exchange</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-xs font-medium text-ink">{s.shift_name}</p>
                          <p className="text-[11px] text-muted">
                            Break {breakMinutes}m · Grace {s.grace_late_minutes}m /{" "}
                            {s.grace_early_minutes}m
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                          {formatTime(s.scheduled_start)} – {formatTime(s.scheduled_end)}
                          {crossesMidnight ? " (+1d)" : ""}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={statusTone(s.status)}>
                              {scheduleStatusLabel(s.status, isExchange)}
                            </Badge>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {canUpdate && isEditableLegacy ? (
                              <button
                                type="button"
                                onClick={() => openEditSchedule(s)}
                                title="Edit legacy assignment"
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/12 text-ink hover:bg-nav"
                              >
                                <Pencil className="size-3.5" />
                              </button>
                            ) : null}
                            {canDelete && isEditableLegacy ? (
                              <button
                                type="button"
                                onClick={() => handleCancelSchedule(s)}
                                disabled={cancelSchedule.isPending}
                                title="Cancel legacy assignment"
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            ) : null}
                            {isExchange ? (
                              <span className="text-[10px] whitespace-nowrap text-muted">
                                Managed by exchange workflow
                              </span>
                            ) : !isEditableLegacy ? (
                              <span className="text-[11px] text-muted">—</span>
                            ) : null}
                          </div>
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
              onLimitChange={(l) => {
                setLimit(l);
                setPage(1);
              }}
              limitOptions={[10, 20, 50]}
              itemLabel="schedules"
            />
          ) : null}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shifts.length === 0 ? (
            <div className="md:col-span-2 xl:col-span-3">
              <Card>
                <EmptyState
                  title="No shift templates yet"
                  description="Default Part-time, Full-time and Night shifts are seeded automatically when this list is empty. You can also create custom shifts with their own break and grace periods."
                  icon={Clock}
                  action={
                    canCreate ? (
                      <button
                        type="button"
                        onClick={openCreateShift}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                      >
                        <Plus className="size-4" /> Add Shift
                      </button>
                    ) : undefined
                  }
                />
              </Card>
            </div>
          ) : (
            shifts.map((shift) => (
              <Card key={shift.id} className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-nav text-ink">
                      <Clock className="size-5" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ink">{shift.name}</h3>
                      <p className="mt-0.5 text-xs text-muted">
                        {formatTime(shift.start_time)} – {formatTime(shift.end_time)}
                        {shift.crosses_midnight ? " (+1 day)" : ""}
                      </p>
                    </div>
                  </div>
                  <Badge tone={shift.is_active ? "success" : "neutral"}>
                    {shift.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-lg bg-nav/50 p-3 text-center text-xs">
                  <div>
                    <dt className="text-[10px] text-muted uppercase">Break</dt>
                    <dd className="mt-1 font-semibold text-ink">{shift.break_minutes}m</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-muted uppercase">Late grace</dt>
                    <dd className="mt-1 font-semibold text-ink">{shift.grace_late_minutes}m</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] text-muted uppercase">Early grace</dt>
                    <dd className="mt-1 font-semibold text-ink">{shift.grace_early_minutes}m</dd>
                  </div>
                </dl>
                {canUpdate || canDelete ? (
                  <div className="mt-4 flex items-center gap-2">
                    {canUpdate ? (
                      <button
                        type="button"
                        onClick={() => openEditShift(shift)}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-ink/15 px-3 py-2 text-xs font-medium text-ink hover:bg-nav"
                      >
                        <Pencil className="size-3.5" /> Edit Shift
                      </button>
                    ) : null}
                    {canDelete ? (
                      <button
                        type="button"
                        onClick={() => setDeleteShiftTarget(shift)}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-100"
                      >
                        <Trash2 className="size-3.5" /> Delete
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            ))
          )}
        </div>
      )}

      {/* Edit schedule modal */}
      <Modal
        open={Boolean(editSchedule)}
        onClose={() => setEditSchedule(null)}
        title="Edit Schedule"
        description={
          editSchedule
            ? `${editSchedule.employee_name} · ${formatDate(editSchedule.work_date)}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditSchedule(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveEditSchedule}
              disabled={updateSchedule.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {updateSchedule.isPending ? "Saving..." : "Save"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <Field label="Shift">
            <select
              value={editForm.shift_id}
              onChange={(e) => setEditForm({ ...editForm, shift_id: e.target.value })}
              className={selectClass}
            >
              <option value="">Keep current shift</option>
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Work date">
            <input
              type="date"
              value={editForm.work_date}
              onChange={(e) => setEditForm({ ...editForm, work_date: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
      </Modal>

      {/* Delete shift confirmation modal */}
      <Modal
        open={Boolean(deleteShiftTarget)}
        onClose={() => setDeleteShiftTarget(null)}
        title="Delete Shift"
        description={
          deleteShiftTarget
            ? `Delete "${deleteShiftTarget.name}"?`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteShiftTarget(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteShift}
              disabled={deleteShift.isPending}
              className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleteShift.isPending ? "Checking references..." : "Delete Shift"}
            </button>
          </>
        }
      >
        <div className="space-y-2 text-xs text-muted">
          <p>
            Before deleting, the server checks whether this shift is referenced by any historical
            schedule or assigned to an employee.
          </p>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
            If it has any historical or employee references, it will be safely deactivated
            instead (hidden from new assignments while preserving past records). Otherwise it
            will be permanently removed.
          </p>
        </div>
      </Modal>

      {/* Shift modal */}
      <Modal
        open={shiftOpen}
        onClose={() => setShiftOpen(false)}
        title={editingShift ? "Edit Shift" : "Add Shift"}
        description="Configure timing rules used for attendance status, late penalties and overtime."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShiftOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveShift}
              disabled={createShift.isPending || updateShift.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createShift.isPending || updateShift.isPending
                ? "Saving..."
                : editingShift
                  ? "Save Changes"
                  : "Create Shift"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Shift name" required className="sm:col-span-2">
            <input
              value={shiftForm.name}
              onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })}
              className={inputClass}
              placeholder="e.g. Morning Shift"
            />
          </Field>
          <Field label="Start time" required>
            <input
              type="time"
              value={shiftForm.start_time}
              onChange={(e) => setShiftForm({ ...shiftForm, start_time: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="End time" required>
            <input
              type="time"
              value={shiftForm.end_time}
              onChange={(e) => setShiftForm({ ...shiftForm, end_time: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Break minutes">
            <input
              type="number"
              min="0"
              max="720"
              value={shiftForm.break_minutes}
              onChange={(e) => setShiftForm({ ...shiftForm, break_minutes: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Late grace (minutes)">
            <input
              type="number"
              min="0"
              max="240"
              value={shiftForm.grace_late_minutes}
              onChange={(e) => setShiftForm({ ...shiftForm, grace_late_minutes: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Early leave grace (minutes)">
            <input
              type="number"
              min="0"
              max="240"
              value={shiftForm.grace_early_minutes}
              onChange={(e) => setShiftForm({ ...shiftForm, grace_early_minutes: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={shiftForm.crosses_midnight}
                onChange={(e) =>
                  setShiftForm({ ...shiftForm, crosses_midnight: e.target.checked })
                }
                className="size-3.5 cursor-pointer accent-ink"
              />
              Crosses midnight (ends next day)
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={shiftForm.is_active}
                onChange={(e) => setShiftForm({ ...shiftForm, is_active: e.target.checked })}
                className="size-3.5 cursor-pointer accent-ink"
              />
              Active for scheduling
            </label>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminHrmSchedulesPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_schedules">
      <SchedulesContent />
    </PermissionGate>
    </Suspense>
  );
}
