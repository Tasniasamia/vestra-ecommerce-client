"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CalendarOff,
  CalendarPlus,
  Check,
  Pencil,
  Plus,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  useAdjustLeaveBalance,
  useCancelHrmLeaveRequest,
  useCreateAdminLeaveRequest,
  useCreateHoliday,
  useCreateLeaveType,
  useCreateSpecialWorkingDay,
  useDeleteHoliday,
  useDeleteSpecialWorkingDay,
  useHrmEmployeeDirectory,
  useHrmDepartments,
  useHrmHolidays,
  useHrmLeaveBalances,
  useHrmLeaveRequests,
  useHrmLeaveTypes,
  useHrmSpecialWorkingDays,
  useReviewLeaveRequest,
  useUpdateHoliday,
  useUpdateLeaveType,
  useUpdateSpecialWorkingDay,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  currentYear,
  formatDate,
  formatDays,
  humanize,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type {
  HrmHoliday,
  HrmLeaveRequest,
  HrmLeaveStatus,
  HrmLeaveType,
  SpecialWorkingDay,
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
  ProgressBar,
  inputClass,
  selectClass,
  statusTone,
  Tabs,
} from "@/components/hrm/ui";

const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => currentYear() - 1 + i);

function LeaveContent() {
  const canCreate = useHrmCan("hrm_leave", "create");
  const canUpdate = useHrmCan("hrm_leave", "update");
  const canDelete = useHrmCan("hrm_leave", "delete");

  const [tab, setTab] = useState("requests");

  const { data: dirData } = useHrmEmployeeDirectory();
  const employees = dirData?.employees ?? [];

  const { data: typesData } = useHrmLeaveTypes();
  const leaveTypes = typesData?.leave_types ?? [];

  /* ------------------------------ Requests ------------------------------ */
  const [reqPage, setReqPage] = useState(1);
  const [reqLimit, setReqLimit] = useState(10);
  const { data: deptData } = useHrmDepartments();
  const departments = deptData?.departments ?? [];
  const [reqStatus, setReqStatus] = useState<HrmLeaveStatus | "">("");
  const [reqEmployee, setReqEmployee] = useState("");
  const [reqDepartment, setReqDepartment] = useState("");
  const [reqSearchInput, setReqSearchInput] = useState("");
  const [reqSearch, setReqSearch] = useState("");
  const [reqFrom, setReqFrom] = useState("");
  const [reqTo, setReqTo] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setReqSearch(reqSearchInput.trim());
      setReqPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [reqSearchInput]);

  const reqFilters = useMemo(
    () => ({
      page: reqPage,
      limit: reqLimit,
      ...(reqStatus ? { status: reqStatus } : {}),
      ...(reqEmployee ? { employee_id: reqEmployee } : {}),
      ...(reqDepartment ? { department: reqDepartment } : {}),
      ...(reqSearch ? { search: reqSearch } : {}),
      ...(reqFrom ? { from: reqFrom } : {}),
      ...(reqTo ? { to: reqTo } : {}),
    }),
    [
      reqPage,
      reqLimit,
      reqStatus,
      reqEmployee,
      reqDepartment,
      reqSearch,
      reqFrom,
      reqTo,
    ],
  );
  const {
    data: reqData,
    isLoading: reqLoading,
    isError: reqError,
    error: reqErrorObj,
    refetch: refetchReqs,
  } = useHrmLeaveRequests(reqFilters);
  const requests = reqData?.requests ?? [];
  const reqPagination = reqData?.pagination;

  const reviewMutation = useReviewLeaveRequest();
  const cancelMutation = useCancelHrmLeaveRequest();
  const createAdminLeave = useCreateAdminLeaveRequest();

  const [reviewTarget, setReviewTarget] = useState<{
    request: HrmLeaveRequest;
    decision: "approve" | "reject";
  } | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    employee_id: "",
    leave_type_id: "",
    start_date: todayDhakaDate(),
    end_date: todayDhakaDate(),
    is_partial_day: false,
    partial_hours: "",
    reason: "",
    attachment_url: "",
  });

  const openReview = (request: HrmLeaveRequest, decision: "approve" | "reject") => {
    setReviewTarget({ request, decision });
    setReviewNote("");
  };

  const submitReview = () => {
    if (!reviewTarget) return;
    reviewMutation.mutate(
      {
        id: reviewTarget.request.id,
        decision: reviewTarget.decision,
        decision_note: reviewNote.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(
            reviewTarget.decision === "approve"
              ? "Leave request approved. Leave balance updated."
              : "Leave request rejected.",
          );
          setReviewTarget(null);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleCancelRequest = (request: HrmLeaveRequest) => {
    const reason = window.prompt(
      `Cancel ${request.employee_name}'s ${request.leave_type_name} request? Optional reason:`,
      "",
    );
    if (reason === null) return;
    cancelMutation.mutate(
      { id: request.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => toast.success("Leave request cancelled."),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const openCreateLeave = () => {
    setCreateForm({
      employee_id: employees[0]?.id ?? "",
      leave_type_id: leaveTypes.find((t) => t.is_active)?.id ?? "",
      start_date: todayDhakaDate(),
      end_date: todayDhakaDate(),
      is_partial_day: false,
      partial_hours: "",
      reason: "",
      attachment_url: "",
    });
    setCreateOpen(true);
  };

  const submitCreateLeave = () => {
    if (!createForm.employee_id || !createForm.leave_type_id) {
      toast.error("Employee and leave type are required.");
      return;
    }
    if (!createForm.start_date) {
      toast.error("Choose the leave date.");
      return;
    }
    if (createForm.is_partial_day) {
      const hours = Number(createForm.partial_hours);
      if (
        !createForm.partial_hours.trim() ||
        !Number.isFinite(hours) ||
        hours <= 0 ||
        hours > 8
      ) {
        toast.error("Enter partial hours greater than 0 and up to the 8-hour workday.");
        return;
      }
    } else if (!createForm.end_date || createForm.end_date < createForm.start_date) {
      toast.error("Enter a valid date range.");
      return;
    }
    if (createForm.reason.trim().length < 3) {
      toast.error("Please provide a reason (at least 3 characters).");
      return;
    }
    createAdminLeave.mutate(
      {
        employee_id: createForm.employee_id,
        leave_type_id: createForm.leave_type_id,
        start_date: createForm.start_date,
        end_date: createForm.is_partial_day ? createForm.start_date : createForm.end_date,
        is_partial_day: createForm.is_partial_day,
        ...(createForm.is_partial_day ? { partial_hours: Number(createForm.partial_hours) } : {}),
        reason: createForm.reason.trim(),
        ...(createForm.attachment_url.trim()
          ? { attachment_url: createForm.attachment_url.trim() }
          : {}),
      },
      {
        onSuccess: () => {
          toast.success("Leave request created on behalf of employee.");
          setCreateOpen(false);
          setTab("requests");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  /* ------------------------------ Balances ------------------------------ */
  const [balEmployee, setBalEmployee] = useState("");
  const [balYear, setBalYear] = useState(currentYear());
  const {
    data: balData,
    isLoading: balLoading,
    isError: balError,
    error: balErrorObj,
    refetch: refetchBalances,
  } = useHrmLeaveBalances(balEmployee || undefined, balYear);
  const balances = balData?.balances ?? [];
  const adjustMutation = useAdjustLeaveBalance();

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    leave_type_id: "",
    days: "",
    note: "",
  });

  const openAdjust = (leaveTypeId?: string) => {
    if (!balEmployee) {
      toast.error("Select an employee first.");
      return;
    }
    setAdjustForm({
      leave_type_id: leaveTypeId ?? leaveTypes.find((t) => t.is_active)?.id ?? "",
      days: "",
      note: "",
    });
    setAdjustOpen(true);
  };

  const submitAdjust = () => {
    if (!balEmployee || !adjustForm.leave_type_id) {
      toast.error("Employee and leave type are required.");
      return;
    }
    const days = Number(adjustForm.days);
    if (!Number.isFinite(days) || days === 0) {
      toast.error("Enter a non-zero adjustment (positive adds, negative deducts).");
      return;
    }
    if (adjustForm.note.trim().length < 2) {
      toast.error("A short note is required for balance adjustments.");
      return;
    }
    adjustMutation.mutate(
      {
        employee_id: balEmployee,
        leave_type_id: adjustForm.leave_type_id,
        year: balYear,
        days,
        note: adjustForm.note.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Leave balance adjusted.");
          setAdjustOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  /* ----------------------------- Leave types ---------------------------- */
  const createLeaveType = useCreateLeaveType();
  const updateLeaveType = useUpdateLeaveType();
  const [typeOpen, setTypeOpen] = useState(false);
  const [editingType, setEditingType] = useState<HrmLeaveType | null>(null);
  const [typeForm, setTypeForm] = useState({
    code: "",
    name: "",
    is_paid: true,
    annual_quota_days: "0",
    is_active: true,
  });

  const openCreateType = () => {
    setEditingType(null);
    setTypeForm({ code: "", name: "", is_paid: true, annual_quota_days: "12", is_active: true });
    setTypeOpen(true);
  };

  const openEditType = (t: HrmLeaveType) => {
    setEditingType(t);
    setTypeForm({
      code: t.code,
      name: t.name,
      is_paid: t.is_paid,
      annual_quota_days: String(t.annual_quota_days ?? 0),
      is_active: t.is_active,
    });
    setTypeOpen(true);
  };

  const submitType = () => {
    if (!typeForm.name.trim()) {
      toast.error("Leave type name is required.");
      return;
    }
    if (!editingType && !/^[a-z0-9_-]{2,40}$/.test(typeForm.code.trim())) {
      toast.error("Code must be 2–40 lowercase letters, numbers, dashes or underscores.");
      return;
    }
    const quota = Number(typeForm.annual_quota_days || 0);
    if (!Number.isFinite(quota) || quota < 0) {
      toast.error("Enter a valid annual quota.");
      return;
    }
    if (editingType) {
      updateLeaveType.mutate(
        {
          id: editingType.id,
          payload: {
            name: typeForm.name.trim(),
            is_paid: typeForm.is_paid,
            annual_quota_days: quota,
            is_active: typeForm.is_active,
          },
        },
        {
          onSuccess: () => {
            toast.success("Leave type updated.");
            setTypeOpen(false);
          },
          onError: (err) => toast.error(getApiErrorMessage(err)),
        },
      );
    } else {
      createLeaveType.mutate(
        {
          code: typeForm.code.trim().toLowerCase(),
          name: typeForm.name.trim(),
          is_paid: typeForm.is_paid,
          annual_quota_days: quota,
          is_active: typeForm.is_active,
        },
        {
          onSuccess: () => {
            toast.success("Leave type created.");
            setTypeOpen(false);
          },
          onError: (err) => toast.error(getApiErrorMessage(err)),
        },
      );
    }
  };

  /* ------------------------------ Holidays ------------------------------ */
  const [holidayYear, setHolidayYear] = useState(currentYear());
  const {
    data: holData,
    isLoading: holLoading,
    isError: holError,
    error: holErrorObj,
    refetch: refetchHolidays,
  } = useHrmHolidays({ year: holidayYear });
  const holidays = holData?.holidays ?? [];
  const createHoliday = useCreateHoliday();
  const updateHoliday = useUpdateHoliday();
  const deleteHoliday = useDeleteHoliday();

  const [holidayOpen, setHolidayOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<HrmHoliday | null>(null);
  const [holidayForm, setHolidayForm] = useState({
    holiday_date: todayDhakaDate(),
    name: "",
    is_paid: true,
    note: "",
  });

  const openCreateHoliday = () => {
    setEditingHoliday(null);
    setHolidayForm({ holiday_date: todayDhakaDate(), name: "", is_paid: true, note: "" });
    setHolidayOpen(true);
  };

  const openEditHoliday = (h: HrmHoliday) => {
    setEditingHoliday(h);
    setHolidayForm({
      holiday_date: h.holiday_date.slice(0, 10),
      name: h.name,
      is_paid: h.is_paid,
      note: h.note ?? "",
    });
    setHolidayOpen(true);
  };

  const submitHoliday = () => {
    if (!holidayForm.name.trim() || !holidayForm.holiday_date) {
      toast.error("Holiday name and date are required.");
      return;
    }
    const payload = {
      holiday_date: holidayForm.holiday_date,
      name: holidayForm.name.trim(),
      is_paid: holidayForm.is_paid,
      note: holidayForm.note.trim() || null,
    };
    if (editingHoliday) {
      updateHoliday.mutate(
        { id: editingHoliday.id, payload },
        {
          onSuccess: () => {
            toast.success("Holiday updated.");
            setHolidayOpen(false);
          },
          onError: (err) => toast.error(getApiErrorMessage(err)),
        },
      );
    } else {
      createHoliday.mutate(payload, {
        onSuccess: () => {
          toast.success("Holiday added.");
          setHolidayOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      });
    }
  };

  const handleDeleteHoliday = (h: HrmHoliday) => {
    if (!window.confirm(`Delete holiday "${h.name}" on ${formatDate(h.holiday_date)}?`)) return;
    deleteHoliday.mutate(h.id, {
      onSuccess: () => toast.success("Holiday removed."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  /* --------------------------- Special working days --------------------- */
  const {
    data: specialData,
    isLoading: specialLoading,
    isError: specialError,
    error: specialErrorObj,
    refetch: refetchSpecial,
  } = useHrmSpecialWorkingDays({ year: holidayYear });
  const specialDays = specialData?.days ?? [];
  const createSpecial = useCreateSpecialWorkingDay();
  const updateSpecial = useUpdateSpecialWorkingDay();
  const deleteSpecial = useDeleteSpecialWorkingDay();

  const [specialOpen, setSpecialOpen] = useState(false);
  const [editingSpecial, setEditingSpecial] = useState<SpecialWorkingDay | null>(null);
  const [specialForm, setSpecialForm] = useState({
    work_date: todayDhakaDate(),
    name: "",
    note: "",
  });

  const openCreateSpecial = () => {
    setEditingSpecial(null);
    setSpecialForm({ work_date: todayDhakaDate(), name: "", note: "" });
    setSpecialOpen(true);
  };

  const openEditSpecial = (day: SpecialWorkingDay) => {
    setEditingSpecial(day);
    setSpecialForm({
      work_date: day.work_date.slice(0, 10),
      name: day.name,
      note: day.note ?? "",
    });
    setSpecialOpen(true);
  };

  const submitSpecial = () => {
    if (!specialForm.name.trim() || !specialForm.work_date) {
      toast.error("Name and date are required.");
      return;
    }
    const payload = {
      work_date: specialForm.work_date,
      name: specialForm.name.trim(),
      note: specialForm.note.trim() || null,
    };
    if (editingSpecial) {
      updateSpecial.mutate(
        { id: editingSpecial.id, payload },
        {
          onSuccess: () => {
            toast.success("Special working day updated.");
            setSpecialOpen(false);
          },
          onError: (err) => toast.error(getApiErrorMessage(err)),
        },
      );
    } else {
      createSpecial.mutate(payload, {
        onSuccess: () => {
          toast.success("Special working day added.");
          setSpecialOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      });
    }
  };

  const handleDeleteSpecial = (day: SpecialWorkingDay) => {
    if (
      !window.confirm(
        `Delete special working day "${day.name}" on ${formatDate(day.work_date)}?`,
      )
    )
      return;
    deleteSpecial.mutate(day.id, {
      onSuccess: () => toast.success("Special working day removed."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Leave & Holidays"
        description="Review leave requests, maintain annual balances, define leave types and manage public/company holidays used by payroll."
        actions={
          <>
            {tab === "requests" && canCreate ? (
              <button
                type="button"
                onClick={openCreateLeave}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
              >
                <CalendarPlus className="size-4" /> New Leave Request
              </button>
            ) : null}
            {tab === "types" && canCreate ? (
              <button
                type="button"
                onClick={openCreateType}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
              >
                <Plus className="size-4" /> Add Leave Type
              </button>
            ) : null}
            {tab === "holidays" && canCreate ? (
              <button
                type="button"
                onClick={openCreateHoliday}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
              >
                <Plus className="size-4" /> Add Holiday
              </button>
            ) : null}
            {tab === "special-days" && canCreate ? (
              <button
                type="button"
                onClick={openCreateSpecial}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
              >
                <Plus className="size-4" /> Add Special Working Day
              </button>
            ) : null}
          </>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "requests", label: "Leave Requests", count: reqPagination?.total },
          { id: "balances", label: "Balances" },
          { id: "types", label: "Leave Types", count: leaveTypes.length },
          { id: "holidays", label: "Holidays", count: holidays.length },
          { id: "special-days", label: "Special Working Days", count: specialDays.length },
        ]}
      />

      {tab === "requests" ? (
        <Card>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <Field label="Status">
              <select
                value={reqStatus}
                onChange={(e) => {
                  setReqStatus(e.target.value as HrmLeaveStatus | "");
                  setReqPage(1);
                }}
                className={selectClass}
              >
                <option value="">All statuses</option>
                {(["pending", "approved", "rejected", "cancelled"] as const).map((s) => (
                  <option key={s} value={s}>
                    {humanize(s)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Search" hint="Employee name, code, email, leave type or reason">
              <input
                type="search"
                value={reqSearchInput}
                onChange={(e) => setReqSearchInput(e.target.value)}
                placeholder="Search leave requests..."
                className={inputClass}
              />
            </Field>
            <Field label="Employee">
              <select
                value={reqEmployee}
                onChange={(e) => {
                  setReqEmployee(e.target.value);
                  setReqPage(1);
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
            <Field label="Department">
              <select
                value={reqDepartment}
                onChange={(e) => {
                  setReqDepartment(e.target.value);
                  setReqPage(1);
                }}
                className={selectClass}
              >
                <option value="">All departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="From">
              <input
                type="date"
                value={reqFrom}
                onChange={(e) => {
                  setReqFrom(e.target.value);
                  setReqPage(1);
                }}
                className={inputClass}
              />
            </Field>
            <Field label="To">
              <input
                type="date"
                value={reqTo}
                onChange={(e) => {
                  setReqTo(e.target.value);
                  setReqPage(1);
                }}
                className={inputClass}
              />
            </Field>
            <div className="flex items-end lg:col-span-2">
              <button
                type="button"
                onClick={() => {
                  setReqStatus("");
                  setReqEmployee("");
                  setReqDepartment("");
                  setReqSearchInput("");
                  setReqSearch("");
                  setReqFrom("");
                  setReqTo("");
                  setReqPage(1);
                }}
                className="w-full cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-nav"
              >
                Reset Filters
              </button>
            </div>
          </div>

          {reqError ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <ErrorBanner message={getApiErrorMessage(reqErrorObj, "Unable to load leave requests.")} />
              <button
                type="button"
                onClick={() => refetchReqs()}
                className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
              >
                Retry
              </button>
            </div>
          ) : null}

          {reqLoading ? (
            <p className="py-12 text-center text-xs text-muted">Loading leave requests...</p>
          ) : requests.length === 0 ? (
            <EmptyState
              title="No leave requests found"
              description="Requests submitted by employees will appear here for review."
              icon={CalendarOff}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Employee</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Period</th>
                    <th className="px-4 py-2.5 text-right">Days</th>
                    <th className="px-4 py-2.5">Reason</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {requests.map((r) => (
                    <tr key={r.id} className="hover:bg-nav/40">
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-ink">{r.employee_name}</p>
                        <p className="text-[11px] text-muted">
                          {r.employee_code ?? "—"}
                          {r.employee_department ? ` · ${r.employee_department}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-ink">{r.leave_type_name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <Badge tone={r.is_paid ? "success" : "warning"}>
                            {r.is_paid ? "Paid" : "Unpaid"}
                          </Badge>
                          {r.is_partial_day ? (
                            <Badge tone="info">{Number(r.partial_hours ?? 0)}h partial</Badge>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink whitespace-nowrap">
                        {r.start_date === r.end_date
                          ? formatDate(r.start_date)
                          : `${formatDate(r.start_date)} → ${formatDate(r.end_date)}`}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold text-ink tabular-nums">
                        {formatDays(r.total_days)}
                      </td>
                      <td className="max-w-[200px] px-4 py-3">
                        <p className="line-clamp-2 text-xs text-muted" title={r.reason}>
                          {r.reason}
                        </p>
                        {r.attachment_url ? (
                          <a
                            href={r.attachment_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-0.5 inline-block text-[11px] font-medium text-ink underline"
                          >
                            Attachment
                          </a>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone(r.status)}>{humanize(r.status)}</Badge>
                        {r.decision_note ? (
                          <p
                            className="mt-1 max-w-[160px] truncate text-[10px] text-muted"
                            title={r.decision_note}
                          >
                            {r.decision_note}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {r.status === "pending" && canUpdate ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openReview(r, "approve")}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                              >
                                <Check className="size-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => openReview(r, "reject")}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-600 hover:bg-red-100"
                              >
                                <X className="size-3.5" /> Reject
                              </button>
                            </>
                          ) : null}
                          {(r.status === "pending" || r.status === "approved") && canUpdate ? (
                            <button
                              type="button"
                              onClick={() => handleCancelRequest(r)}
                              disabled={cancelMutation.isPending}
                              className="inline-flex cursor-pointer items-center rounded-md border border-ink/15 px-2.5 py-1.5 text-[11px] font-medium text-ink hover:bg-nav disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          ) : null}
                          {r.status === "approved" && r.reviewed_at ? (
                            <span className="text-[10px] whitespace-nowrap text-muted">
                              {r.reviewer_name ? `${r.reviewer_name} · ` : ""}
                              {formatDate(r.reviewed_at)}
                            </span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reqPagination ? (
            <Pagination
              page={reqPagination.page}
              totalPages={reqPagination.totalPages}
              total={reqPagination.total}
              limit={reqLimit}
              onPageChange={setReqPage}
              onLimitChange={(l) => {
                setReqLimit(l);
                setReqPage(1);
              }}
              limitOptions={[10, 20, 50]}
              itemLabel="requests"
            />
          ) : null}
        </Card>
      ) : null}

      {tab === "balances" ? (
        <Card
          title="Annual Leave Balances"
          description="Balances are computed from the leave ledger: allocations, adjustments, usage and cancellations."
          actions={
            canUpdate && balEmployee ? (
              <button
                type="button"
                onClick={() => openAdjust()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
              >
                <Scale className="size-4" /> Adjust Balance
              </button>
            ) : null
          }
        >
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Employee">
              <select
                value={balEmployee}
                onChange={(e) => setBalEmployee(e.target.value)}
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
            <Field label="Leave year">
              <select
                value={balYear}
                onChange={(e) => setBalYear(Number(e.target.value))}
                className={selectClass}
              >
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {!balEmployee ? (
            <EmptyState
              title="Select an employee"
              description="Choose an employee and year to inspect their leave balances."
              icon={Scale}
            />
          ) : balLoading ? (
            <p className="py-10 text-center text-xs text-muted">Loading balances...</p>
          ) : balError ? (
            <div className="space-y-3">
              <ErrorBanner message={getApiErrorMessage(balErrorObj, "Unable to load balances.")} />
              <button
                type="button"
                onClick={() => refetchBalances()}
                className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
              >
                Retry
              </button>
            </div>
          ) : balances.length === 0 ? (
            <EmptyState
              title="No leave types configured"
              description="Create leave types first so balances can be allocated."
              icon={CalendarOff}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {balances.map((b) => {
                const used = Math.max(0, b.balance_days);
                const total = Math.max(1, b.annual_quota_days);
                return (
                  <div key={b.leave_type_id} className="rounded-lg border border-ink/8 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-ink">{b.name}</p>
                        <p className="text-[11px] text-muted uppercase">{b.code}</p>
                      </div>
                      <Badge tone={b.is_paid ? "success" : "warning"}>
                        {b.is_paid ? "Paid" : "Unpaid"}
                      </Badge>
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-md bg-nav/60 py-2">
                        <p className="text-[10px] text-muted uppercase">Quota</p>
                        <p className="mt-0.5 text-sm font-semibold text-ink tabular-nums">
                          {formatDays(b.annual_quota_days)}
                        </p>
                      </div>
                      <div className="rounded-md bg-nav/60 py-2">
                        <p className="text-[10px] text-muted uppercase">Pending</p>
                        <p className="mt-0.5 text-sm font-semibold text-amber-700 tabular-nums">
                          {formatDays(b.pending_days)}
                        </p>
                      </div>
                      <div className="rounded-md bg-nav/60 py-2">
                        <p className="text-[10px] text-muted uppercase">Available</p>
                        <p
                          className={`mt-0.5 text-sm font-semibold tabular-nums ${
                            b.available_days < 0 ? "text-red-600" : "text-emerald-700"
                          }`}
                        >
                          {formatDays(b.available_days)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <ProgressBar
                        value={Math.min(used, total)}
                        max={total}
                        tone={b.available_days < 0 ? "red" : "ink"}
                      />
                      <p className="mt-1.5 text-[11px] text-muted">
                        Used {formatDays(b.balance_days)} of {formatDays(b.annual_quota_days)} days
                      </p>
                    </div>
                    {canUpdate ? (
                      <button
                        type="button"
                        onClick={() => openAdjust(b.leave_type_id)}
                        className="mt-3 w-full cursor-pointer rounded-md border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink hover:bg-nav"
                      >
                        Adjust {b.name}
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : null}

      {tab === "types" ? (
        <Card title="Leave Types" description="Annual quotas and paid/unpaid rules used for balance allocation and payroll.">
          {leaveTypes.length === 0 ? (
            <EmptyState
              title="No leave types yet"
              description="Create types like Annual Leave, Sick Leave or Unpaid Leave."
              icon={CalendarOff}
              action={
                canCreate ? (
                  <button
                    type="button"
                    onClick={openCreateType}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                  >
                    <Plus className="size-4" /> Add Leave Type
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Code</th>
                    <th className="px-4 py-2.5">Paid</th>
                    <th className="px-4 py-2.5 text-right">Annual Quota</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {leaveTypes.map((t) => (
                    <tr key={t.id} className="hover:bg-nav/40">
                      <td className="px-4 py-3 text-xs font-medium text-ink">{t.name}</td>
                      <td className="px-4 py-3 text-xs text-muted uppercase">{t.code}</td>
                      <td className="px-4 py-3">
                        <Badge tone={t.is_paid ? "success" : "warning"}>
                          {t.is_paid ? "Paid" : "Unpaid"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-ink tabular-nums">
                        {formatDays(t.annual_quota_days)} days
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={t.is_active ? "success" : "neutral"}>
                          {t.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {canUpdate ? (
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => openEditType(t)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-ink/12 px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-nav"
                            >
                              <Pencil className="size-3.5" /> Edit
                            </button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      ) : null}

      {tab === "holidays" ? (
        <Card
          title={`Holidays ${holidayYear}`}
          description="Paid holidays are excluded from absence deductions; unpaid holidays are handled by payroll policy."
          actions={
            <select
              value={holidayYear}
              onChange={(e) => setHolidayYear(Number(e.target.value))}
              className={`${selectClass} w-auto`}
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
          {holError ? (
            <div className="space-y-3">
              <ErrorBanner message={getApiErrorMessage(holErrorObj, "Unable to load holidays.")} />
              <button
                type="button"
                onClick={() => refetchHolidays()}
                className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
              >
                Retry
              </button>
            </div>
          ) : holLoading ? (
            <p className="py-10 text-center text-xs text-muted">Loading holidays...</p>
          ) : holidays.length === 0 ? (
            <EmptyState
              title={`No holidays recorded for ${holidayYear}`}
              description="Add public or company holidays so attendance and payroll treat them correctly."
              icon={CalendarCheck}
              action={
                canCreate ? (
                  <button
                    type="button"
                    onClick={openCreateHoliday}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                  >
                    <Plus className="size-4" /> Add Holiday
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Holiday</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5">Note</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {holidays.map((h) => (
                    <tr key={h.id} className="hover:bg-nav/40">
                      <td className="px-4 py-3 text-xs font-medium text-ink whitespace-nowrap">
                        {formatDate(h.holiday_date)}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink">{h.name}</td>
                      <td className="px-4 py-3">
                        <Badge tone={h.is_paid ? "success" : "warning"}>
                          {h.is_paid ? "Paid" : "Unpaid"}
                        </Badge>
                      </td>
                      <td className="max-w-[260px] truncate px-4 py-3 text-xs text-muted" title={h.note ?? undefined}>
                        {h.note || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {canUpdate ? (
                            <button
                              type="button"
                              onClick={() => openEditHoliday(h)}
                              title="Edit holiday"
                              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/12 text-ink hover:bg-nav"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                          ) : null}
                          {canDelete ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteHoliday(h)}
                              disabled={deleteHoliday.isPending}
                              title="Delete holiday"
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
        </Card>
      ) : null}

      {tab === "special-days" ? (
        <Card
          title={`Special Working Days ${holidayYear}`}
          description="Dates that override weekly-off days (for example a weekend made a working day). Payroll counts them as scheduled workdays and leave approval syncs attendance on them."
          actions={
            <select
              value={holidayYear}
              onChange={(e) => setHolidayYear(Number(e.target.value))}
              className={`${selectClass} w-auto`}
              aria-label="Special working day year"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          }
        >
          {specialError ? (
            <div className="space-y-3">
              <ErrorBanner
                message={getApiErrorMessage(specialErrorObj, "Unable to load special working days.")}
              />
              <button
                type="button"
                onClick={() => refetchSpecial()}
                className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
              >
                Retry
              </button>
            </div>
          ) : specialLoading ? (
            <p className="py-10 text-center text-xs text-muted">Loading special working days...</p>
          ) : specialDays.length === 0 ? (
            <EmptyState
              title={`No special working days recorded for ${holidayYear}`}
              description="Add dates that should be treated as working days even if they fall on a weekly off day."
              icon={CalendarCheck}
              action={
                canCreate ? (
                  <button
                    type="button"
                    onClick={openCreateSpecial}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                  >
                    <Plus className="size-4" /> Add Special Working Day
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Note</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {specialDays.map((day) => (
                    <tr key={day.id} className="hover:bg-nav/40">
                      <td className="px-4 py-3 text-xs font-medium text-ink whitespace-nowrap">
                        {formatDate(day.work_date)}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink">{day.name}</td>
                      <td
                        className="max-w-[260px] truncate px-4 py-3 text-xs text-muted"
                        title={day.note ?? undefined}
                      >
                        {day.note || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {canUpdate ? (
                            <button
                              type="button"
                              onClick={() => openEditSpecial(day)}
                              title="Edit special working day"
                              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/12 text-ink hover:bg-nav"
                            >
                              <Pencil className="size-3.5" />
                            </button>
                          ) : null}
                          {canDelete ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteSpecial(day)}
                              disabled={deleteSpecial.isPending}
                              title="Delete special working day"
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
        </Card>
      ) : null}

      {/* Review modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget?.decision === "approve" ? "Approve Leave Request" : "Reject Leave Request"}
        description={
          reviewTarget
            ? `${reviewTarget.request.employee_name} · ${reviewTarget.request.leave_type_name} · ${
                reviewTarget.request.start_date === reviewTarget.request.end_date
                  ? formatDate(reviewTarget.request.start_date)
                  : `${formatDate(reviewTarget.request.start_date)} → ${formatDate(reviewTarget.request.end_date)}`
              } (${
                reviewTarget.request.is_partial_day
                  ? `${Number(reviewTarget.request.partial_hours ?? 0)}h partial · ${formatDays(reviewTarget.request.total_days)} day(s)`
                  : `${formatDays(reviewTarget.request.total_days)} days`
              })`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitReview}
              disabled={reviewMutation.isPending}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${
                reviewTarget?.decision === "approve"
                  ? "bg-emerald-700 hover:bg-emerald-800"
                  : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {reviewMutation.isPending
                ? "Processing..."
                : reviewTarget?.decision === "approve"
                  ? "Approve Request"
                  : "Reject Request"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-nav/60 px-4 py-3 text-xs text-muted">
            <p className="font-medium text-ink">Employee's reason</p>
            <p className="mt-1">{reviewTarget?.request.reason}</p>
          </div>
          {reviewTarget?.decision === "approve" ? (
            reviewTarget.request.is_partial_day ? (
              <p className="text-xs text-muted">
                Approving deducts {formatDays(reviewTarget.request.total_days)} day(s) (
                {Number(reviewTarget.request.partial_hours ?? 0)} partial hours) from the employee&apos;s{" "}
                {reviewTarget.request.leave_type_name} balance for{" "}
                {reviewTarget.request.start_date.slice(0, 4)}. Partial-day leave is not marked as
                full-day leave in attendance; for unpaid leave, payroll deducts only the approved
                partial hours.
              </p>
            ) : (
              <p className="text-xs text-muted">
                Approving deducts {formatDays(reviewTarget.request.total_days)} day(s) from the
                employee&apos;s {reviewTarget.request.leave_type_name} balance for{" "}
                {reviewTarget.request.start_date.slice(0, 4)} and marks working days in the range
                as approved leave in attendance (skipping holidays and weekly off days).
              </p>
            )
          ) : null}
          <Field label="Decision note (optional)">
            <textarea
              rows={3}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              className={inputClass}
              placeholder="Shared with the employee in the notification and email"
            />
          </Field>
        </div>
      </Modal>

      {/* Create admin leave request */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Leave Request on Behalf of Employee"
        description="The request is created as pending and can be reviewed immediately."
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
              onClick={submitCreateLeave}
              disabled={createAdminLeave.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createAdminLeave.isPending ? "Creating..." : "Create Request"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Employee" required>
            <select
              value={createForm.employee_id}
              onChange={(e) => setCreateForm({ ...createForm, employee_id: e.target.value })}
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
          <Field label="Leave type" required>
            <select
              value={createForm.leave_type_id}
              onChange={(e) => setCreateForm({ ...createForm, leave_type_id: e.target.value })}
              className={selectClass}
            >
              <option value="">Select leave type</option>
              {leaveTypes
                .filter((t) => t.is_active)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.is_paid ? "Paid" : "Unpaid"})
                  </option>
                ))}
            </select>
          </Field>
          <Field label={createForm.is_partial_day ? "Date" : "Start date"} required>
            <input
              type="date"
              value={createForm.start_date}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  start_date: e.target.value,
                  ...(createForm.is_partial_day ? { end_date: e.target.value } : {}),
                })
              }
              className={inputClass}
            />
          </Field>
          {createForm.is_partial_day ? (
            <Field label="Partial hours" required>
              <input
                type="number"
                min="0.25"
                max="8"
                step="0.5"
                value={createForm.partial_hours}
                onChange={(e) => setCreateForm({ ...createForm, partial_hours: e.target.value })}
                className={inputClass}
                placeholder="e.g. 4"
              />
            </Field>
          ) : (
            <Field label="End date" required>
              <input
                type="date"
                min={createForm.start_date}
                value={createForm.end_date}
                onChange={(e) => setCreateForm({ ...createForm, end_date: e.target.value })}
                className={inputClass}
              />
            </Field>
          )}
          <div className="sm:col-span-2">
            <label className="flex cursor-pointer items-start gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={createForm.is_partial_day}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setCreateForm({
                    ...createForm,
                    is_partial_day: checked,
                    end_date: checked ? createForm.start_date : createForm.end_date,
                    partial_hours: checked ? createForm.partial_hours || "4" : "",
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
          </div>
          <Field label="Reason" required className="sm:col-span-2">
            <textarea
              rows={2}
              value={createForm.reason}
              onChange={(e) => setCreateForm({ ...createForm, reason: e.target.value })}
              className={inputClass}
              placeholder="Why is this leave needed?"
            />
          </Field>
          <Field label="Attachment URL (optional)" className="sm:col-span-2">
            <input
              type="url"
              value={createForm.attachment_url}
              onChange={(e) => setCreateForm({ ...createForm, attachment_url: e.target.value })}
              className={inputClass}
              placeholder="https://..."
            />
          </Field>
        </div>
      </Modal>

      {/* Adjust balance modal */}
      <Modal
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title="Adjust Leave Balance"
        description={
          balEmployee
            ? `Manual ledger adjustment for ${balYear}. Positive days add balance; negative days deduct.`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setAdjustOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitAdjust}
              disabled={adjustMutation.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {adjustMutation.isPending ? "Adjusting..." : "Apply Adjustment"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4">
          <Field label="Leave type" required>
            <select
              value={adjustForm.leave_type_id}
              onChange={(e) => setAdjustForm({ ...adjustForm, leave_type_id: e.target.value })}
              className={selectClass}
            >
              <option value="">Select leave type</option>
              {leaveTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Days adjustment" required hint="Example: 2 adds two days; -1.5 deducts 1.5 days.">
            <input
              type="number"
              step="0.5"
              value={adjustForm.days}
              onChange={(e) => setAdjustForm({ ...adjustForm, days: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Note" required>
            <textarea
              rows={2}
              value={adjustForm.note}
              onChange={(e) => setAdjustForm({ ...adjustForm, note: e.target.value })}
              className={inputClass}
              placeholder="e.g. Carry-forward from last year"
            />
          </Field>
        </div>
      </Modal>

      {/* Leave type modal */}
      <Modal
        open={typeOpen}
        onClose={() => setTypeOpen(false)}
        title={editingType ? "Edit Leave Type" : "Add Leave Type"}
        footer={
          <>
            <button
              type="button"
              onClick={() => setTypeOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitType}
              disabled={createLeaveType.isPending || updateLeaveType.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createLeaveType.isPending || updateLeaveType.isPending
                ? "Saving..."
                : editingType
                  ? "Save Changes"
                  : "Create Leave Type"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {!editingType ? (
            <Field label="Code" required hint="Lowercase letters, numbers, dashes or underscores.">
              <input
                value={typeForm.code}
                onChange={(e) => setTypeForm({ ...typeForm, code: e.target.value })}
                className={inputClass}
                placeholder="annual"
              />
            </Field>
          ) : (
            <Field label="Code">
              <input value={typeForm.code} disabled className={inputClass} />
            </Field>
          )}
          <Field label="Name" required>
            <input
              value={typeForm.name}
              onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })}
              className={inputClass}
              placeholder="Annual Leave"
            />
          </Field>
          <Field label="Annual quota (days)">
            <input
              type="number"
              min="0"
              max="365"
              step="0.5"
              value={typeForm.annual_quota_days}
              onChange={(e) => setTypeForm({ ...typeForm, annual_quota_days: e.target.value })}
              className={inputClass}
            />
          </Field>
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={typeForm.is_paid}
                onChange={(e) => setTypeForm({ ...typeForm, is_paid: e.target.checked })}
                className="size-3.5 cursor-pointer accent-ink"
              />
              Paid leave
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={typeForm.is_active}
                onChange={(e) => setTypeForm({ ...typeForm, is_active: e.target.checked })}
                className="size-3.5 cursor-pointer accent-ink"
              />
              Active for new requests
            </label>
          </div>
        </div>
      </Modal>

      {/* Special working day modal */}
      <Modal
        open={specialOpen}
        onClose={() => setSpecialOpen(false)}
        title={editingSpecial ? "Edit Special Working Day" : "Add Special Working Day"}
        description="This date will count as a working day even if it falls on a weekly off day."
        footer={
          <>
            <button
              type="button"
              onClick={() => setSpecialOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitSpecial}
              disabled={createSpecial.isPending || updateSpecial.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createSpecial.isPending || updateSpecial.isPending
                ? "Saving..."
                : editingSpecial
                  ? "Save Changes"
                  : "Add Special Working Day"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Date" required>
            <input
              type="date"
              value={specialForm.work_date}
              onChange={(e) => setSpecialForm({ ...specialForm, work_date: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Name" required>
            <input
              value={specialForm.name}
              onChange={(e) => setSpecialForm({ ...specialForm, name: e.target.value })}
              className={inputClass}
              placeholder="e.g. Inventory day"
            />
          </Field>
          <Field label="Note (optional)" className="sm:col-span-2">
            <textarea
              rows={2}
              value={specialForm.note}
              onChange={(e) => setSpecialForm({ ...specialForm, note: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
      </Modal>

      {/* Holiday modal */}
      <Modal
        open={holidayOpen}
        onClose={() => setHolidayOpen(false)}
        title={editingHoliday ? "Edit Holiday" : "Add Holiday"}
        footer={
          <>
            <button
              type="button"
              onClick={() => setHolidayOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitHoliday}
              disabled={createHoliday.isPending || updateHoliday.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createHoliday.isPending || updateHoliday.isPending
                ? "Saving..."
                : editingHoliday
                  ? "Save Changes"
                  : "Add Holiday"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Date" required>
            <input
              type="date"
              value={holidayForm.holiday_date}
              onChange={(e) => setHolidayForm({ ...holidayForm, holiday_date: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Holiday name" required>
            <input
              value={holidayForm.name}
              onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
              className={inputClass}
              placeholder="e.g. Victory Day"
            />
          </Field>
          <div className="flex items-end pb-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={holidayForm.is_paid}
                onChange={(e) => setHolidayForm({ ...holidayForm, is_paid: e.target.checked })}
                className="size-3.5 cursor-pointer accent-ink"
              />
              Paid holiday
            </label>
          </div>
          <Field label="Note (optional)" className="sm:col-span-2">
            <textarea
              rows={2}
              value={holidayForm.note}
              onChange={(e) => setHolidayForm({ ...holidayForm, note: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminHrmLeavePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_leave">
      <LeaveContent />
    </PermissionGate>
    </Suspense>
  );
}
