"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeDollarSign,
  Briefcase,
  CalendarDays,
  Check,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Save,
  ShieldCheck,
  TrendingUp,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";
import {
  useAddSalaryRevision,
  useHrmDepartments,
  useHrmEmployee,
  useHrmSalaryHistory,
  useHrmShifts,
  useReplaceEmployeePermissions,
  useUpdateEmployee,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { useMoney } from "@/hooks/use-money";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { CurrencySelect } from "@/components/hrm/CurrencySelect";
import { Pagination } from "@/components/common/Pagination";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  ECOMMERCE_PERMISSION_MODULES,
  HRM_PERMISSION_MODULES,
  hasPermission,
  type HrmPermissionModuleDefinition,
} from "@/lib/hrm-permissions";
import {
  formatDate,
  formatDateTime,
  formatTime,
  formatWorkingDays,
  humanize,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type {
  EmployeePermission,
  HrmEmployeeStatus,
  HrmEmploymentType,
  HrmModuleKey,
  SalaryRevisionPayload,
  SalaryHistoryFilters,
} from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  WorkScheduleFields,
  validateWorkConfigForm,
  workConfigFormFromEmployee,
  workConfigPayload,
  type WorkConfigFormValue,
} from "@/components/hrm/WorkScheduleFields";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  PageLoader,
  StatCard,
  inputClass,
  selectClass,
  statusTone,
} from "@/components/hrm/ui";

const EMPLOYMENT_TYPES: HrmEmploymentType[] = ["full_time", "part_time"];
const EMPLOYEE_STATUSES: HrmEmployeeStatus[] = ["active", "on_leave", "terminated"];
const CHANGE_TYPES: SalaryRevisionPayload["change_type"][] = [
  "increment",
  "decrement",
  "promotion",
  "adjustment",
  "correction",
];
const HISTORY_CHANGE_TYPES: Array<SalaryRevisionPayload["change_type"] | "initial"> = [
  "initial",
  "increment",
  "decrement",
  "promotion",
  "adjustment",
  "correction",
];

interface ProfileForm {
  employee_code: string;
  department: string;
  designation: string;
  joined_at: string;
  status: HrmEmployeeStatus;
  termination_date: string;
  employment_type: HrmEmploymentType;
  work_location: string;
  present_address: string;
  work: WorkConfigFormValue;
}

interface RevisionForm {
  effective_from: string;
  basic_salary: string;
  house_rent_allowance: string;
  medical_allowance: string;
  transport_allowance: string;
  other_allowances: string;
  currency: string;
  change_type: SalaryRevisionPayload["change_type"];
  designation: string;
  department: string;
  reason: string;
}

type PermissionDraft = Record<string, Required<Omit<EmployeePermission, "module_key">> & { module_key: HrmModuleKey }>;

const ACTION_COLUMNS: Array<{
  key: keyof Pick<EmployeePermission, "can_view" | "can_create" | "can_update" | "can_delete">;
  label: string;
}> = [
  { key: "can_view", label: "View" },
  { key: "can_create", label: "Create" },
  { key: "can_update", label: "Update" },
  { key: "can_delete", label: "Delete" },
];

function buildDraft(rows: EmployeePermission[], modules: HrmPermissionModuleDefinition[]): PermissionDraft {
  const draft: PermissionDraft = {};
  for (const mod of modules) {
    const existing = rows.find((r) => r.module_key === mod.module_key);
    draft[mod.module_key] = {
      module_key: mod.module_key,
      can_view: existing?.can_view ?? false,
      can_create: existing?.can_create ?? false,
      can_update: existing?.can_update ?? false,
      can_delete: existing?.can_delete ?? false,
    };
  }
  return draft;
}

function EmployeeDetailContent({ id }: { id: string }) {
  const { data, isLoading, isError, error, refetch } = useHrmEmployee(id);
  const { data: shiftsData } = useHrmShifts();
  const shifts = shiftsData?.shifts ?? [];
  const updateMutation = useUpdateEmployee();
  const { data: deptData } = useHrmDepartments();
  const departments = deptData?.departments ?? [];
  const revisionMutation = useAddSalaryRevision(id);
  const permissionsMutation = useReplaceEmployeePermissions(id);
  const money = useMoney();
  const { currencies } = usePreferences();

  const [historyPage, setHistoryPage] = useState(1);
  const [historyLimit, setHistoryLimit] = useState(10);
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");
  const [historyType, setHistoryType] = useState<
    NonNullable<SalaryHistoryFilters["change_type"]> | ""
  >("");
  const [historyDepartment, setHistoryDepartment] = useState("");
  const historyFilters = useMemo(
    () => ({
      page: historyPage,
      limit: historyLimit,
      ...(historyFrom ? { from: historyFrom } : {}),
      ...(historyTo ? { to: historyTo } : {}),
      ...(historyType ? { change_type: historyType } : {}),
      ...(historyDepartment ? { department: historyDepartment } : {}),
    }),
    [historyPage, historyLimit, historyFrom, historyTo, historyType, historyDepartment],
  );
  const {
    data: historyData,
    isLoading: historyLoading,
    isError: historyError,
    error: historyErrorObj,
  } = useHrmSalaryHistory(id, historyFilters);
  const historyRevisions = historyData?.salary_history ?? [];
  const historyPagination = historyData?.pagination;

  const canUpdateEmployee = useHrmCan("hrm_employees", "update");
  const canUpdatePermissions = useHrmCan("hrm_employees", "update");

  const employee = data?.employee;
  const workConfig = data?.work_config;
  const salaryHistory = data?.salary_history ?? [];
  const savedPermissions = data?.permissions ?? [];

  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState<ProfileForm | null>(null);

  const [revisionOpen, setRevisionOpen] = useState(false);
  const [revision, setRevision] = useState<RevisionForm>({
    effective_from: todayDhakaDate(),
    basic_salary: "",
    house_rent_allowance: "0",
    medical_allowance: "0",
    transport_allowance: "0",
    other_allowances: "0",
    currency: "BDT",
    change_type: "increment",
    designation: "",
    department: "",
    reason: "",
  });

  const allModules = useMemo(
    () => [...HRM_PERMISSION_MODULES, ...ECOMMERCE_PERMISSION_MODULES],
    [],
  );
  const [permDraft, setPermDraft] = useState<PermissionDraft>({});
  const [permDirty, setPermDirty] = useState(false);

  useEffect(() => {
    if (!data) return;
    setPermDraft(buildDraft(data.permissions, allModules));
    setPermDirty(false);
  }, [data, allModules]);

  const latestRevision = salaryHistory[0];
  const revisionsSorted = salaryHistory;
  const currentGross = latestRevision
    ? Number(latestRevision.basic_salary) +
      Number(latestRevision.house_rent_allowance) +
      Number(latestRevision.medical_allowance) +
      Number(latestRevision.transport_allowance) +
      Number(latestRevision.other_allowances)
    : Number(employee?.salary ?? 0);

  const openProfile = () => {
    if (!employee) return;
    setProfile({
      employee_code: employee.employee_code ?? "",
      department: employee.department ?? "",
      designation: employee.designation ?? "",
      joined_at: employee.joined_at ? employee.joined_at.slice(0, 10) : "",
      status: employee.status,
      termination_date: employee.termination_date ? employee.termination_date.slice(0, 10) : "",
      employment_type: employee.employment_type,
      work_location: employee.work_location ?? "",
      present_address: employee.present_address ?? "",
      work: workConfigFormFromEmployee(employee),
    });
    setProfileOpen(true);
  };

  const saveProfile = () => {
    if (!profile) return;
    if (profile.status === "terminated" && !profile.termination_date) {
      toast.error("Termination date is required when status is terminated.");
      return;
    }
    const workError = validateWorkConfigForm(profile.work, shifts);
    if (workError) {
      toast.error(workError);
      return;
    }
    updateMutation.mutate(
      {
        id,
        payload: {
          employee_code: profile.employee_code.trim() || null,
          department: profile.department.trim() || null,
          designation: profile.designation.trim() || null,
          ...(profile.joined_at ? { joined_at: profile.joined_at } : {}),
          status: profile.status,
          termination_date: profile.termination_date || null,
          employment_type: profile.employment_type,
          work_location: profile.work_location.trim() || null,
          present_address: profile.present_address.trim() || null,
          ...workConfigPayload(profile.work),
        },
      },
      {
        onSuccess: () => {
          toast.success("Employee profile updated.");
          setProfileOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const openRevision = () => {
    const base = latestRevision;
    setRevision({
      effective_from: todayDhakaDate(),
      basic_salary: base ? String(base.basic_salary ?? "") : "",
      house_rent_allowance: base ? String(base.house_rent_allowance ?? 0) : "0",
      medical_allowance: base ? String(base.medical_allowance ?? 0) : "0",
      transport_allowance: base ? String(base.transport_allowance ?? 0) : "0",
      other_allowances: base ? String(base.other_allowances ?? 0) : "0",
      currency: base?.currency ?? "BDT",
      change_type: "increment",
      designation: employee?.designation ?? "",
      department: employee?.department ?? "",
      reason: "",
    });
    setRevisionOpen(true);
  };

  const revisionGross =
    Number(revision.basic_salary || 0) +
    Number(revision.house_rent_allowance || 0) +
    Number(revision.medical_allowance || 0) +
    Number(revision.transport_allowance || 0) +
    Number(revision.other_allowances || 0);

  const saveRevision = () => {
    if (revision.basic_salary === "" || Number.isNaN(Number(revision.basic_salary))) {
      toast.error("Enter a valid basic salary.");
      return;
    }
    if (!revision.effective_from) {
      toast.error("Effective date is required.");
      return;
    }
    const designation = revision.designation.trim();
    const department = revision.department.trim();
    if (!designation) {
      toast.error("Designation is required.");
      return;
    }
    if (!department) {
      toast.error("Department is required.");
      return;
    }
    const currency = revision.currency.trim().toUpperCase() || "BDT";
    const cents = (v: unknown) => Math.round(Number(v || 0) * 100);

    if (latestRevision) {
      const unchanged =
        cents(latestRevision.basic_salary) === cents(revision.basic_salary) &&
        cents(latestRevision.house_rent_allowance) === cents(revision.house_rent_allowance) &&
        cents(latestRevision.medical_allowance) === cents(revision.medical_allowance) &&
        cents(latestRevision.transport_allowance) === cents(revision.transport_allowance) &&
        cents(latestRevision.other_allowances) === cents(revision.other_allowances) &&
        String(latestRevision.currency || "BDT").toUpperCase() === currency &&
        String(latestRevision.designation ?? "").trim() === designation &&
        String(latestRevision.department ?? "").trim() === department;
      if (unchanged) {
        toast.info("No changes detected.");
        return;
      }

      // Validate salary direction for increment / decrement / promotion.
      if (
        revision.change_type === "increment" ||
        revision.change_type === "decrement" ||
        revision.change_type === "promotion"
      ) {
        const prevCurrency = String(latestRevision.currency || "BDT").toUpperCase();
        const prevGross = Number(
          Number(latestRevision.basic_salary || 0) +
            Number(latestRevision.house_rent_allowance || 0) +
            Number(latestRevision.medical_allowance || 0) +
            Number(latestRevision.transport_allowance || 0) +
            Number(latestRevision.other_allowances || 0),
        );
        let comparablePrevious: number | null = prevCurrency === currency ? prevGross : null;
        if (comparablePrevious === null) {
          const from = currencies.find((c) => c.code.toUpperCase() === prevCurrency);
          const to = currencies.find((c) => c.code.toUpperCase() === currency);
          const fromRate = Number(from?.rate_to_bdt ?? 0);
          const toRate = Number(to?.rate_to_bdt ?? 0);
          if (fromRate > 0 && toRate > 0) {
            comparablePrevious = (prevGross * fromRate) / toRate;
          }
        }
        if (comparablePrevious !== null) {
          if (revision.change_type === "increment" && !(revisionGross > comparablePrevious)) {
            toast.error(
              "Increment requires the new gross salary to be greater than the previous gross salary.",
            );
            return;
          }
          if (revision.change_type === "decrement" && !(revisionGross < comparablePrevious)) {
            toast.error(
              "Decrement requires the new gross salary to be less than the previous gross salary.",
            );
            return;
          }
          if (revision.change_type === "promotion" && revisionGross < comparablePrevious) {
            toast.error(
              "Promotion cannot reduce the gross salary. Use decrement for a salary reduction.",
            );
            return;
          }
        }
      }
    }

    revisionMutation.mutate(
      {
        effective_from: revision.effective_from,
        basic_salary: Number(revision.basic_salary),
        house_rent_allowance: Number(revision.house_rent_allowance || 0),
        medical_allowance: Number(revision.medical_allowance || 0),
        transport_allowance: Number(revision.transport_allowance || 0),
        other_allowances: Number(revision.other_allowances || 0),
        currency,
        change_type: revision.change_type,
        designation,
        department,
        ...(revision.reason.trim() ? { reason: revision.reason.trim() } : {}),
      },
      {
        onSuccess: (res) => {
          if (res.unchanged) {
            toast.info("No changes detected.");
            return;
          }
          toast.success("Salary revision recorded.");
          setRevisionOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const togglePermission = (
    moduleKey: HrmModuleKey,
    key: keyof Pick<EmployeePermission, "can_view" | "can_create" | "can_update" | "can_delete">,
  ) => {
    setPermDraft((prev) => {
      const row = prev[moduleKey] ?? {
        module_key: moduleKey,
        can_view: false,
        can_create: false,
        can_update: false,
        can_delete: false,
      };
      const next = { ...row, [key]: !row[key] };
      if (key === "can_view" && !next.can_view) {
        next.can_create = false;
        next.can_update = false;
        next.can_delete = false;
      }
      if (key !== "can_view" && next[key]) next.can_view = true;
      return { ...prev, [moduleKey]: next };
    });
    setPermDirty(true);
  };

  const toggleModuleAll = (moduleKey: HrmModuleKey) => {
    setPermDraft((prev) => {
      const row = prev[moduleKey];
      const allOn = Boolean(
        row && row.can_view && row.can_create && row.can_update && row.can_delete,
      );
      return {
        ...prev,
        [moduleKey]: {
          module_key: moduleKey,
          can_view: !allOn,
          can_create: !allOn,
          can_update: !allOn,
          can_delete: !allOn,
        },
      };
    });
    setPermDirty(true);
  };

  const savePermissions = () => {
    const payload = allModules
      .map((m) => permDraft[m.module_key])
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .filter((p) => p.can_view || p.can_create || p.can_update || p.can_delete)
      .map((p) => ({
        module_key: p.module_key,
        can_view: p.can_view,
        can_create: p.can_create,
        can_update: p.can_update,
        can_delete: p.can_delete,
      }));
    permissionsMutation.mutate(
      { permissions: payload },
      {
        onSuccess: () => {
          toast.success("Permissions updated. Changes apply to the employee's next requests.");
          setPermDirty(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  if (isLoading) return <PageLoader label="Loading employee profile..." />;
  if (isError || !employee) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/hrm/employees"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" /> Back to employees
        </Link>
        <ErrorBanner
          message={getApiErrorMessage(error, "Unable to load the employee profile.")}
        />
        <button
          type="button"
          onClick={() => refetch()}
          className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/hrm/employees"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" /> Back to employees
      </Link>

      <PageHeader
        title={employee.full_name}
        description={`${employee.designation ?? "No designation"} · ${employee.department ?? "No department"} · ${employee.employee_code ?? "No code"}`}
        actions={
          canUpdateEmployee ? (
            <button
              type="button"
              onClick={openProfile}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              <Pencil className="size-4" /> Edit Profile
            </button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Current Gross Salary"
          value={money(currentGross, latestRevision?.currency ?? "BDT")}
          sub={
            latestRevision
              ? `Effective ${formatDate(latestRevision.effective_from)}`
              : "Legacy salary on profile"
          }
          icon={BadgeDollarSign}
        />
        <StatCard
          label="Employment"
          value={humanize(employee.employment_type)}
          sub={`Joined ${formatDate(employee.joined_at)}`}
          icon={Briefcase}
          tone="info"
        />
        <StatCard
          label="Status"
          value={humanize(employee.status)}
          sub={
            employee.termination_date
              ? `Terminated ${formatDate(employee.termination_date)}`
              : "Currently in workforce"
          }
          icon={UserCog}
          tone={employee.status === "active" ? "success" : employee.status === "on_leave" ? "warning" : "danger"}
        />
        <StatCard
          label="Salary Revisions"
          value={revisionsSorted.length}
          sub="Historical compensation records"
          icon={TrendingUp}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card title="Employee Profile" description="Job, contact and account details" className="xl:col-span-2">
          <dl className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            <InfoRow icon={Mail} label="Email" value={employee.email} />
            <InfoRow icon={Phone} label="Phone" value={employee.phone || "—"} />
            <InfoRow icon={UserCog} label="Employee Code" value={employee.employee_code || "—"} />
            <InfoRow icon={Briefcase} label="Department" value={employee.department || "—"} />
            <InfoRow icon={Briefcase} label="Designation" value={employee.designation || "—"} />
            <InfoRow icon={MapPin} label="Work Location" value={employee.work_location || "—"} />
            <InfoRow
              icon={MapPin}
              label="Present Address"
              value={employee.present_address || "—"}
            />
            <InfoRow icon={CalendarDays} label="Joined" value={formatDate(employee.joined_at)} />
            <InfoRow icon={CalendarDays} label="Termination Date" value={formatDate(employee.termination_date)} />
            <InfoRow
              icon={ShieldCheck}
              label="Login Account"
              value={`${employee.user_role ?? "employee"} · ${employee.user_is_active ? "Active" : "Disabled"} · ${employee.user_is_verified ? "Verified" : "Unverified"}`}
            />
            <InfoRow
              icon={CalendarDays}
              label="Last Login"
              value={
                employee.user_last_login_at
                  ? formatDateTime(employee.user_last_login_at)
                  : "Never logged in"
              }
            />
            <InfoRow icon={CalendarDays} label="Created At" value={formatDateTime(employee.created_at)} />
            <InfoRow icon={CalendarDays} label="Updated At" value={formatDateTime(employee.updated_at)} />
          </dl>
        </Card>

        <Card
          title="Salary Structure"
          description="Latest effective revision"
          actions={
            canUpdateEmployee ? (
              <button
                type="button"
                onClick={openRevision}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-ink/15 px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-nav"
              >
                <Plus className="size-3.5" /> New Revision
              </button>
            ) : null
          }
        >
          {latestRevision ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 rounded-lg bg-nav/60 px-3 py-2.5">
                <span className="text-xs text-muted">Gross monthly</span>
                <span className="text-sm font-semibold text-ink tabular-nums">
                  {money(currentGross, latestRevision.currency)}
                </span>
              </div>
              <dl className="space-y-2 text-xs">
                <SalaryLine label="Basic" value={latestRevision.basic_salary} currency={latestRevision.currency} />
                <SalaryLine label="House rent" value={latestRevision.house_rent_allowance} currency={latestRevision.currency} />
                <SalaryLine label="Medical" value={latestRevision.medical_allowance} currency={latestRevision.currency} />
                <SalaryLine label="Transport" value={latestRevision.transport_allowance} currency={latestRevision.currency} />
                <SalaryLine label="Other allowances" value={latestRevision.other_allowances} currency={latestRevision.currency} />
              </dl>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Badge tone="info">{humanize(latestRevision.change_type)}</Badge>
                <span className="text-[11px] text-muted">
                  Effective {formatDate(latestRevision.effective_from)}
                </span>
              </div>
              {latestRevision.reason ? (
                <p className="text-xs text-muted">{latestRevision.reason}</p>
              ) : null}
            </div>
          ) : (
            <EmptyState
              title="No salary revision yet"
              description="Record the first salary structure revision to drive payroll calculations."
              icon={BadgeDollarSign}
            />
          )}
        </Card>
      </div>

      <Card
        title="Work Schedule"
        description="Employee-specific employment type, shift, working days and effective working time used by attendance and payroll"
      >
        {workConfig?.effective_shift?.startTime && workConfig.effective_shift.endTime ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <InfoRow
              icon={Briefcase}
              label="Employment type"
              value={humanize(workConfig.employment_type)}
            />
            <InfoRow
              icon={CalendarDays}
              label="Assigned shift"
              value={
                workConfig.effective_shift.shiftName ??
                (workConfig.effective_shift.source === "custom" ? "Custom schedule" : "—")
              }
            />
            <InfoRow
              icon={CalendarDays}
              label="Working days"
              value={formatWorkingDays(workConfig.working_days, "Policy default")}
            />
            <InfoRow
              icon={CalendarDays}
              label="Weekend"
              value={formatWorkingDays(workConfig.weekend_days, "Not configured")}
            />
            <InfoRow
              icon={Pencil}
              label="Override source"
              value={
                workConfig.effective_shift.source === "employee_override"
                  ? "Employee-specific override"
                  : workConfig.effective_shift.source === "custom"
                    ? "Custom times"
                    : "Shift template"
              }
            />
            <InfoRow
              icon={CalendarDays}
              label="Effective start – end"
              value={`${formatTime(workConfig.effective_shift.startTime)} – ${formatTime(
                workConfig.effective_shift.endTime,
              )}${workConfig.effective_shift.crossesMidnight ? " (+1 day)" : ""}`}
            />
            <InfoRow
              icon={CalendarDays}
              label="Break"
              value={`${workConfig.effective_shift.breakMinutes} min${
                workConfig.effective_shift.breakOverridden ? " (override)" : ""
              }`}
            />
            <InfoRow
              icon={CalendarDays}
              label="Scheduled working time"
              value={`${Math.floor(
                Number(workConfig.effective_shift.dailyWorkingMinutes ?? 0) / 60,
              )}h ${
                Number(workConfig.effective_shift.dailyWorkingMinutes ?? 0) % 60
              }m / day`}
            />
            <InfoRow
              icon={ShieldCheck}
              label="Custom times"
              value={
                workConfig.effective_shift.timeOverridden
                  ? "Employee-specific start/end override"
                  : "Inherited from assigned shift"
              }
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            <span>
              No work schedule configured yet. Attendance and payroll fall back to the payroll
              policy until a shift and working days are assigned.
            </span>
            {canUpdateEmployee ? (
              <button
                type="button"
                onClick={openProfile}
                className="cursor-pointer rounded-md bg-white px-3 py-1.5 text-xs font-medium text-amber-800"
              >
                Configure schedule
              </button>
            ) : null}
          </div>
        )}
      </Card>

      <Card
        title="Salary History & Promotions"
        description="Append-only compensation revisions used for payroll snapshots"
      >
        <div className="mb-4 rounded-lg border border-ink/8 bg-nav/30 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="From date">
              <input
                type="date"
                value={historyFrom}
                onChange={(e) => {
                  setHistoryFrom(e.target.value);
                  setHistoryPage(1);
                }}
                className={inputClass}
              />
            </Field>
            <Field label="To date">
              <input
                type="date"
                value={historyTo}
                onChange={(e) => {
                  setHistoryTo(e.target.value);
                  setHistoryPage(1);
                }}
                className={inputClass}
              />
            </Field>
            <Field label="Revision type">
              <select
                value={historyType}
                onChange={(e) => {
                  setHistoryType(e.target.value as typeof historyType);
                  setHistoryPage(1);
                }}
                className={selectClass}
              >
                <option value="">All types</option>
                {HISTORY_CHANGE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {humanize(t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Department">
              <select
                value={historyDepartment}
                onChange={(e) => {
                  setHistoryDepartment(e.target.value);
                  setHistoryPage(1);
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
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => {
                  setHistoryFrom("");
                  setHistoryTo("");
                  setHistoryType("");
                  setHistoryDepartment("");
                  setHistoryPage(1);
                }}
                className="w-full cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-nav"
              >
                Reset Filters
              </button>
            </div>
          </div>
        </div>
        {historyError ? (
          <div className="mb-4">
            <ErrorBanner
              message={getApiErrorMessage(historyErrorObj, "Unable to load salary history.")}
            />
          </div>
        ) : null}
        {historyLoading && !historyData ? (
          <p className="py-8 text-center text-xs text-muted">Loading salary history...</p>
        ) : historyRevisions.length === 0 ? (
          <EmptyState
            title="No revisions found"
            description={
              historyFrom || historyTo || historyType || historyDepartment
                ? "Try changing or resetting the salary history filters."
                : "Adding a revision preserves the full compensation timeline."
            }
            icon={TrendingUp}
          />
        ) : (
          <>
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5">Effective From</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5 text-right">Basic</th>
                  <th className="px-4 py-2.5 text-right">Allowances</th>
                  <th className="px-4 py-2.5 text-right">Gross</th>
                  <th className="px-4 py-2.5">Designation / Dept</th>
                  <th className="px-4 py-2.5">Reason</th>
                  <th className="px-4 py-2.5">Created At</th>
                  <th className="px-4 py-2.5">Updated At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {historyRevisions.map((r) => {
                  const gross =
                    Number(r.basic_salary) +
                    Number(r.house_rent_allowance) +
                    Number(r.medical_allowance) +
                    Number(r.transport_allowance) +
                    Number(r.other_allowances);
                  const isCurrent = r.id === latestRevision?.id;
                  return (
                    <tr key={r.id} className={isCurrent ? "bg-emerald-50/30" : "hover:bg-nav/40"}>
                      <td className="px-4 py-3 text-xs font-medium text-ink whitespace-nowrap">
                        {formatDate(r.effective_from)}
                        {isCurrent ? (
                          <span className="ml-2 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] text-emerald-700">
                            Current
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={r.change_type === "promotion" ? "info" : r.change_type === "increment" ? "success" : r.change_type === "decrement" ? "danger" : "neutral"}>
                          {humanize(r.change_type)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-ink tabular-nums">
                        {money(r.basic_salary, r.currency)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-ink tabular-nums">
                        {money(
                          Number(r.house_rent_allowance) +
                            Number(r.medical_allowance) +
                            Number(r.transport_allowance) +
                            Number(r.other_allowances),
                          r.currency,
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold text-ink tabular-nums">
                        {money(gross, r.currency)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {[r.designation, r.department].filter(Boolean).join(" · ") || "—"}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3 text-xs text-muted" title={r.reason ?? undefined}>
                        {r.reason || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                        {formatDateTime(r.created_at)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                        {r.updated_at ? formatDateTime(r.updated_at) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {historyPagination ? (
            <div className="mt-4">
              <Pagination
                page={historyPagination.page}
                totalPages={historyPagination.totalPages}
                total={historyPagination.total}
                limit={historyLimit}
                onPageChange={setHistoryPage}
                onLimitChange={(l) => {
                  setHistoryLimit(l);
                  setHistoryPage(1);
                }}
                limitOptions={[10, 20, 50]}
                itemLabel="revisions"
              />
            </div>
          ) : null}
          </>
        )}
      </Card>

      <Card
        title="Permissions"
        description="Granular module permissions. Admins always have full access; employees only receive what is granted here."
        actions={
          canUpdatePermissions ? (
            <button
              type="button"
              onClick={savePermissions}
              disabled={!permDirty || permissionsMutation.isPending}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-50"
            >
              <Save className="size-4" />
              {permissionsMutation.isPending ? "Saving..." : "Save Permissions"}
            </button>
          ) : null
        }
      >
        {savedPermissions.length === 0 ? (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            <KeyRound className="mt-0.5 size-4 shrink-0" />
            This employee has no permissions yet. They can still use the personal employee workspace.
          </div>
        ) : null}

        <div className="space-y-6">
          <PermissionGroup
            title="HRM Modules"
            description="Workforce management tools inside the admin HRM workspace"
            modules={HRM_PERMISSION_MODULES}
            draft={permDraft}
            canEdit={canUpdatePermissions}
            onToggle={togglePermission}
            onToggleAll={toggleModuleAll}
          />
          <PermissionGroup
            title="Storefront Modules"
            description="Existing ecommerce management sections"
            modules={ECOMMERCE_PERMISSION_MODULES}
            draft={permDraft}
            canEdit={canUpdatePermissions}
            onToggle={togglePermission}
            onToggleAll={toggleModuleAll}
          />
        </div>
      </Card>

      {/* Edit Profile Modal */}
      <Modal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Edit Employee Profile"
        description="Update job details, employment status and work schedule."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setProfileOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveProfile}
              disabled={updateMutation.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </button>
          </>
        }
      >
        {profile ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Employee code">
              <input
                value={profile.employee_code}
                onChange={(e) => setProfile({ ...profile, employee_code: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Department" hint="Pick a configured department or type a new one.">
              <>
                <input
                  value={profile.department}
                  onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                  className={inputClass}
                  list="detail-department-options"
                />
                <datalist id="detail-department-options">
                  {departments.map((d) => (
                    <option key={d.id} value={d.name} />
                  ))}
                </datalist>
              </>
            </Field>
            <Field label="Designation">
              <input
                value={profile.designation}
                onChange={(e) => setProfile({ ...profile, designation: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Employment type">
              <select
                value={profile.employment_type}
                onChange={(e) =>
                  setProfile({ ...profile, employment_type: e.target.value as HrmEmploymentType })
                }
                className={selectClass}
              >
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {humanize(t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select
                value={profile.status}
                onChange={(e) =>
                  setProfile({ ...profile, status: e.target.value as HrmEmployeeStatus })
                }
                className={selectClass}
              >
                {EMPLOYEE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {humanize(s)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Joined date">
              <input
                type="date"
                value={profile.joined_at}
                onChange={(e) => setProfile({ ...profile, joined_at: e.target.value })}
                className={inputClass}
              />
            </Field>
            {profile.status === "terminated" ? (
              <Field label="Termination date" required>
                <input
                  type="date"
                  value={profile.termination_date}
                  onChange={(e) => setProfile({ ...profile, termination_date: e.target.value })}
                  className={inputClass}
                />
              </Field>
            ) : null}
            <Field label="Work location" className="sm:col-span-2">
              <input
                value={profile.work_location}
                onChange={(e) => setProfile({ ...profile, work_location: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Present address" className="sm:col-span-2">
              <textarea
                rows={2}
                value={profile.present_address}
                onChange={(e) => setProfile({ ...profile, present_address: e.target.value })}
                className={inputClass}
                placeholder="Current residential address"
              />
            </Field>
            <div className="sm:col-span-2">
              <WorkScheduleFields
                value={profile.work}
                onChange={(work) => setProfile({ ...profile, work })}
                shifts={shifts}
              />
            </div>
            <div className="rounded-lg border border-ink/8 bg-nav/40 px-4 py-3 text-xs text-muted sm:col-span-2">
              Login account status and role are managed from{" "}
              <Link href="/admin/users" className="font-medium text-ink underline">
                All Users
              </Link>
              . Terminating an employee blocks HRM self-service requests.
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Salary revision modal */}
      <Modal
        open={revisionOpen}
        onClose={() => setRevisionOpen(false)}
        title="Add Salary Revision"
        description="Revisions are appended to history and become effective from the chosen date."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRevisionOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveRevision}
              disabled={revisionMutation.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {revisionMutation.isPending ? "Saving..." : "Save Revision"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Effective from" required>
              <input
                type="date"
                value={revision.effective_from}
                onChange={(e) => setRevision({ ...revision, effective_from: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Change type" required>
              <select
                value={revision.change_type}
                onChange={(e) =>
                  setRevision({
                    ...revision,
                    change_type: e.target.value as SalaryRevisionPayload["change_type"],
                  })
                }
                className={selectClass}
              >
                {CHANGE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {humanize(t)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Basic salary" required>
              <input
                type="number"
                min="0"
                step="0.01"
                value={revision.basic_salary}
                onChange={(e) => setRevision({ ...revision, basic_salary: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Currency" required>
              <CurrencySelect
                value={revision.currency}
                onChange={(code) => setRevision({ ...revision, currency: code })}
                disabled={revisionMutation.isPending}
              />
            </Field>
            <Field label="House rent allowance">
              <input
                type="number"
                min="0"
                step="0.01"
                value={revision.house_rent_allowance}
                onChange={(e) => setRevision({ ...revision, house_rent_allowance: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Medical allowance">
              <input
                type="number"
                min="0"
                step="0.01"
                value={revision.medical_allowance}
                onChange={(e) => setRevision({ ...revision, medical_allowance: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Transport allowance">
              <input
                type="number"
                min="0"
                step="0.01"
                value={revision.transport_allowance}
                onChange={(e) => setRevision({ ...revision, transport_allowance: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Other allowances">
              <input
                type="number"
                min="0"
                step="0.01"
                value={revision.other_allowances}
                onChange={(e) => setRevision({ ...revision, other_allowances: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Designation" required>
              <input
                value={revision.designation}
                onChange={(e) => setRevision({ ...revision, designation: e.target.value })}
                className={inputClass}
                placeholder="e.g. Senior Software Engineer"
              />
            </Field>
            <Field label="Department" required hint="Loaded from the Department API">
              <select
                value={revision.department}
                onChange={(e) => setRevision({ ...revision, department: e.target.value })}
                className={selectClass}
              >
                <option value="">Select department</option>
                {revision.department &&
                !departments.some((d) => d.name === revision.department) ? (
                  <option value={revision.department}>{revision.department}</option>
                ) : null}
                {departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Reason / note" className="sm:col-span-2">
              <textarea
                rows={2}
                value={revision.reason}
                onChange={(e) => setRevision({ ...revision, reason: e.target.value })}
                className={inputClass}
                placeholder="e.g. Annual appraisal increment"
              />
            </Field>
          </div>
          <div className="flex items-center justify-between rounded-lg bg-nav/60 px-4 py-3 text-sm">
            <span className="text-xs text-muted">New gross salary</span>
            <span className="font-semibold text-ink tabular-nums">
              {money(revisionGross, revision.currency || "BDT")}
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-nav text-muted">
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] text-muted">{label}</dt>
        <dd className="mt-0.5 text-sm font-medium break-words text-ink">{value}</dd>
      </div>
    </div>
  );
}

function SalaryLine({
  label,
  value,
  currency,
}: {
  label: string;
  value: string | number;
  currency: string;
}) {
  const money = useMoney();
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink tabular-nums">{money(value, currency)}</span>
    </div>
  );
}

function PermissionGroup({
  title,
  description,
  modules,
  draft,
  canEdit,
  onToggle,
  onToggleAll,
}: {
  title: string;
  description: string;
  modules: HrmPermissionModuleDefinition[];
  draft: PermissionDraft;
  canEdit: boolean;
  onToggle: (
    moduleKey: HrmModuleKey,
    key: keyof Pick<EmployeePermission, "can_view" | "can_create" | "can_update" | "can_delete">,
  ) => void;
  onToggleAll: (moduleKey: HrmModuleKey) => void;
}) {
  return (
    <div>
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <p className="text-xs text-muted">{description}</p>
      </div>
      <div className="overflow-x-auto rounded-lg border border-ink/8">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
            <tr>
              <th className="px-4 py-2.5">Module</th>
              {ACTION_COLUMNS.map((col) => (
                <th key={col.key} className="px-3 py-2.5 text-center">
                  {col.label}
                </th>
              ))}
              <th className="px-3 py-2.5 text-center">All</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {modules.map((mod) => {
              const row = draft[mod.module_key] ?? {
                module_key: mod.module_key,
                can_view: false,
                can_create: false,
                can_update: false,
                can_delete: false,
              };
              const allOn = row.can_view && row.can_create && row.can_update && row.can_delete;
              return (
                <tr key={mod.module_key} className="hover:bg-nav/30">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-ink">{mod.label}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{mod.description}</p>
                  </td>
                  {ACTION_COLUMNS.map((col) => (
                    <td key={col.key} className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        aria-label={`${mod.label} ${col.label}`}
                        checked={row[col.key]}
                        disabled={!canEdit}
                        onChange={() => onToggle(mod.module_key, col.key)}
                        className="size-4 cursor-pointer accent-ink disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </td>
                  ))}
                  <td className="px-3 py-3 text-center">
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => onToggleAll(mod.module_key)}
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/12 text-ink hover:bg-nav disabled:cursor-not-allowed disabled:opacity-50"
                      title={allOn ? "Clear all" : "Grant all"}
                    >
                      {allOn ? <Check className="size-3.5" /> : "All"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminHrmEmployeeDetailClient({ id }: { id: string }) {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_employees">
      <EmployeeDetailContent id={id} />
    </PermissionGate>
    </Suspense>
  );
}
