"use client";

import { useMoney } from "@/hooks/use-money";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Eye, Plus, Search, Trash2, UserCog, Users, Wand2 } from "lucide-react";
import { toast } from "sonner";
import {
  useCreateEmployee,
  useDeleteEmployee,
  useGenerateEmployeeCode,
  useHrmDepartments,
  useHrmEmployees,
  useHrmShifts,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatWorkingDays,
  humanize,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type {
  CreateEmployeePayload,
  HrmEmployeeStatus,
  HrmEmploymentType,
} from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  WorkScheduleFields,
  emptyWorkConfigForm,
  validateWorkConfigForm,
  workConfigPayload,
  type WorkConfigFormValue,
} from "@/components/hrm/WorkScheduleFields";
import {
  Badge,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  selectClass,
  inputClass,
  statusTone,
} from "@/components/hrm/ui";
import { Pagination } from "@/components/common/Pagination";
import { CurrencySelect } from "@/components/hrm/CurrencySelect";

interface EmployeeFormState {
  mode: "new" | "existing";
  user_id: string;
  full_name: string;
  email: string;
  phone: string;
  password: string;
  employee_code: string;
  department: string;
  designation: string;
  joined_at: string;
  employment_type: HrmEmploymentType;
  status: HrmEmployeeStatus;
  work_location: string;
  present_address: string;
  work: WorkConfigFormValue;
  basic_salary: string;
  house_rent_allowance: string;
  medical_allowance: string;
  transport_allowance: string;
  other_allowances: string;
  currency: string;
}

function defaultForm(assignedShiftId = ""): EmployeeFormState {
  return {
    mode: "new",
    user_id: "",
    full_name: "",
    email: "",
    phone: "",
    password: "",
    employee_code: "",
    department: "",
    designation: "",
    joined_at: todayDhakaDate(),
    employment_type: "full_time",
    status: "active",
    work_location: "",
    present_address: "",
    work: emptyWorkConfigForm(assignedShiftId),
    basic_salary: "",
    house_rent_allowance: "0",
    medical_allowance: "0",
    transport_allowance: "0",
    other_allowances: "0",
    currency: "BDT",
  };
}

const EMPLOYMENT_TYPES: HrmEmploymentType[] = ["full_time", "part_time"];

const EMPLOYEE_STATUSES: HrmEmployeeStatus[] = ["active", "on_leave", "terminated"];

function EmployeesContent() {
  const money = useMoney();
  const canCreate = useHrmCan("hrm_employees", "create");
  const canDelete = useHrmCan("hrm_employees", "delete");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<HrmEmployeeStatus | "">("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const filters = useMemo(
    () => ({
      page,
      limit,
      search: search || undefined,
      status: statusFilter || undefined,
      department: departmentFilter.trim() || undefined,
      sort_by: sortBy,
      sort_dir: sortDir,
    }),
    [page, limit, search, statusFilter, departmentFilter, sortBy, sortDir],
  );

  const { data, isLoading, isError, error, refetch } = useHrmEmployees(filters);
  const { data: shiftsData } = useHrmShifts(true);
  const shifts = shiftsData?.shifts ?? [];
  const createMutation = useCreateEmployee();
  const deleteMutation = useDeleteEmployee();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<EmployeeFormState>(() => defaultForm());
  const { data: deptData } = useHrmDepartments();
  const departments = deptData?.departments ?? [];
  const generateCode = useGenerateEmployeeCode();

  const handleGenerateCode = () => {
    generateCode.mutate(undefined, {
      onSuccess: (result) => {
        setField("employee_code", result.employee_code);
        toast.success(`Generated employee code ${result.employee_code}`);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const employees = data?.employees ?? [];
  const pagination = data?.pagination;

  const grossPreview =
    Number(form.basic_salary || 0) +
    Number(form.house_rent_allowance || 0) +
    Number(form.medical_allowance || 0) +
    Number(form.transport_allowance || 0) +
    Number(form.other_allowances || 0);

  const setField = <K extends keyof EmployeeFormState>(key: K, value: EmployeeFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const openCreate = () => {
    setForm(defaultForm(shifts[0]?.id ?? ""));
    setCreateOpen(true);
  };

  const handleCreate = () => {
    if (form.mode === "new") {
      if (!form.full_name.trim() || !form.email.trim() || !form.password) {
        toast.error("Full name, email and initial password are required for a new login.");
        return;
      }
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(form.password)) {
        toast.error("Password must be at least 8 characters with upper, lower and a number.");
        return;
      }
    } else if (!form.user_id.trim()) {
      toast.error("Enter the existing user's UUID.");
      return;
    }
    if (form.basic_salary === "" || Number.isNaN(Number(form.basic_salary))) {
      toast.error("Enter a valid basic salary.");
      return;
    }
    const workError = validateWorkConfigForm(form.work, shifts);
    if (workError) {
      toast.error(workError);
      return;
    }

    const payload: CreateEmployeePayload = {
      ...(form.mode === "new"
        ? {
            full_name: form.full_name.trim(),
            email: form.email.trim(),
            password: form.password,
          }
        : { user_id: form.user_id.trim() }),
      ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
      ...(form.employee_code.trim() ? { employee_code: form.employee_code.trim() } : {}),
      ...(form.department.trim() ? { department: form.department.trim() } : {}),
      ...(form.designation.trim() ? { designation: form.designation.trim() } : {}),
      ...(form.joined_at ? { joined_at: form.joined_at } : {}),
      employment_type: form.employment_type,
      status: form.status,
      ...(form.work_location.trim() ? { work_location: form.work_location.trim() } : {}),
      ...(form.present_address.trim()
        ? { present_address: form.present_address.trim() }
        : {}),
      ...workConfigPayload(form.work),
      basic_salary: Number(form.basic_salary || 0),
      house_rent_allowance: Number(form.house_rent_allowance || 0),
      medical_allowance: Number(form.medical_allowance || 0),
      transport_allowance: Number(form.transport_allowance || 0),
      other_allowances: Number(form.other_allowances || 0),
      currency: (form.currency || "BDT").toUpperCase(),
    };

    createMutation.mutate(payload, {
      onSuccess: (detail) => {
        toast.success(
          `Employee ${detail.employee.full_name ?? "profile"} created${
            form.mode === "new" ? " — credentials are ready to sign in" : ""
          }.`,
        );
        setCreateOpen(false);
        setForm(defaultForm(shifts[0]?.id ?? ""));
        refetch();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleDelete = (id: string, name: string) => {
    if (
      !window.confirm(
        `Remove ${name}'s employee profile? This only succeeds when no HRM history exists; the login is demoted to customer.`,
      )
    ) {
      return;
    }
    deleteMutation.mutate(id, {
      onSuccess: () => {
        toast.success(`${name}'s employee profile was removed.`);
        refetch();
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Employees"
        description="Create employee accounts, link existing users, manage profiles, compensation history and granular permissions."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/hrm/departments"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              <Building2 className="size-4" />
              Departments
            </Link>
            {canCreate ? (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-ink/90"
              >
                <Plus className="size-4" />
                Add Employee
              </button>
            ) : null}
          </div>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, code, department..."
              className={`${inputClass} pl-9`}
              aria-label="Search employees"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["", "active", "on_leave", "terminated"] as const).map((status) => (
              <button
                key={status || "all"}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  statusFilter === status
                    ? "bg-ink text-white"
                    : "bg-nav text-muted hover:text-ink"
                }`}
              >
                {status ? humanize(status) : "All"}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Department filter"
              className={`${inputClass} w-40`}
              aria-label="Department filter"
            />
            <select
              value={`${sortBy}:${sortDir}`}
              onChange={(e) => {
                const [nextBy, nextDir] = e.target.value.split(":");
                setSortBy(nextBy);
                setSortDir(nextDir === "asc" ? "asc" : "desc");
                setPage(1);
              }}
              className={`${selectClass} w-auto`}
              aria-label="Sort employees"
            >
              <option value="created_at:desc">Newest first</option>
              <option value="full_name:asc">Name A–Z</option>
              <option value="department:asc">Department A–Z</option>
              <option value="employee_code:asc">Employee code</option>
              <option value="joined_at:desc">Recently joined</option>
            </select>
          </div>
        </div>

        {isError ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{getApiErrorMessage(error, "Unable to load employees.")}</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="cursor-pointer rounded-md bg-white px-3 py-1.5 text-xs font-medium text-red-700"
            >
              Retry
            </button>
          </div>
        ) : null}

        {isLoading ? (
          <p className="py-12 text-center text-xs text-muted">Loading employees...</p>
        ) : employees.length === 0 ? (
          <EmptyState
            title="No employees found"
            description="Adjust your filters or add the first employee profile."
            icon={Users}
            action={
              canCreate ? (
                <button
                  type="button"
                  onClick={openCreate}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                >
                  <Plus className="size-4" /> Add Employee
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Department / Designation</th>
                  <th className="px-4 py-3">Work Schedule</th>
                  <th className="px-4 py-3">Salary</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-white">
                {employees.map((emp) => (
                  <tr key={emp.id} className="transition-colors hover:bg-nav/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {emp.avatar_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={emp.avatar_url}
                            alt={emp.full_name}
                            className="size-8 rounded-full border border-ink/10 object-cover"
                          />
                        ) : (
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-nav text-[11px] font-semibold text-ink">
                            {emp.full_name.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{emp.full_name}</p>
                          <p className="truncate text-xs text-muted">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {emp.employee_code ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-ink">
                        {emp.designation ?? "—"}
                      </p>
                      <p className="text-xs text-muted">
                        {emp.department ?? "Unassigned"} · {humanize(emp.employment_type)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-ink">
                        {emp.assigned_shift_name ?? "Custom / not set"}
                      </p>
                      <p className="text-[11px] text-muted">
                        {formatWorkingDays(emp.working_days, "Policy default")}
                      </p>
                      {emp.schedule_custom_enabled &&
                      emp.schedule_start_time &&
                      emp.schedule_end_time ? (
                        <p className="text-[11px] text-amber-700">
                          Custom {emp.schedule_start_time.slice(0, 5)}–
                          {emp.schedule_end_time.slice(0, 5)}
                          {emp.schedule_break_minutes !== null &&
                          emp.schedule_break_minutes !== undefined
                            ? ` · break ${emp.schedule_break_minutes}m`
                            : ""}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink tabular-nums">
                      {money(emp.salary, emp.salary_currency || "BDT")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(emp.status)}>{humanize(emp.status)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{formatDate(emp.joined_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/hrm/employees/${emp.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-ink/12 px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-nav"
                        >
                          <Eye className="size-3.5" /> View
                        </Link>
                        {canDelete ? (
                          <button
                            type="button"
                            disabled={deleteMutation.isPending}
                            onClick={() => handleDelete(emp.id, emp.full_name)}
                            title="Remove employee profile"
                            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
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
            onPageChange={(next) => setPage(next)}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
            limitOptions={[10, 20, 50]}
            itemLabel="employees"
          />
        ) : null}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Employee"
        description="Create a new employee login or convert an existing registered user into an employee."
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
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              <UserCog className="size-4" />
              {createMutation.isPending ? "Creating..." : "Create Employee"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2 rounded-lg bg-nav/60 p-1.5">
            {(["new", "existing"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setField("mode", mode)}
                className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  form.mode === mode ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink"
                }`}
              >
                {mode === "new" ? "Create new login" : "Link existing user UUID"}
              </button>
            ))}
          </div>

          {form.mode === "new" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" required>
                <input
                  value={form.full_name}
                  onChange={(e) => setField("full_name", e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Ayesha Rahman"
                />
              </Field>
              <Field label="Email" required>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                  className={inputClass}
                  placeholder="name@company.com"
                />
              </Field>
              <Field label="Phone">
                <input
                  value={form.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  className={inputClass}
                  placeholder="+8801..."
                />
              </Field>
              <Field
                label="Initial password"
                required
                hint="Min 8 chars with uppercase, lowercase and a number."
              >
                <input
                  type="password"
                  value={form.password}
                  onChange={(e) => setField("password", e.target.value)}
                  className={inputClass}
                  autoComplete="new-password"
                />
              </Field>
            </div>
          ) : (
            <div className="space-y-2">
              <Field
                label="Existing user UUID"
                required
                hint="The user must not be an admin or already have an employee profile. Their role becomes employee."
              >
                <input
                  value={form.user_id}
                  onChange={(e) => setField("user_id", e.target.value)}
                  className={inputClass}
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Phone (optional)">
                  <input
                    value={form.phone}
                    onChange={(e) => setField("phone", e.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field
              label="Employee code"
              hint="Leave empty to auto-generate on save, or generate a code now."
            >
              <div className="flex items-center gap-2">
                <input
                  value={form.employee_code}
                  onChange={(e) => setField("employee_code", e.target.value)}
                  className={inputClass}
                  placeholder="EMP-001"
                />
                <button
                  type="button"
                  onClick={handleGenerateCode}
                  disabled={generateCode.isPending}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink hover:bg-nav disabled:opacity-60"
                >
                  <Wand2 className="size-3.5" />
                  {generateCode.isPending ? "Generating..." : "Generate"}
                </button>
              </div>
            </Field>
            <Field
              label="Department"
              hint="Choose a configured department or type a new one; it is added to Departments automatically."
            >
              <>
                <input
                  value={form.department}
                  onChange={(e) => setField("department", e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Operations"
                  list="employee-department-options"
                />
                <datalist id="employee-department-options">
                  {departments.map((d) => (
                    <option key={d.id} value={d.name} />
                  ))}
                </datalist>
              </>
            </Field>
            <Field label="Designation">
              <input
                value={form.designation}
                onChange={(e) => setField("designation", e.target.value)}
                className={inputClass}
                placeholder="e.g. Store Manager"
              />
            </Field>
            <Field label="Joined date">
              <input
                type="date"
                value={form.joined_at}
                onChange={(e) => setField("joined_at", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Employment type">
              <select
                value={form.employment_type}
                onChange={(e) =>
                  setField("employment_type", e.target.value as HrmEmploymentType)
                }
                className={selectClass}
              >
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {humanize(type)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select
                value={form.status}
                onChange={(e) => setField("status", e.target.value as HrmEmployeeStatus)}
                className={selectClass}
              >
                {EMPLOYEE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {humanize(status)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Work location">
              <input
                value={form.work_location}
                onChange={(e) => setField("work_location", e.target.value)}
                className={inputClass}
                placeholder="e.g. Dhaka Flagship Store"
              />
            </Field>
            <Field label="Present address" className="sm:col-span-2">
              <textarea
                rows={2}
                value={form.present_address}
                onChange={(e) => setField("present_address", e.target.value)}
                className={inputClass}
                placeholder="Current residential address"
              />
            </Field>
          </div>

          <WorkScheduleFields
            value={form.work}
            onChange={(work) => setField("work", work)}
            shifts={shifts}
          />

          <div className="rounded-lg border border-ink/8 bg-nav/30 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-ink">Initial salary structure</p>
                <p className="text-[11px] text-muted">
                  Gross = basic + allowances. Recorded as the first salary revision.
                </p>
              </div>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink tabular-nums">
                Gross: {money(grossPreview, form.currency)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Basic salary" required>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.basic_salary}
                  onChange={(e) => setField("basic_salary", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="House rent allowance">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.house_rent_allowance}
                  onChange={(e) => setField("house_rent_allowance", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Medical allowance">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.medical_allowance}
                  onChange={(e) => setField("medical_allowance", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Transport allowance">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.transport_allowance}
                  onChange={(e) => setField("transport_allowance", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Other allowances">
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.other_allowances}
                  onChange={(e) => setField("other_allowances", e.target.value)}
                  className={inputClass}
                />
              </Field>
              <Field label="Currency" required>
                <CurrencySelect
                  value={form.currency}
                  onChange={(code) => setField("currency", code)}
                  disabled={createMutation.isPending}
                />
              </Field>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminHrmEmployeesPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_employees">
      <EmployeesContent />
    </PermissionGate>
    </Suspense>
  );
}
