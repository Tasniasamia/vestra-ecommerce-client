"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeDollarSign,
  Banknote,
  Calculator,
  CheckCircle2,
  CircleSlash,
  FileSpreadsheet,
  Info,
  Plus,
  ReceiptText,
  RefreshCw,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  useAddPayrollAdjustment,
  useApprovePayrollRun,
  useCalculatePayrollRun,
  useCancelPayrollRun,
  useCreatePayout,
  useDeletePayrollAdjustment,
  useDeletePayrollRun,
  useHrmPayrollRun,
  usePayoutProviders,
  useVerifyStripePayout,
} from "@/hooks/api/use-hrm";
import { useHrmCan, useHrmRole } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDateTime,
  formatDays,
  formatDuration,
  formatMoney,
  humanize,
  makeIdempotencyKey,
  monthLabel,
} from "@/lib/hrm-format";
import type {
  PayrollItem,
  PayrollPayout,
  PayoutProviderCode,
} from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import { PayrollBreakdown } from "@/components/hrm/PayrollBreakdown";
import {
  normalizePayoutProviders,
  PayoutPaymentBadge,
  payoutPaymentStatusLabel,
  payoutProviderLabel,
} from "@/components/hrm/PayoutStatus";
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

function PayrollRunContent({ id }: { id: string }) {
  const router = useRouter();
  const { data, isLoading, isError, error, refetch } = useHrmPayrollRun(id);
  const canCreate = useHrmCan("hrm_payroll", "create");
  const canUpdate = useHrmCan("hrm_payroll", "update");
  const { role } = useHrmRole();
  const canDeletePermission = useHrmCan("hrm_payroll", "delete");
  // Deleting payroll runs is admin-only; employees never see the delete action.
  const canDelete = role === "admin" && canDeletePermission;
  const canPay = useHrmCan("hrm_payments", "create");
  const canVerifyPayout = useHrmCan("hrm_payments", "update");

  const calculateMutation = useCalculatePayrollRun();
  const approveMutation = useApprovePayrollRun();
  const cancelMutation = useCancelPayrollRun();
  const deleteRun = useDeletePayrollRun();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const addAdjustment = useAddPayrollAdjustment(id);
  const deleteAdjustment = useDeletePayrollAdjustment(id);
  const createPayout = useCreatePayout();
  const verifyStripePayout = useVerifyStripePayout();
  const { data: providersData } = usePayoutProviders();
  const payoutProviders = useMemo(
    () => normalizePayoutProviders(providersData?.providers),
    [providersData],
  );
  const stripeConfigured = Boolean(
    payoutProviders.find((p) => p.code === "stripe")?.configured,
  );

  const run = data?.run;
  const policy = data?.policy;
  const items = data?.items ?? [];
  const adjustments = data?.adjustments ?? [];
  const payouts = useMemo(() => data?.payouts ?? [], [data?.payouts]);

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    employee_id: "",
    kind: "addition" as "addition" | "deduction",
    label: "",
    amount: "",
    reason: "",
  });
  const adjustKeyRef = useState(() => makeIdempotencyKey("adj"))[0];

  const [breakdownItem, setBreakdownItem] = useState<PayrollItem | null>(null);

  const [payoutItem, setPayoutItem] = useState<PayrollItem | null>(null);
  const [payoutForm, setPayoutForm] = useState<{
    provider: PayoutProviderCode;
    destination_masked: string;
    note: string;
  }>({ provider: "cash", destination_masked: "", note: "" });
  const [payoutKey, setPayoutKey] = useState("");

  const itemsWithPayouts = useMemo(() => {
    const map = new Map<string, PayrollPayout>();
    for (const p of payouts) {
      if (!map.has(p.payroll_item_id) || p.status === "paid") {
        map.set(p.payroll_item_id, p);
      }
    }
    return map;
  }, [payouts]);

  const openAdjust = () => {
    setAdjustForm({
      employee_id: items[0]?.employee_id ?? "",
      kind: "addition",
      label: "",
      amount: "",
      reason: "",
    });
    setAdjustOpen(true);
  };

  const submitAdjustment = () => {
    if (!adjustForm.employee_id) {
      toast.error("Select an employee included in this run.");
      return;
    }
    if (!adjustForm.label.trim()) {
      toast.error("Adjustment label is required.");
      return;
    }
    const amount = Number(adjustForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Enter a positive adjustment amount.");
      return;
    }
    addAdjustment.mutate(
      {
        employee_id: adjustForm.employee_id,
        kind: adjustForm.kind,
        label: adjustForm.label.trim(),
        amount,
        ...(adjustForm.reason.trim() ? { reason: adjustForm.reason.trim() } : {}),
        idempotency_key: `${adjustKeyRef}-${Date.now()}`,
      },
      {
        onSuccess: (result) => {
          toast.success(
            result.duplicate
              ? "Duplicate request returned the existing adjustment."
              : "Adjustment added and payroll recalculated.",
          );
          setAdjustOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleCalculate = () => {
    calculateMutation.mutate(id, {
      onSuccess: () => toast.success("Payroll calculated from salary, attendance, leave and holidays."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleApprove = () => {
    if (
      !window.confirm(
        "Approve this calculated payroll run? Payslips become visible to employees and payouts can be created. Adjustments can no longer be edited.",
      )
    ) {
      return;
    }
    approveMutation.mutate(id, {
      onSuccess: () => toast.success("Payroll run approved. Employees were notified."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleCancel = () => {
    if (!window.confirm("Cancel this payroll run? This is blocked once active payouts exist.")) return;
    cancelMutation.mutate(id, {
      onSuccess: () => toast.success("Payroll run cancelled."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleDeleteRun = () => {
    deleteRun.mutate(id, {
      onSuccess: (data) => {
        toast.success(
          data.result.mode === "archived"
            ? "Payroll run has completed payments, so it was archived to preserve the payment ledger and audit trail."
            : "Payroll run and its draft items/adjustments were deleted.",
        );
        setDeleteOpen(false);
        router.push("/admin/hrm/payroll");
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const openPayout = (item: PayrollItem) => {
    setPayoutItem(item);
    setPayoutForm({
      provider: stripeConfigured ? "stripe" : "cash",
      destination_masked: "",
      note: "",
    });
    setPayoutKey(makeIdempotencyKey(`payout-${item.id}`));
  };

  const selectedPayoutProvider = payoutProviders.find(
    (p) => p.code === payoutForm.provider,
  );
  const selectedProviderConfigured = Boolean(selectedPayoutProvider?.configured);

  const submitPayout = () => {
    if (!payoutItem) return;
    if (!selectedProviderConfigured) {
      toast.error(
        payoutForm.provider === "stripe"
          ? "Stripe Checkout is not configured. Add Stripe credentials in payment settings or use Cash."
          : "The selected payout method is not available.",
      );
      return;
    }
    createPayout.mutate(
      {
        payroll_item_id: payoutItem.id,
        provider: payoutForm.provider,
        ...(payoutForm.destination_masked.trim()
          ? { destination_masked: payoutForm.destination_masked.trim() }
          : {}),
        ...(payoutForm.note.trim() ? { note: payoutForm.note.trim() } : {}),
        idempotency_key: payoutKey || makeIdempotencyKey(`payout-${payoutItem.id}`),
      },
      {
        onSuccess: (result) => {
          const payout = result.payout;
          if (payout.provider === "stripe") {
            const checkoutUrl = payout.stripe_checkout_url;
            if (payout.status === "pending" && checkoutUrl) {
              toast.message("Redirecting to Stripe Checkout to complete the payout...");
              window.location.assign(checkoutUrl);
              return;
            }
            if (payout.status === "paid") {
              toast.success("Payout is already verified as paid.");
            } else if (result.duplicate) {
              toast.message("Existing payout returned for this payroll item.");
            } else {
              toast.error(
                "Payout was created but no Stripe Checkout URL was returned. Verify its status before retrying.",
              );
            }
            setPayoutItem(null);
            return;
          }
          toast.success(
            result.duplicate
              ? "Existing cash payout returned for this payroll item."
              : "Cash payout created. A secure confirmation link was emailed to the employee. Awaiting employee confirmation.",
          );
          setPayoutItem(null);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleVerifyStripePayout = (payout: PayrollPayout) => {
    verifyStripePayout.mutate(payout.id, {
      onSuccess: (detail) => {
        if (detail.payout.status === "paid") {
          toast.success("Stripe payment verified. Payout marked as paid.");
        } else {
          toast.message(
            `Stripe status re-checked: ${payoutPaymentStatusLabel(
              detail.payout,
            )}. Payout was not marked paid.`,
          );
        }
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  if (isLoading) return <PageLoader label="Loading payroll run..." />;
  if (isError || !run) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/hrm/payroll"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" /> Back to payroll
        </Link>
        <ErrorBanner message={getApiErrorMessage(error, "Unable to load this payroll run.")} />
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

  const paidCount = items.filter((i) => i.status === "paid").length;
  const onHoldCount = items.filter((i) => i.status === "on_hold").length;
  const payoutPendingCount = payouts.filter((p) => p.status === "pending").length;
  const canEditAdjustments = run.status === "calculated";

  return (
    <div className="space-y-6">
      <Link
        href="/admin/hrm/payroll"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" /> Back to payroll
      </Link>

      <PageHeader
        title={`Payroll · ${monthLabel(run.period_year, run.period_month)}`}
        description={`${formatDate(run.period_start)} – ${formatDate(run.period_end)} · Pay date ${formatDate(run.pay_date)} · Policy v${policy?.version ?? "—"} (${run.currency})`}
        actions={
          <>
            {canUpdate && (run.status === "draft" || run.status === "calculated") ? (
              <button
                type="button"
                onClick={handleCalculate}
                disabled={calculateMutation.isPending}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav disabled:opacity-60"
              >
                <Calculator className="size-4" />
                {calculateMutation.isPending
                  ? "Calculating..."
                  : run.status === "draft"
                    ? "Calculate Payroll"
                    : "Recalculate"}
              </button>
            ) : null}
            {canUpdate && run.status === "calculated" ? (
              <button
                type="button"
                onClick={handleApprove}
                disabled={approveMutation.isPending}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                <CheckCircle2 className="size-4" />
                {approveMutation.isPending ? "Approving..." : "Approve Payroll"}
              </button>
            ) : null}
            {canUpdate && run.status !== "paid" && run.status !== "cancelled" ? (
              <button
                type="button"
                onClick={handleCancel}
                disabled={cancelMutation.isPending}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-60"
              >
                <CircleSlash className="size-4" />
                {cancelMutation.isPending ? "Cancelling..." : "Cancel Run"}
              </button>
            ) : null}
            {canDelete ? (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 className="size-4" />
                Delete Run
              </button>
            ) : null}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={statusTone(run.status)}>{humanize(run.status)}</Badge>
        <span className="text-xs text-muted">
          Created {formatDateTime(run.created_at)}
          {run.calculated_at ? ` · Calculated ${formatDateTime(run.calculated_at)}` : ""}
          {run.approved_at ? ` · Approved ${formatDateTime(run.approved_at)}` : ""}
          {run.paid_at ? ` · Paid ${formatDateTime(run.paid_at)}` : ""}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Gross"
          value={formatMoney(run.total_gross, run.currency)}
          sub="Prorated gross plus overtime and additions"
          icon={BadgeDollarSign}
        />
        <StatCard
          label="Total Deductions"
          value={formatMoney(run.total_deductions, run.currency)}
          sub="Late, early leave, absence, unpaid leave, half days & deductions"
          icon={FileSpreadsheet}
          tone="warning"
        />
        <StatCard
          label="Net Payable"
          value={formatMoney(run.total_net, run.currency)}
          sub={`${items.length} employees · ${paidCount} paid${onHoldCount ? ` · ${onHoldCount} on hold` : ""}`}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          label="Payouts"
          value={payouts.length}
          sub={`${payoutPendingCount} pending payout${payoutPendingCount === 1 ? "" : "s"}`}
          icon={Banknote}
          tone={payoutPendingCount > 0 ? "info" : "neutral"}
        />
      </div>

      {run.notes ? (
        <div className="flex items-start gap-2 rounded-lg border border-ink/8 bg-white px-4 py-3 text-xs text-muted">
          <Info className="mt-0.5 size-4 shrink-0" />
          {run.notes}
        </div>
      ) : null}

      {run.status === "draft" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
          <span>
            This run is still a draft. Calculate it to snapshot salary revisions, attendance, leave
            and holidays into payslip items.
          </span>
          {canUpdate ? (
            <button
              type="button"
              onClick={handleCalculate}
              disabled={calculateMutation.isPending}
              className="cursor-pointer rounded-md bg-sky-900 px-3 py-1.5 font-medium text-white disabled:opacity-60"
            >
              Calculate now
            </button>
          ) : null}
        </div>
      ) : null}

      <Card
        title="Payslip Items"
        description="Server-calculated breakdown per employee for this payroll period."
        actions={
          canCreate && canEditAdjustments ? (
            <button
              type="button"
              onClick={openAdjust}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink hover:bg-nav"
            >
              <Plus className="size-3.5" /> Add Adjustment
            </button>
          ) : null
        }
      >
        {items.length === 0 ? (
          <EmptyState
            title="No payslip items yet"
            description={
              run.status === "draft"
                ? "Calculate this payroll run to generate payslip items."
                : "No eligible employees were found for this period."
            }
            icon={ReceiptText}
            action={
              run.status === "draft" && canUpdate ? (
                <button
                  type="button"
                  onClick={handleCalculate}
                  disabled={calculateMutation.isPending}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white"
                >
                  <Calculator className="size-4" /> Calculate Payroll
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
                  <th className="px-4 py-2.5 text-right">Gross</th>
                  <th className="px-4 py-2.5 text-right">Deductions</th>
                  <th className="px-4 py-2.5 text-right">Net Pay</th>
                  <th className="px-4 py-2.5">Attendance</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Payout</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => {
                  const latestPayout = itemsWithPayouts.get(item.id);
                  const hasActivePayout =
                    latestPayout?.status === "pending" || latestPayout?.status === "paid";
                  const canCreatePayout =
                    canPay &&
                    run.status === "approved" &&
                    item.status === "approved" &&
                    Number(item.net_pay) > 0 &&
                    !hasActivePayout;
                  return (
                    <tr key={item.id} className="align-top hover:bg-nav/40">
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-ink">{item.employee_name}</p>
                        <p className="text-[11px] text-muted">
                          {item.employee_code ?? "—"}
                          {item.department ? ` · ${item.department}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-ink tabular-nums">
                        {formatMoney(
                          Number(item.prorated_gross) +
                            Number(item.overtime_pay) +
                            Number(item.adjustments_addition),
                          item.currency,
                        )}
                        <p className="text-[10px] text-muted">
                          Prorated {formatMoney(item.prorated_gross, item.currency)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-red-700 tabular-nums">
                        {formatMoney(item.total_deductions, item.currency)}
                      </td>
                      <td className="px-4 py-3 text-right text-xs font-semibold text-ink tabular-nums">
                        {formatMoney(item.net_pay, item.currency)}
                      </td>
                      <td className="px-4 py-3 text-[11px] text-muted">
                        <p>
                          Present {formatDays(item.present_days)} · Leave{" "}
                          {formatDays(Number(item.paid_leave_days) + Number(item.unpaid_leave_days))}
                        </p>
                        <p>
                          Absent {formatDays(item.absent_days)} · Late {item.late_count} · OT{" "}
                          {formatDuration(item.overtime_minutes)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone(item.status)}>{humanize(item.status)}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        {latestPayout ? (
                          <div className="space-y-1">
                            <PayoutPaymentBadge payout={latestPayout} />
                            <p className="text-[10px] text-muted">
                              {payoutProviderLabel(latestPayout.provider)}
                            </p>
                            {latestPayout.transaction_reference ||
                            latestPayout.provider_reference ? (
                              <p className="text-[10px] text-muted">
                                Ref{" "}
                                {latestPayout.transaction_reference ??
                                  latestPayout.provider_reference}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted">No payout</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setBreakdownItem(item)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-ink/12 px-2.5 py-1.5 text-[11px] font-medium text-ink hover:bg-nav"
                          >
                            <Info className="size-3" /> Breakdown
                          </button>
                          {canCreatePayout ? (
                            <button
                              type="button"
                              onClick={() => openPayout(item)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-ink px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-ink/90"
                            >
                              <Banknote className="size-3" /> Create Payout
                            </button>
                          ) : null}
                          {latestPayout?.status === "pending" &&
                          latestPayout.provider === "stripe" &&
                          canVerifyPayout ? (
                            <button
                              type="button"
                              onClick={() => handleVerifyStripePayout(latestPayout)}
                              disabled={verifyStripePayout.isPending}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                            >
                              <RefreshCw
                                className={`size-3 ${
                                  verifyStripePayout.isPending &&
                                  verifyStripePayout.variables === latestPayout.id
                                    ? "animate-spin"
                                    : ""
                                }`}
                              />{" "}
                              Verify Stripe
                            </button>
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
      </Card>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card
          title="Adjustments"
          description="Authorized additions or deductions. Editable only while calculated; each edit recalculates the run."
        >
          {adjustments.length === 0 ? (
            <EmptyState
              title="No adjustments"
              description="Add bonuses, reimbursements or authorized deductions before approving."
              icon={BadgeDollarSign}
            />
          ) : (
            <ul className="divide-y divide-border">
              {adjustments.map((a) => {
                const emp = items.find((i) => i.employee_id === a.employee_id);
                return (
                  <li key={a.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">
                        {a.label}
                        <Badge tone={a.kind === "addition" ? "success" : "danger"} className="ml-2">
                          {humanize(a.kind)}
                        </Badge>
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {emp?.employee_name ?? a.employee_id.slice(0, 8)} ·{" "}
                        {formatDateTime(a.created_at)}
                      </p>
                      {a.reason ? (
                        <p className="mt-0.5 text-[11px] text-muted">{a.reason}</p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          a.kind === "addition" ? "text-emerald-700" : "text-red-600"
                        }`}
                      >
                        {a.kind === "addition" ? "+" : "−"}
                        {formatMoney(a.amount, run.currency)}
                      </span>
                      {canCreate && canEditAdjustments ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (!window.confirm(`Remove adjustment "${a.label}"?`)) return;
                            deleteAdjustment.mutate(a.id, {
                              onSuccess: () => toast.success("Adjustment removed and run recalculated."),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            });
                          }}
                          disabled={deleteAdjustment.isPending}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
                          title="Remove adjustment"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card
          title="Payouts"
          description="Stripe Checkout payouts are verified by Stripe; Cash payouts await the employee's confirmation via a secure email link (employee confirmation only, not gateway verified)."
          actions={
            <Link
              href="/admin/hrm/payouts"
              className="text-xs font-medium text-ink hover:underline"
            >
              All payouts
            </Link>
          }
        >
          {payouts.length === 0 ? (
            <EmptyState
              title="No payouts for this run"
              description="Approve the run, then create a Stripe Checkout or Cash payment per employee from the payslip items."
              icon={Wallet}
            />
          ) : (
            <ul className="divide-y divide-border">
              {payouts.map((p) => (
                <li key={p.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">
                      {p.employee_name ?? p.employee_id.slice(0, 8)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {payoutProviderLabel(p.provider)}
                      {p.transaction_reference || p.provider_reference
                        ? ` · Ref ${p.transaction_reference ?? p.provider_reference}`
                        : ""}
                    </p>
                    <p className="text-[11px] text-muted">
                      {p.provider === "stripe"
                        ? "Stripe verified payment"
                        : "Employee-confirmed cash payout"}
                    </p>
                    <p className="text-[11px] text-muted">
                      Created {formatDateTime(p.created_at)}
                      {p.paid_at ? ` · Paid ${formatDateTime(p.paid_at)}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-sm font-semibold text-ink tabular-nums">
                      {formatMoney(p.amount, p.currency)}
                    </span>
                    <PayoutPaymentBadge payout={p} />
                    {p.status === "pending" &&
                    p.provider === "stripe" &&
                    canVerifyPayout ? (
                      <button
                        type="button"
                        onClick={() => handleVerifyStripePayout(p)}
                        disabled={verifyStripePayout.isPending}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                      >
                        <RefreshCw
                          className={`size-3 ${
                            verifyStripePayout.isPending &&
                            verifyStripePayout.variables === p.id
                              ? "animate-spin"
                              : ""
                          }`}
                        />{" "}
                        Verify Stripe
                      </button>
                    ) : null}
                    {p.status === "pending" && p.provider === "cash" ? (
                      <span className="text-[10px] text-muted">
                        Awaiting employee response
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {policy ? (
        <Card title={`Policy Snapshot · v${policy.version}`} description={`Effective ${formatDate(policy.effective_from)} · ${policy.currency}`}>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4 lg:grid-cols-5">
            <PolicyStat label="Late grace" value={`${policy.late_grace_minutes}m`} />
            <PolicyStat label="Early grace" value={`${policy.early_leave_grace_minutes}m`} />
            <PolicyStat label="Late penalty" value={formatMoney(policy.late_penalty_amount, policy.currency)} />
            <PolicyStat label="Early penalty" value={formatMoney(policy.early_leave_penalty_amount, policy.currency)} />
            <PolicyStat label="Late free" value={String(policy.late_free_occurrences)} />
            <PolicyStat label="Absence multiplier" value={`${policy.absence_penalty_multiplier}x`} />
            <PolicyStat label="Unpaid leave multiplier" value={`${policy.unpaid_leave_penalty_multiplier}x`} />
            <PolicyStat label="Overtime multiplier" value={`${policy.overtime_multiplier}x`} />
            <PolicyStat label="Standard workday" value={`${policy.standard_workday_minutes}m`} />
            <PolicyStat label="Net floor zero" value={policy.net_pay_floor_zero ? "Yes" : "No"} />
          </div>
        </Card>
      ) : null}

      {/* Breakdown modal */}
      <Modal
        open={Boolean(breakdownItem)}
        onClose={() => setBreakdownItem(null)}
        title={breakdownItem ? `Payslip Breakdown · ${breakdownItem.employee_name}` : "Payslip Breakdown"}
        description={
          breakdownItem
            ? `${breakdownItem.employee_code ?? ""} · ${humanize(breakdownItem.status)} · ${formatMoney(breakdownItem.net_pay, breakdownItem.currency)} net`
            : undefined
        }
        size="lg"
      >
        {breakdownItem ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MiniStat label="Basic" value={formatMoney(breakdownItem.basic_salary, breakdownItem.currency)} />
              <MiniStat label="Allowances" value={formatMoney(breakdownItem.allowances_total, breakdownItem.currency)} />
              <MiniStat label="Gross salary" value={formatMoney(breakdownItem.gross_salary, breakdownItem.currency)} />
              <MiniStat label="Prorated gross" value={formatMoney(breakdownItem.prorated_gross, breakdownItem.currency)} />
              <MiniStat label="Overtime pay" value={formatMoney(breakdownItem.overtime_pay, breakdownItem.currency)} />
              <MiniStat label="Additions" value={formatMoney(breakdownItem.adjustments_addition, breakdownItem.currency)} />
              <MiniStat label="Deductions" value={formatMoney(breakdownItem.total_deductions, breakdownItem.currency)} />
              <MiniStat label="Net pay" value={formatMoney(breakdownItem.net_pay, breakdownItem.currency)} />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-ink">Workday counts</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <MiniStat label="Standard workdays" value={String(breakdownItem.standard_workdays)} />
                <MiniStat label="Eligible workdays" value={String(breakdownItem.eligible_workdays)} />
                <MiniStat label="Scheduled days" value={String(breakdownItem.scheduled_days)} />
                <MiniStat label="Present days" value={formatDays(breakdownItem.present_days)} />
                <MiniStat label="Paid leave" value={formatDays(breakdownItem.paid_leave_days)} />
                <MiniStat label="Unpaid leave" value={formatDays(breakdownItem.unpaid_leave_days)} />
                <MiniStat label="Absent days" value={formatDays(breakdownItem.absent_days)} />
                <MiniStat label="Half days" value={formatDays(breakdownItem.half_days)} />
                <MiniStat label="Holidays" value={String(breakdownItem.holiday_days)} />
                <MiniStat label="Weekly offs" value={String(breakdownItem.weekly_off_days)} />
                <MiniStat label="Unpaid holidays" value={String(breakdownItem.unpaid_holiday_days)} />
                <MiniStat label="Late / early" value={`${breakdownItem.late_count} / ${breakdownItem.early_leave_count}`} />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-ink">Deduction & pay components</p>
              <div className="overflow-hidden rounded-lg border border-ink/8">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-border">
                    {[
                      ["Late deduction", breakdownItem.late_deduction],
                      ["Early leave deduction", breakdownItem.early_leave_deduction],
                      ["Absence deduction", breakdownItem.absence_deduction],
                      ["Unpaid leave deduction", breakdownItem.unpaid_leave_deduction],
                      ["Half-day deduction", breakdownItem.half_day_deduction],
                      ["Unpaid holiday deduction", breakdownItem.unpaid_holiday_deduction],
                      ["Adjustment additions", breakdownItem.adjustments_addition],
                      ["Adjustment deductions", breakdownItem.adjustments_deduction],
                      ["Overtime pay", breakdownItem.overtime_pay],
                      ["Total deductions", breakdownItem.total_deductions],
                      ["Net pay", breakdownItem.net_pay],
                    ].map(([label, value]) => (
                      <tr key={label as string}>
                        <td className="px-3 py-2 text-muted">{label as string}</td>
                        <td className="px-3 py-2 text-right font-medium text-ink tabular-nums">
                          {formatMoney(value as string | number, breakdownItem.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-ink">
                Late arrival & schedule deduction breakdown
              </p>
              <PayrollBreakdown item={breakdownItem} breakdown={breakdownItem.calculation_breakdown} />
            </div>

            {breakdownItem.calculation_breakdown ? (
              <details className="rounded-lg border border-ink/8 bg-nav/40 px-4 py-3">
                <summary className="cursor-pointer text-xs font-medium text-ink">
                  Raw calculation snapshot
                </summary>
                <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-white p-3 text-[10px] leading-relaxed text-muted">
                  {JSON.stringify(breakdownItem.calculation_breakdown, null, 2)}
                </pre>
              </details>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* Add adjustment */}
      <Modal
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        title="Add Payroll Adjustment"
        description="Additions and deductions are included in the recalculation and remain part of the audit trail."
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
              onClick={submitAdjustment}
              disabled={addAdjustment.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {addAdjustment.isPending ? "Adding..." : "Add & Recalculate"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Employee" required className="sm:col-span-2">
            <select
              value={adjustForm.employee_id}
              onChange={(e) => setAdjustForm({ ...adjustForm, employee_id: e.target.value })}
              className={selectClass}
            >
              <option value="">Select employee in this run</option>
              {items.map((i) => (
                <option key={i.employee_id} value={i.employee_id}>
                  {i.employee_name} {i.employee_code ? `(${i.employee_code})` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Kind" required>
            <select
              value={adjustForm.kind}
              onChange={(e) =>
                setAdjustForm({ ...adjustForm, kind: e.target.value as "addition" | "deduction" })
              }
              className={selectClass}
            >
              <option value="addition">Addition</option>
              <option value="deduction">Deduction</option>
            </select>
          </Field>
          <Field label="Amount" required>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={adjustForm.amount}
              onChange={(e) => setAdjustForm({ ...adjustForm, amount: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Label" required className="sm:col-span-2">
            <input
              value={adjustForm.label}
              onChange={(e) => setAdjustForm({ ...adjustForm, label: e.target.value })}
              className={inputClass}
              placeholder="e.g. Festival bonus"
            />
          </Field>
          <Field label="Reason (optional)" className="sm:col-span-2">
            <textarea
              rows={2}
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
      </Modal>

      {/* Create payout */}
      <Modal
        open={Boolean(payoutItem)}
        onClose={() => setPayoutItem(null)}
        title="Create Payment"
        description={
          payoutItem
            ? `${payoutItem.employee_name} · ${formatMoney(payoutItem.net_pay, payoutItem.currency)} net`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setPayoutItem(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitPayout}
              disabled={createPayout.isPending || !selectedProviderConfigured}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createPayout.isPending
                ? payoutForm.provider === "stripe"
                  ? "Starting Stripe Checkout..."
                  : "Sending confirmation email..."
                : payoutForm.provider === "stripe"
                  ? "Proceed to Stripe Checkout"
                  : "Send Cash Confirmation Email"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-medium text-ink">Payment method</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {payoutProviders.map((provider) => {
                const code = provider.code as PayoutProviderCode;
                const selected = payoutForm.provider === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setPayoutForm((prev) => ({ ...prev, provider: code }))}
                    disabled={!provider.configured}
                    className={`cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                      selected
                        ? "border-ink bg-ink/[0.03] ring-1 ring-ink"
                        : "border-ink/12 bg-white hover:bg-nav/40"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-ink">
                        {provider.displayName}
                      </span>
                      <Badge tone={provider.configured ? "success" : "neutral"}>
                        {provider.configured
                          ? code === "stripe"
                            ? "Gateway verified"
                            : "Employee confirmed"
                          : "Not configured"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-muted">
                      {code === "stripe"
                        ? "Redirects you to a real Stripe Checkout Session. Marked paid only after Stripe verifies the payment."
                        : "Emails the employee a secure expiring link to Make Payment or Cancel. Records employee confirmation only — not a gateway-verified transfer."}
                    </p>
                  </button>
                );
              })}
            </div>
            {!stripeConfigured ? (
              <p className="mt-2 text-[11px] text-amber-700">
                Stripe Checkout is not configured. Configure Stripe in payment settings or use Cash.
              </p>
            ) : null}
          </div>
          {payoutForm.provider === "stripe" ? (
            <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
              You will be redirected to Stripe Checkout. After payment, Stripe returns you to the
              payouts page where the backend verifies the Checkout Session before marking the
              payout paid.
            </div>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              A secure expiring confirmation link will be emailed to the employee. The payout stays
              pending until the employee confirms receipt of cash via that link. Employee
              confirmation is not a gateway-verified money transfer.
            </div>
          )}
          <Field
            label="Destination (masked, optional)"
            hint="e.g. Cash in hand, Bank ****1234 or bKash 01******789"
          >
            <input
              value={payoutForm.destination_masked}
              onChange={(e) => setPayoutForm({ ...payoutForm, destination_masked: e.target.value })}
              className={inputClass}
              placeholder="Bank ****1234"
            />
          </Field>
          <Field label="Internal note (optional)">
            <textarea
              rows={2}
              value={payoutForm.note}
              onChange={(e) => setPayoutForm({ ...payoutForm, note: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
      </Modal>

      {/* Delete run confirmation modal */}
      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Payroll Run"
        description={`Delete the payroll run for ${monthLabel(run.period_year, run.period_month)}?`}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDeleteRun}
              disabled={deleteRun.isPending}
              className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleteRun.isPending ? "Deleting..." : "Delete Payroll Run"}
            </button>
          </>
        }
      >
        <div className="space-y-2.5 text-xs leading-relaxed text-muted">
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              If any payout for this run has a completed payment, the run is{" "}
              <span className="font-medium text-ink">archived</span> instead of erased so the
              payment ledger and audit trail remain intact. It will disappear from payroll lists,
              payslips and active payouts.
            </li>
            <li>
              If no completed payment exists, the run is{" "}
              <span className="font-medium text-ink">permanently deleted</span> with its items and
              adjustments, and any pending payouts are cancelled first.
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

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-nav/60 px-3 py-2">
      <p className="text-[10px] text-muted uppercase">{label}</p>
      <p className="mt-0.5 text-xs font-semibold text-ink tabular-nums">{value}</p>
    </div>
  );
}

function PolicyStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-ink/8 px-3 py-2">
      <p className="text-[10px] text-muted uppercase">{label}</p>
      <p className="mt-0.5 text-xs font-medium text-ink">{value}</p>
    </div>
  );
}

export default function AdminHrmPayrollRunClient({ id }: { id: string }) {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_payroll">
      <PayrollRunContent id={id} />
    </PermissionGate>
    </Suspense>
  );
}
