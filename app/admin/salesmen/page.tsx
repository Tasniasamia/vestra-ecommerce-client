"use client";

import Link from "next/link";
import { Suspense, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Settings2,
  Trash2,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  PageLoader,
  ProgressBar,
  StatCard,
  inputClass,
} from "@/components/hrm/ui";
import {
  AdminCustomersPanel,
  AdminFollowupsPanel,
  SalesmanStatusBadge,
} from "@/components/salesman/AdminPanels";
import { PeriodFilter } from "@/components/salesman/SalesmanShared";
import {
  useAdminSalesmen,
  useAdminSalesmenDirectory,
  useAssignSalesman,
  useRemoveSalesman,
  useSalesmanCandidates,
  useAdminSalesmanSettings,
  useUpdateAdminSalesmanSettings,
} from "@/hooks/api/use-salesman";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDateTime } from "@/lib/hrm-format";
import type {
  SalesmanLeaderboardRow,
  SalesmanPerformanceSettings,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

type PageTab = "overview" | "followups" | "customers" | "settings";

const TABS: Array<{ key: PageTab; label: string }> = [
  { key: "overview", label: "Salesmen & Performance" },
  { key: "followups", label: "All Follow-ups" },
  { key: "customers", label: "All Customers" },
  { key: "settings", label: "Scoring Settings" },
];

function SettingsForm({ settings }: { settings: SalesmanPerformanceSettings }) {
  const [form, setForm] = useState({
    onboarding_weight: String(settings.onboarding_weight),
    confirmation_weight: String(settings.confirmation_weight),
    followup_weight: String(settings.followup_weight),
    attendance_weight: String(settings.attendance_weight),
    onboarding_target: String(settings.onboarding_target),
  });
  const update = useUpdateAdminSalesmanSettings();

  const numbers = {
    onboarding_weight: Number(form.onboarding_weight),
    confirmation_weight: Number(form.confirmation_weight),
    followup_weight: Number(form.followup_weight),
    attendance_weight: Number(form.attendance_weight),
    onboarding_target: Number(form.onboarding_target),
  };
  const weightSum =
    (Number.isFinite(numbers.onboarding_weight) ? numbers.onboarding_weight : 0) +
    (Number.isFinite(numbers.confirmation_weight) ? numbers.confirmation_weight : 0) +
    (Number.isFinite(numbers.followup_weight) ? numbers.followup_weight : 0) +
    (Number.isFinite(numbers.attendance_weight) ? numbers.attendance_weight : 0);
  const sumValid = Math.abs(weightSum - 1) <= 0.001;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!sumValid) {
      toast.error("The four weights must sum to 1.00.");
      return;
    }
    if (!Number.isInteger(numbers.onboarding_target) || numbers.onboarding_target < 1) {
      toast.error("Onboarding target must be a positive whole number.");
      return;
    }
    update.mutate(numbers, {
      onSuccess: () => toast.success("Salesman performance settings updated."),
      onError: (err) =>
        toast.error(getApiErrorMessage(err, "Could not update performance settings.")),
    });
  };

  const fields: Array<{
    key: "onboarding_weight" | "confirmation_weight" | "followup_weight" | "attendance_weight";
    label: string;
    hint: string;
  }> = [
    {
      key: "onboarding_weight",
      label: "Onboarding weight",
      hint: "Weight of verified new customer onboarding (0–1).",
    },
    {
      key: "confirmation_weight",
      label: "Order confirmation weight",
      hint: "Weight of order confirmation rate (0–1).",
    },
    {
      key: "followup_weight",
      label: "Follow-up weight",
      hint: "Weight of follow-up completion rate (0–1).",
    },
    {
      key: "attendance_weight",
      label: "Attendance weight",
      hint: "Weight of the existing HRM attendance score (0–1).",
    },
  ];

  return (
    <Card
      title="Scoring settings"
      description="The overall salesman score is a weighted sum of four components. Weights must sum to exactly 1.00. Every component score is derived from recorded data — never entered manually."
    >
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {fields.map((field) => (
            <Field key={field.key} label={field.label} hint={field.hint} required>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={form[field.key]}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                className={inputClass}
                required
              />
            </Field>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label="Onboarding target"
            hint="Verified new customers expected per period; onboarding score = min(100, new/target × 100)."
            required
          >
            <input
              type="number"
              step="1"
              min="1"
              value={form.onboarding_target}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, onboarding_target: e.target.value }))
              }
              className={inputClass}
              required
            />
          </Field>
          <div className="flex items-end">
            <div
              className={cn(
                "w-full rounded-lg border px-3.5 py-2.5 text-xs",
                sumValid
                  ? "border-emerald-600/20 bg-emerald-50 text-emerald-800"
                  : "border-rose-600/20 bg-rose-50 text-rose-700",
              )}
            >
              <p className="m-0 font-medium">
                Weight sum: {weightSum.toFixed(2)} {sumValid ? "✓" : "— must equal 1.00"}
              </p>
              <p className="m-0 mt-1 text-[11px] opacity-80">
                Effective weights are normalised if the stored values differ slightly.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-lg bg-nav/60 px-3.5 py-3 text-[11px] leading-relaxed text-muted">
          <p className="m-0 font-medium text-ink">Formula &amp; definitions</p>
          <p className="m-0 mt-1">
            overall_score = min(100, new_customers / onboarding_target × 100) × onboarding_weight +
            confirmation_rate × confirmation_weight + followup_completion_rate × followup_weight +
            hrm_attendance_score × attendance_weight.
          </p>
          <ul className="m-0 mt-1.5 list-disc space-y-0.5 pl-4">
            <li>
              confirmation_rate = confirmed / (confirmed + pending + cancelled) × 100 (confirmed =
              orders the salesman confirmed in the period; pending/cancelled = orders assigned to
              them in the period that were never confirmed).
            </li>
            <li>
              followup_completion_rate = completed / (completed + pending) × 100 among follow-ups
              scheduled in the period.
            </li>
            <li>
              attendance_score = existing HRM performance score for the same period (scheduled vs
              actual hours, late arrivals, early departures, absence, approved leave).
            </li>
            <li>Rates are 0 when the denominator is 0; each order, follow-up and customer is counted once.</li>
          </ul>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={update.isPending}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-ink/90 disabled:opacity-60"
          >
            {update.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            {update.isPending ? "Saving..." : "Save settings"}
          </button>
        </div>
      </form>
    </Card>
  );
}

function SettingsTab() {
  const { data, isLoading, isError, error } = useAdminSalesmanSettings();
  if (isLoading) return <PageLoader label="Loading scoring settings..." />;
  if (isError || !data) {
    return (
      <ErrorBanner message={getApiErrorMessage(error, "Unable to load scoring settings.")} />
    );
  }
  return (
    <SettingsForm
      key={`${data.updated_at ?? "initial"}-${data.onboarding_target}-${data.onboarding_weight}`}
      settings={data}
    />
  );
}

function AdminSalesmenContent() {
  const [tab, setTab] = useState<PageTab>("overview");
  const [period, setPeriod] = useState({ from: "", to: "" });
  const [search, setSearch] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [removing, setRemoving] = useState<SalesmanLeaderboardRow | null>(null);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  const params = {
    ...(period.from ? { from: period.from } : {}),
    ...(period.to ? { to: period.to } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  };
  const { data, isLoading, isError, error, refetch, isFetching } =
    useAdminSalesmen(params);
  const directory = useAdminSalesmenDirectory({ enabled: tab !== "overview" });
  const candidates = useSalesmanCandidates();
  const assign = useAssignSalesman();
  const remove = useRemoveSalesman();

  const salesmen = data?.leaderboard ?? [];
  const directoryList = directory.data ?? [];
  const assignable = (candidates.data ?? []).filter(
    (c) => !c.is_salesman && c.status !== "terminated" && c.user_is_active && c.user_role === "employee",
  );

  const handleAssign = (employeeId: string, name: string) => {
    setAssigningId(employeeId);
    assign.mutate(
      { employeeId },
      {
        onSuccess: () => {
          toast.success(
            `${name} is now a salesman. Salesman workspace + orders permissions were granted.`,
          );
          setAssignOpen(false);
          refetch();
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Could not assign salesman responsibility.")),
        onSettled: () => setAssigningId(null),
      },
    );
  };

  const handleRemove = () => {
    if (!removing) return;
    const name = removing.salesman.full_name;
    remove.mutate(
      { employeeId: removing.salesman.id },
      {
        onSuccess: () => {
          toast.success(`${name} is no longer a salesman. Historical records are preserved.`);
          setRemoving(null);
          refetch();
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Could not remove salesman responsibility.")),
      },
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Salesman Management"
        description="Designate employees as salesmen, monitor performance, inspect customers/orders/follow-ups and configure transparent scoring."
        actions={
          <>
            {tab === "overview" && (
              <>
                <PeriodFilter from={period.from} to={period.to} onChange={setPeriod} />
                <button
                  type="button"
                  onClick={() => refetch()}
                  disabled={isFetching}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
                >
                  <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
                  Refresh
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setAssignOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-ink/90"
            >
              <UserPlus className="size-3.5" /> Assign salesman
            </button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5 rounded-lg border border-ink/8 bg-nav/60 p-1" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={cn(
              "cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium transition-colors",
              tab === item.key ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          {isError ? (
            <ErrorBanner
              message={getApiErrorMessage(error, "Unable to load salesman performance.")}
            />
          ) : isLoading || !data ? (
            <PageLoader label="Loading salesmen..." />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Designated salesmen"
                  value={data.total_salesmen}
                  sub={`Period ${data.period.from} → ${data.period.to}`}
                  icon={Users}
                  tone="info"
                />
                <StatCard
                  label="Average overall score"
                  value={`${data.average_score.toFixed(1)} / 100`}
                  sub="Across all designated salesmen"
                  icon={Trophy}
                  tone="success"
                />
                <StatCard
                  label="Onboarding target"
                  value={data.scoring.onboarding_target}
                  sub="Verified new customers expected per period"
                  icon={UserPlus}
                  tone="neutral"
                />
                <StatCard
                  label="Scoring weights"
                  value={`${Math.round(data.scoring.configured_weights.onboarding * 100)} / ${Math.round(data.scoring.configured_weights.confirmation * 100)} / ${Math.round(data.scoring.configured_weights.followup * 100)} / ${Math.round(data.scoring.configured_weights.attendance * 100)}`}
                  sub="Onboarding / Confirmation / Follow-up / Attendance (%)"
                  icon={Settings2}
                  tone="neutral"
                />
              </div>

              <Card
                title="Salesmen performance leaderboard"
                description="Every score is derived from recorded data for the selected period (Asia/Dhaka dates). Click a salesman to inspect metric details."
                actions={
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search salesman..."
                    className={`${inputClass} w-56 py-1.5 text-xs`}
                  />
                }
              >
                {salesmen.length === 0 ? (
                  <EmptyState
                    title="No salesmen yet"
                    description="Designate an existing employee as a salesman to start tracking onboarding, order confirmations, follow-ups and attendance."
                    icon={Users}
                    action={
                      <button
                        type="button"
                        onClick={() => setAssignOpen(true)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-white"
                      >
                        <UserPlus className="size-3.5" /> Assign salesman
                      </button>
                    }
                  />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-ink/8">
                    <table className="w-full min-w-[1150px] border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                          <th className="px-3 py-2.5">#</th>
                          <th className="px-3 py-2.5">Salesman</th>
                          <th className="px-3 py-2.5">Overall score</th>
                          <th className="px-3 py-2.5">Onboarding</th>
                          <th className="px-3 py-2.5">Order confirmation</th>
                          <th className="px-3 py-2.5">Follow-ups</th>
                          <th className="px-3 py-2.5">Attendance (HRM)</th>
                          <th className="px-3 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {salesmen.map((row) => {
                          const s = row.salesman;
                          const active = s.status !== "terminated";
                          return (
                            <tr key={s.id} className="align-top">
                              <td className="px-3 py-3 text-xs font-medium text-muted tabular-nums">
                                {row.rank ?? "—"}
                              </td>
                              <td className="px-3 py-3">
                                <p className="m-0 font-medium text-ink">{s.full_name}</p>
                                <p className="m-0 mt-0.5 text-[11px] text-muted">{s.email}</p>
                                <p className="m-0 mt-0.5 text-[11px] text-muted">
                                  {s.employee_code || "No code"}
                                  {s.department ? ` · ${s.department}` : ""}
                                  {s.referral_code ? ` · ${s.referral_code}` : ""}
                                </p>
                                <div className="mt-1.5">
                                  <SalesmanStatusBadge active status={s.status} />
                                </div>
                              </td>
                              <td className="px-3 py-3">
                                <span className="text-base font-semibold text-ink tabular-nums">
                                  {row.overall_score.toFixed(1)}
                                </span>
                                <div className="mt-1.5 w-24">
                                  <ProgressBar value={row.overall_score} max={100} />
                                </div>
                              </td>
                              <td className="px-3 py-3 text-xs text-ink">
                                <span className="font-medium tabular-nums">
                                  {row.onboarding.new_customers} / {row.onboarding.target}
                                </span>
                                <p className="m-0 mt-0.5 text-[11px] text-muted">
                                  score {row.onboarding.score.toFixed(1)}
                                </p>
                              </td>
                              <td className="px-3 py-3 text-xs text-ink">
                                <span className="font-medium tabular-nums">
                                  {row.orders.confirmation_rate.toFixed(1)}%
                                </span>
                                <p className="m-0 mt-0.5 text-[11px] text-muted">
                                  {row.orders.confirmed_orders} confirmed · {row.orders.pending_orders} pending ·{" "}
                                  {row.orders.cancelled_orders} cancelled
                                </p>
                              </td>
                              <td className="px-3 py-3 text-xs text-ink">
                                <span className="font-medium tabular-nums">
                                  {row.followups.completion_rate.toFixed(1)}%
                                </span>
                                <p className="m-0 mt-0.5 text-[11px] text-muted">
                                  {row.followups.completed} completed · {row.followups.pending} pending ·{" "}
                                  {row.followups.overdue} overdue
                                </p>
                              </td>
                              <td className="px-3 py-3 text-xs text-ink">
                                <span className="font-medium tabular-nums">
                                  {row.attendance.score.toFixed(1)}
                                </span>
                                <p className="m-0 mt-0.5 text-[11px] text-muted">
                                  {row.attendance.present_days}/{row.attendance.scheduled_days} days ·{" "}
                                  {row.attendance.late_days} late · {row.attendance.absent_days} absent
                                </p>
                              </td>
                              <td className="px-3 py-3">
                                <div className="flex flex-col items-end gap-1.5">
                                  {active ? (
                                    <Link
                                      href={`/admin/salesmen/${s.id}`}
                                      className="inline-flex items-center gap-1 rounded-md border border-ink/15 bg-white px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-nav"
                                    >
                                      Inspect <ArrowRight className="size-3.5" />
                                    </Link>
                                  ) : (
                                    <span className="text-[11px] text-muted">Inactive</span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setRemoving(row)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-rose-600/20 bg-white px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50"
                                  >
                                    <Trash2 className="size-3.5" /> Remove
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              <div className="rounded-xl border border-ink/8 bg-nav/40 px-4 py-3 text-[11px] leading-relaxed text-muted">
                <span className="inline-flex items-start gap-1.5">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    {data.scoring.formula} Settings last updated{" "}
                    {data.scoring.updated_at
                      ? formatDateTime(data.scoring.updated_at)
                      : "with defaults"}.
                  </span>
                </span>
              </div>
            </>
          )}
        </>
      )}

      {tab === "followups" && <AdminFollowupsPanel salesmen={directoryList} />}
      {tab === "customers" && <AdminCustomersPanel salesmen={directoryList} />}
      {tab === "settings" && <SettingsTab />}

      {/* Assign salesman modal */}
      <Modal
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign salesman responsibility"
        description="Choose an existing employee to designate as a salesman. This grants the scoped Salesman workspace permission and orders access (view + update) without granting admin access."
      >
        {candidates.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted">
            <Loader2 className="size-4 animate-spin" /> Loading employees...
          </div>
        ) : candidates.isError ? (
          <ErrorBanner
            message={getApiErrorMessage(candidates.error, "Unable to load employees.")}
          />
        ) : assignable.length === 0 ? (
          <EmptyState
            title="No eligible employees"
            description="Every active employee already has salesman responsibility, or there are no active employee accounts yet."
            icon={Users}
          />
        ) : (
          <ul className="space-y-2">
            {assignable.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink/8 bg-nav/20 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="m-0 text-sm font-medium text-ink">{c.full_name}</p>
                  <p className="m-0 mt-0.5 text-xs text-muted">{c.email}</p>
                  <p className="m-0 mt-0.5 text-[11px] text-muted">
                    {c.employee_code || "No code"}
                    {c.department ? ` · ${c.department}` : ""}
                    {c.designation ? ` · ${c.designation}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAssign(c.id, c.full_name)}
                  disabled={assigningId === c.id}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-ink/90 disabled:opacity-60"
                >
                  {assigningId === c.id ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="size-3.5" />
                  )}
                  Assign
                </button>
              </li>
            ))}
          </ul>
        )}
      </Modal>

      {/* Remove salesman confirmation */}
      <Modal
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Remove salesman responsibility"
        description={
          removing
            ? `${removing.salesman.full_name} (${removing.salesman.email}) will lose the Salesman workspace.`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setRemoving(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={remove.isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-rose-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-800 disabled:opacity-60"
            >
              {remove.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Remove salesman
            </button>
          </>
        }
      >
        <ul className="m-0 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted">
          <li>
            Customer attributions, follow-ups, order confirmations and assignment history are{" "}
            <span className="font-medium text-ink">preserved</span> for audit and reporting.
          </li>
          <li>
            The <span className="font-medium text-ink">Salesman Workspace</span> permission is
            revoked.
          </li>
          <li>
            Orders access is revoked only if it was granted automatically by the salesman
            assignment — pre-existing employee permissions are preserved.
          </li>
        </ul>
      </Modal>
    </div>
  );
}

export default function AdminSalesmenPage() {
  return (
    <PermissionGate moduleKey="salesman">
      <Suspense fallback={<PageLoader label="Loading salesman management..." />}>
        <AdminSalesmenContent />
      </Suspense>
    </PermissionGate>
  );
}
