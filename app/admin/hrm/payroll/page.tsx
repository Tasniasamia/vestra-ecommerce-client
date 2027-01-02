"use client";

import { useMoney } from "@/hooks/use-money";
import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeDollarSign,
  CalendarRange,
  FileText,
  Plus,
  Settings2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCreatePayrollPolicy,
  useCreatePayrollRun,
  useDeletePayrollRun,
  useHrmPayrollPolicies,
  useHrmPayrollRuns,
} from "@/hooks/api/use-hrm";
import { useHrmCan, useHrmRole } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  currentYear,
  formatDate,
  humanize,
  monthLabel,
} from "@/lib/hrm-format";
import type {
  CreatePayrollPolicyPayload,
  PayrollRun,
  PayrollRunStatus,
} from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import { CurrencySelect } from "@/components/hrm/CurrencySelect";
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
  selectClass,
  statusTone,
  Tabs,
} from "@/components/hrm/ui";

const DAY_OPTIONS = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 0, label: "Sun" },
];

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => currentYear() - 1 + i);

interface PolicyForm {
  effective_from: string;
  currency: string;
  late_grace_minutes: string;
  early_leave_grace_minutes: string;
  late_penalty_amount: string;
  early_leave_penalty_amount: string;
  late_free_occurrences: string;
  late_deduction_method: "per_minute" | "flat_per_occurrence";
  absence_penalty_multiplier: string;
  unpaid_leave_penalty_multiplier: string;
  overtime_multiplier: string;
  weekly_off_days: number[];
  standard_workday_minutes: string;
  net_pay_floor_zero: boolean;
  notes: string;
}

const defaultPolicyForm = (): PolicyForm => ({
  effective_from: `${currentYear()}-01-01`,
  currency: "BDT",
  late_grace_minutes: "5",
  early_leave_grace_minutes: "5",
  late_penalty_amount: "0",
  early_leave_penalty_amount: "0",
  late_free_occurrences: "0",
  late_deduction_method: "per_minute",
  absence_penalty_multiplier: "1",
  unpaid_leave_penalty_multiplier: "1",
  overtime_multiplier: "1.5",
  weekly_off_days: [5, 6],
  standard_workday_minutes: "480",
  net_pay_floor_zero: true,
  notes: "",
});

function PayrollContent() {
  const money = useMoney();
  const canCreate = useHrmCan("hrm_payroll", "create");
  const { role } = useHrmRole();
  const canDeletePermission = useHrmCan("hrm_payroll", "delete");
  // Deleting payroll runs is admin-only; employees never see the delete action.
  const canDelete = role === "admin" && canDeletePermission;
  const [tab, setTab] = useState("runs");

  /* -------------------------------- Runs -------------------------------- */
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [yearFilter, setYearFilter] = useState<number | "">("");
  const [statusFilter, setStatusFilter] = useState<PayrollRunStatus | "">("");

  const runFilters = useMemo(
    () => ({
      page,
      limit,
      ...(yearFilter ? { year: yearFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    }),
    [page, limit, yearFilter, statusFilter],
  );

  const { data, isLoading, isError, error, refetch } = useHrmPayrollRuns(runFilters);
  const { data: policyData } = useHrmPayrollPolicies();
  const policies = policyData?.policies ?? [];
  const runs = data?.runs ?? [];
  const pagination = data?.pagination;

  const createRun = useCreatePayrollRun();
  const createPolicy = useCreatePayrollPolicy();
  const deleteRun = useDeletePayrollRun();

  const [deleteTarget, setDeleteTarget] = useState<PayrollRun | null>(null);

  const confirmDeleteRun = () => {
    if (!deleteTarget) return;
    deleteRun.mutate(deleteTarget.id, {
      onSuccess: (data) => {
        toast.success(
          data.result.mode === "archived"
            ? "This payroll run has completed payments, so it was archived to preserve the payment audit trail. It no longer appears in active payroll or payouts."
            : "Payroll run and its draft items/adjustments were deleted.",
        );
        setDeleteTarget(null);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const [runOpen, setRunOpen] = useState(false);
  const [runForm, setRunForm] = useState({
    year: currentYear(),
    month: new Date().getMonth() + 1,
    pay_date: "",
    policy_version_id: "",
    notes: "",
  });

  const openRun = () => {
    setRunForm({
      year: currentYear(),
      month: new Date().getMonth() + 1,
      pay_date: "",
      policy_version_id: "",
      notes: "",
    });
    setRunOpen(true);
  };

  const submitRun = () => {
    if (!runForm.year || !runForm.month) {
      toast.error("Select the payroll period.");
      return;
    }
    createRun.mutate(
      {
        year: Number(runForm.year),
        month: Number(runForm.month),
        ...(runForm.pay_date ? { pay_date: runForm.pay_date } : {}),
        ...(runForm.policy_version_id ? { policy_version_id: runForm.policy_version_id } : {}),
        ...(runForm.notes.trim() ? { notes: runForm.notes.trim() } : {}),
      },
      {
        onSuccess: (detail) => {
          toast.success(
            `Draft payroll run created for ${monthLabel(detail.run.period_year, detail.run.period_month)}. Calculate it to compute payslips.`,
          );
          setRunOpen(false);
          setTab("runs");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  /* ------------------------------ Policies ------------------------------ */
  const [policyOpen, setPolicyOpen] = useState(false);
  const [policyForm, setPolicyForm] = useState<PolicyForm>(defaultPolicyForm);

  const submitPolicy = () => {
    if (!policyForm.effective_from) {
      toast.error("Effective date is required.");
      return;
    }
    if (!policyForm.currency.trim()) {
      toast.error("Currency must be a 3-letter code (e.g. BDT).");
      return;
    }
    const num = (v: string) => Number(v || 0);
    const payload: CreatePayrollPolicyPayload = {
      effective_from: policyForm.effective_from,
      currency: policyForm.currency.trim().toUpperCase(),
      late_grace_minutes: Math.round(num(policyForm.late_grace_minutes)),
      early_leave_grace_minutes: Math.round(num(policyForm.early_leave_grace_minutes)),
      late_penalty_amount: num(policyForm.late_penalty_amount),
      early_leave_penalty_amount: num(policyForm.early_leave_penalty_amount),
      late_free_occurrences: Math.round(num(policyForm.late_free_occurrences)),
      late_deduction_method: policyForm.late_deduction_method,
      absence_penalty_multiplier: num(policyForm.absence_penalty_multiplier),
      unpaid_leave_penalty_multiplier: num(policyForm.unpaid_leave_penalty_multiplier),
      overtime_multiplier: num(policyForm.overtime_multiplier),
      weekly_off_days: policyForm.weekly_off_days,
      standard_workday_minutes: Math.round(num(policyForm.standard_workday_minutes)),
      net_pay_floor_zero: policyForm.net_pay_floor_zero,
      ...(policyForm.notes.trim() ? { notes: policyForm.notes.trim() } : {}),
    };
    createPolicy.mutate(payload, {
      onSuccess: () => {
        toast.success("Payroll policy version created.");
        setPolicyOpen(false);
        setPolicyForm(defaultPolicyForm());
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const toggleOffDay = (value: number) => {
    setPolicyForm((prev) => ({
      ...prev,
      weekly_off_days: prev.weekly_off_days.includes(value)
        ? prev.weekly_off_days.filter((d) => d !== value)
        : [...prev.weekly_off_days, value].sort((a, b) => a - b),
    }));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payroll"
        description="Configure policy versions, create monthly runs, calculate deductions from attendance and salary snapshots, add authorized adjustments, then approve for payouts."
        actions={
          canCreate ? (
            tab === "runs" ? (
              <button
                type="button"
                onClick={openRun}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
              >
                <Plus className="size-4" /> New Payroll Run
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPolicyForm(defaultPolicyForm());
                  setPolicyOpen(true);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
              >
                <Plus className="size-4" /> New Policy Version
              </button>
            )
          ) : null
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "runs", label: "Payroll Runs", count: pagination?.total },
          { id: "policies", label: "Policy Versions", count: policies.length },
        ]}
      />

      {tab === "runs" ? (
        <Card>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Field label="Year">
              <select
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value ? Number(e.target.value) : "");
                  setPage(1);
                }}
                className={selectClass}
              >
                <option value="">All years</option>
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as PayrollRunStatus | "");
                  setPage(1);
                }}
                className={selectClass}
              >
                <option value="">All statuses</option>
                {(["draft", "calculated", "approved", "paid", "cancelled"] as const).map((s) => (
                  <option key={s} value={s}>
                    {humanize(s)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex items-end sm:col-span-2">
              <button
                type="button"
                onClick={() => {
                  setYearFilter("");
                  setStatusFilter("");
                  setPage(1);
                }}
                className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
              >
                Reset Filters
              </button>
            </div>
          </div>

          {isError ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <ErrorBanner message={getApiErrorMessage(error, "Unable to load payroll runs.")} />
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
            <p className="py-12 text-center text-xs text-muted">Loading payroll runs...</p>
          ) : runs.length === 0 ? (
            <EmptyState
              title="No payroll runs yet"
              description={
                policies.length === 0
                  ? "Create a payroll policy version first, then create a monthly run."
                  : "Create a monthly payroll run to calculate payslips for eligible employees."
              }
              icon={BadgeDollarSign}
              action={
                canCreate ? (
                  <button
                    type="button"
                    onClick={() =>
                      policies.length === 0
                        ? (setTab("policies"),
                          setPolicyForm(defaultPolicyForm()),
                          setPolicyOpen(true))
                        : openRun()
                    }
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                  >
                    <Plus className="size-4" />
                    {policies.length === 0 ? "Create Policy" : "New Payroll Run"}
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Period</th>
                    <th className="px-4 py-2.5">Pay Date</th>
                    <th className="px-4 py-2.5">Policy</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Gross</th>
                    <th className="px-4 py-2.5 text-right">Deductions</th>
                    <th className="px-4 py-2.5 text-right">Net Payable</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {runs.map((run) => (
                    <tr key={run.id} className="hover:bg-nav/40">
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-ink">
                          {monthLabel(run.period_year, run.period_month)}
                        </p>
                        <p className="text-[11px] text-muted">
                          {formatDate(run.period_start)} – {formatDate(run.period_end)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                        {formatDate(run.pay_date)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted">
                        {run.policy_version ? `v${run.policy_version}` : "—"}
                        {run.item_count !== undefined ? ` · ${run.item_count} employees` : ""}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone(run.status)}>{humanize(run.status)}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-ink tabular-nums">
                        {money(run.total_gross, run.currency)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-ink tabular-nums">
                        {money(run.total_deductions, run.currency)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold text-ink tabular-nums">
                        {money(run.total_net, run.currency)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/admin/hrm/payroll/${run.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-ink/12 px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-nav"
                          >
                            Open <ArrowUpRight className="size-3" />
                          </Link>
                          {canDelete ? (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(run)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
                            >
                              <Trash2 className="size-3" /> Delete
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
              itemLabel="payroll runs"
            />
          ) : null}
        </Card>
      ) : (
        <div className="space-y-4">
          {policies.length === 0 ? (
            <Card>
              <EmptyState
                title="No payroll policy configured"
                description="A policy defines late/early penalties, grace periods, absence and unpaid-leave multipliers, overtime multiplier, weekly off days and the standard workday."
                icon={Settings2}
                action={
                  canCreate ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPolicyForm(defaultPolicyForm());
                        setPolicyOpen(true);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                    >
                      <Plus className="size-4" /> Create Policy Version
                    </button>
                  ) : undefined
                }
              />
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {policies.map((p, index) => (
                <Card
                  key={p.id}
                  title={`Version ${p.version}${index === 0 ? " · Latest" : ""}`}
                  description={`Effective from ${formatDate(p.effective_from)} · ${p.currency}`}
                  actions={
                    <Badge tone={index === 0 ? "success" : "neutral"}>
                      {index === 0 ? "Current" : "Historical"}
                    </Badge>
                  }
                >
                  <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                    <PolicyStat
                      label="Late deduction"
                      value={
                        p.late_deduction_method === "per_minute"
                          ? "Per minute (gross ÷ scheduled minutes)"
                          : `${money(p.late_penalty_amount, p.currency)} / occurrence`
                      }
                    />
                    <PolicyStat
                      label="Early leave penalty"
                      value={`${money(p.early_leave_penalty_amount, p.currency)}`}
                    />
                    <PolicyStat
                      label="Late free occurrences"
                      value={String(p.late_free_occurrences)}
                    />
                    <PolicyStat
                      label="Grace (late / early)"
                      value={`${p.late_grace_minutes}m / ${p.early_leave_grace_minutes}m`}
                    />
                    <PolicyStat
                      label="Absence multiplier"
                      value={`${p.absence_penalty_multiplier}x daily`}
                    />
                    <PolicyStat
                      label="Unpaid leave multiplier"
                      value={`${p.unpaid_leave_penalty_multiplier}x daily`}
                    />
                    <PolicyStat
                      label="Overtime multiplier"
                      value={`${p.overtime_multiplier}x`}
                    />
                    <PolicyStat
                      label="Standard workday"
                      value={`${p.standard_workday_minutes} min`}
                    />
                    <PolicyStat
                      label="Weekly off days"
                      value={
                        p.weekly_off_days.length === 0
                          ? "None"
                          : p.weekly_off_days
                              .map(
                                (d) =>
                                  DAY_OPTIONS.find((o) => o.value === d)?.label ?? String(d),
                              )
                              .join(", ")
                      }
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3 text-[11px] text-muted">
                    <ShieldCheck className="size-3.5" />
                    Net pay floor at zero:{" "}
                    <span className="font-medium text-ink">
                      {p.net_pay_floor_zero ? "Enabled" : "Disabled"}
                    </span>
                  </div>
                  {p.notes ? (
                    <p className="mt-2 rounded-lg bg-nav/60 px-3 py-2 text-[11px] text-muted">
                      {p.notes}
                    </p>
                  ) : null}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create run modal */}
      <Modal
        open={runOpen}
        onClose={() => setRunOpen(false)}
        title="New Payroll Run"
        description="Creates a draft run for the selected period. Calculation is a separate step and is idempotent while draft/calculated."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setRunOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitRun}
              disabled={createRun.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createRun.isPending ? "Creating..." : "Create Draft Run"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Year" required>
            <select
              value={runForm.year}
              onChange={(e) => setRunForm({ ...runForm, year: Number(e.target.value) })}
              className={selectClass}
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Month" required>
            <select
              value={runForm.month}
              onChange={(e) => setRunForm({ ...runForm, month: Number(e.target.value) })}
              className={selectClass}
            >
              {MONTHS.map((m) => (
                <option key={m} value={m}>
                  {monthLabel(runForm.year, m)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pay date (optional)" hint="Defaults to the month's configured pay day.">
            <input
              type="date"
              value={runForm.pay_date}
              onChange={(e) => setRunForm({ ...runForm, pay_date: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Policy version" hint="Leave auto to use the latest policy effective in this period.">
            <select
              value={runForm.policy_version_id}
              onChange={(e) => setRunForm({ ...runForm, policy_version_id: e.target.value })}
              className={selectClass}
            >
              <option value="">Auto (latest effective)</option>
              {policies.map((p) => (
                <option key={p.id} value={p.id}>
                  v{p.version} · effective {formatDate(p.effective_from)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Notes (optional)" className="sm:col-span-2">
            <textarea
              rows={2}
              value={runForm.notes}
              onChange={(e) => setRunForm({ ...runForm, notes: e.target.value })}
              className={inputClass}
              placeholder="Internal note for this payroll period"
            />
          </Field>
          {policies.length === 0 ? (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800 sm:col-span-2">
              No payroll policy exists yet. The server will reject run creation until a policy is
              configured.
            </p>
          ) : null}
        </div>
      </Modal>

      {/* Create policy modal */}
      <Modal
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        title="New Payroll Policy Version"
        description="Policies are immutable versions. Payroll runs snapshot the selected version so historical calculations remain reproducible."
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPolicyOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitPolicy}
              disabled={createPolicy.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createPolicy.isPending ? "Creating..." : "Create Policy Version"}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Effective from" required>
              <input
                type="date"
                value={policyForm.effective_from}
                onChange={(e) => setPolicyForm({ ...policyForm, effective_from: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Currency" required>
              <CurrencySelect
                value={policyForm.currency}
                onChange={(code) => setPolicyForm({ ...policyForm, currency: code })}
                disabled={createPolicy.isPending}
              />
            </Field>
            <Field label="Standard workday (minutes)">
              <input
                type="number"
                min="60"
                max="1440"
                value={policyForm.standard_workday_minutes}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, standard_workday_minutes: e.target.value })
                }
                className={inputClass}
              />
            </Field>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-medium text-ink">Weekly off days</p>
            <div className="flex flex-wrap gap-1.5">
              {DAY_OPTIONS.map((d) => {
                const on = policyForm.weekly_off_days.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleOffDay(d.value)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      on ? "bg-ink text-white" : "bg-nav text-muted hover:text-ink"
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Late grace (minutes)">
              <input
                type="number"
                min="0"
                max="240"
                value={policyForm.late_grace_minutes}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, late_grace_minutes: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Early leave grace (minutes)">
              <input
                type="number"
                min="0"
                max="240"
                value={policyForm.early_leave_grace_minutes}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, early_leave_grace_minutes: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Late free occurrences">
              <input
                type="number"
                min="0"
                max="100"
                value={policyForm.late_free_occurrences}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, late_free_occurrences: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field
              label="Late deduction method"
              hint="Per minute: monthly gross ÷ (standard workdays × daily minutes) × chargeable late minutes."
            >
              <select
                value={policyForm.late_deduction_method}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    late_deduction_method: e.target.value as "per_minute" | "flat_per_occurrence",
                  })
                }
                className={selectClass}
              >
                <option value="per_minute">Per minute of lateness</option>
                <option value="flat_per_occurrence">Flat penalty per occurrence</option>
              </select>
            </Field>
            <Field label="Late penalty amount (flat method)">
              <input
                type="number"
                min="0"
                step="0.01"
                value={policyForm.late_penalty_amount}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, late_penalty_amount: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Early leave penalty amount">
              <input
                type="number"
                min="0"
                step="0.01"
                value={policyForm.early_leave_penalty_amount}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, early_leave_penalty_amount: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Overtime multiplier">
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={policyForm.overtime_multiplier}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, overtime_multiplier: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Absence penalty multiplier">
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={policyForm.absence_penalty_multiplier}
                onChange={(e) =>
                  setPolicyForm({ ...policyForm, absence_penalty_multiplier: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Unpaid leave penalty multiplier">
              <input
                type="number"
                min="0"
                max="10"
                step="0.1"
                value={policyForm.unpaid_leave_penalty_multiplier}
                onChange={(e) =>
                  setPolicyForm({
                    ...policyForm,
                    unpaid_leave_penalty_multiplier: e.target.value,
                  })
                }
                className={inputClass}
              />
            </Field>
            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={policyForm.net_pay_floor_zero}
                  onChange={(e) =>
                    setPolicyForm({ ...policyForm, net_pay_floor_zero: e.target.checked })
                  }
                  className="size-3.5 cursor-pointer accent-ink"
                />
                Floor net pay at zero
              </label>
            </div>
          </div>

          <Field label="Notes (optional)">
            <textarea
              rows={2}
              value={policyForm.notes}
              onChange={(e) => setPolicyForm({ ...policyForm, notes: e.target.value })}
              className={inputClass}
              placeholder="Explain what changed in this policy version"
            />
          </Field>
        </div>
      </Modal>

      {/* Delete payroll run confirmation modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Payroll Run"
        description={
          deleteTarget
            ? `Delete the payroll run for ${monthLabel(deleteTarget.period_year, deleteTarget.period_month)}?`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteRun}
              disabled={deleteRun.isPending}
              className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleteRun.isPending ? "Deleting..." : "Delete Payroll Run"}
            </button>
          </>
        }
      >
        <div className="space-y-2.5 text-xs leading-relaxed text-muted">
          <p>This action checks the run&apos;s payment state before deleting:</p>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              If any payout for this run has a completed payment, the run is{" "}
              <span className="font-medium text-ink">archived</span> instead of erased so the
              payment ledger and audit trail stay intact. It will no longer appear in payroll
              lists, payslips or active payouts.
            </li>
            <li>
              If the run has no completed payments, it is{" "}
              <span className="font-medium text-ink">permanently deleted</span> along with its
              calculated items and adjustments. Any pending payouts are cancelled first.
            </li>
            <li>
              Employee profiles, salary history, attendance, leave and shift records are never
              deleted.
            </li>
          </ul>
        </div>
      </Modal>
    </div>
  );
}

function PolicyStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-nav/50 px-3 py-2.5">
      <p className="text-[10px] tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 text-xs font-medium text-ink">{value}</p>
    </div>
  );
}

export default function AdminHrmPayrollPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_payroll">
      <PayrollContent />
    </PermissionGate>
    </Suspense>
  );
}
