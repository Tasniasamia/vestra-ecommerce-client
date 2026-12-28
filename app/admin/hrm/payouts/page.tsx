"use client";

import { Suspense, useMemo, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  CircleSlash,
  Clock,
  Info,
  Plus,
  ReceiptText,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCancelPayout,
  useCreatePayout,
  useDeletePayout,
  useHrmPayrollRun,
  useHrmPayrollRuns,
  usePayoutDetail,
  usePayoutProviders,
  usePayouts,
  useSettlePayout,
} from "@/hooks/api/use-hrm";
import { useHrmCan, useHrmRole } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDateTime,
  formatMoney,
  humanize,
  isoToLocalDateTime,
  localDateTimeToIso,
  makeIdempotencyKey,
  monthLabel,
} from "@/lib/hrm-format";
import type { PayrollPayout } from "@/lib/api/types";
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
  Tabs,
} from "@/components/hrm/ui";

const PAYMENT_METHODS = [
  "bank_transfer",
  "bkash",
  "nagad",
  "rocket",
  "cash",
  "cheque",
  "other",
];

function PayoutsContent() {
  const canCreate = useHrmCan("hrm_payments", "create");
  const canUpdate = useHrmCan("hrm_payments", "update");
  const { role } = useHrmRole();
  const canDeletePermission = useHrmCan("hrm_payments", "delete");
  // Deleting payouts is admin-only; employees never see the delete action.
  const canDelete = role === "admin" && canDeletePermission;
  const [tab, setTab] = useState("payouts");

  /* ------------------------------- Filters ------------------------------ */
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState<
    "pending" | "paid" | "failed" | "cancelled" | ""
  >("");

  const filters = useMemo(
    () => ({
      page,
      limit,
      ...(statusFilter ? { status: statusFilter } : {}),
    }),
    [page, limit, statusFilter],
  );

  const {
    data: payoutData,
    isLoading,
    isError,
    error,
    refetch,
  } = usePayouts(filters);
  const payouts = payoutData?.payouts ?? [];
  const pagination = payoutData?.pagination;

  const { data: providersData } = usePayoutProviders();
  const providers = providersData?.providers ?? [];
  const configuredProviders = providers.filter((p) => p.configured);

  const createPayout = useCreatePayout();
  const settlePayout = useSettlePayout();
  const cancelPayout = useCancelPayout();
  const deletePayout = useDeletePayout();
  const [deleteTarget, setDeleteTarget] = useState<PayrollPayout | null>(null);

  /* ---------------------------- Create payout --------------------------- */
  const [createOpen, setCreateOpen] = useState(false);
  const { data: runsData } = useHrmPayrollRuns({ status: "approved", page: 1, limit: 50 });
  const approvedRuns = runsData?.runs ?? [];
  const [selectedRunId, setSelectedRunId] = useState("");
  const { data: runDetail } = useHrmPayrollRun(selectedRunId || undefined);
  const eligibleItems = useMemo(
    () =>
      (runDetail?.items ?? []).filter(
        (item) =>
          item.status === "approved" &&
          Number(item.net_pay) > 0 &&
          (!item.payout_id || item.payout_status === "cancelled" || item.payout_status === "failed"),
      ),
    [runDetail],
  );

  const [payoutForm, setPayoutForm] = useState({
    payroll_item_id: "",
    provider: "manual",
    destination_masked: "",
    stripe_account_id: "",
    note: "",
  });

  const openCreate = () => {
    setPayoutForm({
      payroll_item_id: "",
      provider: "manual",
      destination_masked: "",
      stripe_account_id: "",
      note: "",
    });
    setSelectedRunId(approvedRuns[0]?.id ?? "");
    setCreateOpen(true);
  };

  const selectedProvider = providers.find((p) => p.code === payoutForm.provider);
  const providerIsConfigured = Boolean(selectedProvider?.configured);

  const submitCreate = () => {
    if (!payoutForm.payroll_item_id) {
      toast.error("Select an approved payroll item.");
      return;
    }
    if (!providerIsConfigured) {
      toast.error("The selected payout provider is not configured.");
      return;
    }
    if (payoutForm.provider === "stripe" && !payoutForm.stripe_account_id.trim()) {
      toast.error("Stripe payouts require a connected account id (acct_...).");
      return;
    }
    createPayout.mutate(
      {
        payroll_item_id: payoutForm.payroll_item_id,
        provider: payoutForm.provider as "manual" | "stripe",
        ...(payoutForm.destination_masked.trim()
          ? { destination_masked: payoutForm.destination_masked.trim() }
          : {}),
        ...(payoutForm.provider === "stripe"
          ? { stripe_account_id: payoutForm.stripe_account_id.trim() }
          : {}),
        ...(payoutForm.note.trim() ? { note: payoutForm.note.trim() } : {}),
        idempotency_key: makeIdempotencyKey(`payout-${payoutForm.payroll_item_id}`),
      },
      {
        onSuccess: (result) => {
          if (result.duplicate) {
            toast.success("Existing payout returned for this payroll item.");
          } else if (result.payout.status === "paid") {
            toast.success("Payout confirmed by the payment provider and marked as paid.");
          } else {
            toast.success(
              "Payout instruction created. Settle it after executing the real payment.",
            );
          }
          setCreateOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  /* ----------------------------- Detail modal --------------------------- */
  const [detailId, setDetailId] = useState<string | null>(null);
  const { data: detailData, isLoading: detailLoading } = usePayoutDetail(detailId ?? undefined);

  /* ------------------------------ Settle -------------------------------- */
  const [settleTarget, setSettleTarget] = useState<PayrollPayout | null>(null);
  const [settleForm, setSettleForm] = useState({
    provider_reference: "",
    payment_method: "bank_transfer",
    paid_at: isoToLocalDateTime(new Date().toISOString()),
    note: "",
    destination_masked: "",
  });

  const openSettle = (payout: PayrollPayout) => {
    setSettleTarget(payout);
    setSettleForm({
      provider_reference: "",
      payment_method: payout.payment_method ?? "bank_transfer",
      paid_at: isoToLocalDateTime(new Date().toISOString()),
      note: payout.note ?? "",
      destination_masked: payout.destination_masked ?? "",
    });
  };

  const submitSettle = () => {
    if (!settleTarget) return;
    if (!settleForm.provider_reference.trim()) {
      toast.error("A real external payment reference is required.");
      return;
    }
    if (!settleForm.payment_method.trim()) {
      toast.error("Payment method is required.");
      return;
    }
    settlePayout.mutate(
      {
        id: settleTarget.id,
        payload: {
          provider_reference: settleForm.provider_reference.trim(),
          payment_method: settleForm.payment_method.trim(),
          ...(settleForm.paid_at ? { paid_at: localDateTimeToIso(settleForm.paid_at) } : {}),
          ...(settleForm.note.trim() ? { note: settleForm.note.trim() } : {}),
          ...(settleForm.destination_masked.trim()
            ? { destination_masked: settleForm.destination_masked.trim() }
            : {}),
        },
      },
      {
        onSuccess: () => {
          toast.success("Payout settled. Ledger entries recorded and payroll updated.");
          setSettleTarget(null);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleCancel = (payout: PayrollPayout) => {
    const note = window.prompt("Cancel this pending payout? Optional reason:", "");
    if (note === null) return;
    cancelPayout.mutate(
      { id: payout.id, note: note.trim() || undefined },
      {
        onSuccess: () => toast.success("Payout cancelled."),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const confirmDeletePayout = () => {
    if (!deleteTarget) return;
    deletePayout.mutate(deleteTarget.id, {
      onSuccess: (data) => {
        toast.success(
          data.result.mode === "archived"
            ? "This payout has a completed payment or ledger entries, so it was archived to preserve the payment audit trail instead of being erased."
            : "Payout was permanently deleted.",
        );
        setDeleteTarget(null);
        if (detailId === deleteTarget.id) setDetailId(null);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const pendingCount = payouts.filter((p) => p.status === "pending").length;
  const paidCount = payouts.filter((p) => p.status === "paid").length;
  const pendingAmount = payouts
    .filter((p) => p.status === "pending")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const paidAmount = payouts
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments & Payouts"
        description="Disburse approved payroll items, record real settlement references and review the double-entry payout ledger. Only configured providers can be used; no payout is marked paid without real confirmation."
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              <Plus className="size-4" /> Create Payout
            </button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Payouts on page"
          value={pagination?.total ?? payouts.length}
          sub="All recorded payout instructions"
          icon={ReceiptText}
        />
        <StatCard
          label="Pending"
          value={pendingCount}
          sub={`${formatMoney(pendingAmount)} awaiting settlement`}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Paid"
          value={paidCount}
          sub={`${formatMoney(paidAmount)} confirmed`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Configured providers"
          value={configuredProviders.length}
          sub={configuredProviders.map((p) => p.displayName).join(", ") || "None configured"}
          icon={Wallet}
          tone="info"
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "payouts", label: "Payouts", count: pagination?.total },
          { id: "providers", label: "Providers", count: providers.length },
        ]}
      />

      {tab === "payouts" ? (
        <Card>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Status">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(
                    e.target.value as "pending" | "paid" | "failed" | "cancelled" | "",
                  );
                  setPage(1);
                }}
                className={selectClass}
              >
                <option value="">All statuses</option>
                {(["pending", "paid", "failed", "cancelled"] as const).map((s) => (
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
              <ErrorBanner message={getApiErrorMessage(error, "Unable to load payouts.")} />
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
            <p className="py-12 text-center text-xs text-muted">Loading payouts...</p>
          ) : payouts.length === 0 ? (
            <EmptyState
              title="No payouts found"
              description="Create a payout from an approved payroll run, or adjust the filters."
              icon={Banknote}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Employee</th>
                    <th className="px-4 py-2.5">Period</th>
                    <th className="px-4 py-2.5">Amount</th>
                    <th className="px-4 py-2.5">Provider</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5">Created</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-nav/40">
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-ink">{p.employee_name ?? "—"}</p>
                        <p className="text-[11px] text-muted">{p.employee_code ?? ""}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                        {p.period_year && p.period_month
                          ? monthLabel(p.period_year, p.period_month)
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-ink tabular-nums whitespace-nowrap">
                        {formatMoney(p.amount, p.currency)}
                      </td>
                      <td className="px-4 py-3 text-xs text-ink capitalize">
                        {humanize(p.provider)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone(p.status)}>{humanize(p.status)}</Badge>
                      </td>
                      <td className="max-w-[180px] truncate px-4 py-3 text-xs text-muted" title={p.provider_reference ?? undefined}>
                        {p.provider_reference || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                        {formatDateTime(p.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailId(p.id)}
                            className="cursor-pointer rounded-md border border-ink/12 px-2 py-1 text-[11px] font-medium text-ink hover:bg-nav"
                          >
                            Details
                          </button>
                          {p.status === "pending" && canUpdate && p.provider === "manual" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => openSettle(p)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                              >
                                <ShieldCheck className="size-3" /> Settle
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCancel(p)}
                                disabled={cancelPayout.isPending}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                              >
                                <CircleSlash className="size-3" /> Cancel
                              </button>
                            </>
                          ) : null}
                          {canDelete ? (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(p)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-600 hover:bg-red-100"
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
              itemLabel="payouts"
            />
          ) : null}
        </Card>
      ) : null}

      {tab === "providers" ? (
        <Card
          title="Payout Providers"
          description="Provider availability is resolved on the server. Only providers with real credentials can be selected for payouts."
        >
          {providers.length === 0 ? (
            <EmptyState title="No payout providers registered" icon={Wallet} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {providers.map((provider) => (
                <div
                  key={provider.code}
                  className="rounded-xl border border-ink/8 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">{provider.displayName}</p>
                      <p className="mt-0.5 text-[11px] text-muted uppercase">
                        {provider.code} · {provider.manual ? "Manual" : "Automated"}
                      </p>
                    </div>
                    <Badge tone={provider.configured ? "success" : "neutral"}>
                      {provider.configured ? "Configured" : "Not configured"}
                    </Badge>
                  </div>
                  {provider.description ? (
                    <p className="mt-3 text-xs leading-relaxed text-muted">
                      {provider.description}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
          {!configuredProviders.some((p) => p.code === "stripe") ? (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-nav/60 px-4 py-3 text-xs text-muted">
              <Info className="mt-0.5 size-4 shrink-0" />
              Stripe payouts are hidden until a Stripe secret key is configured in payment settings.
              Manual settlement requires a real external reference before a payout can be marked
              paid.
            </p>
          ) : null}
        </Card>
      ) : null}

      {/* Create payout modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Payout"
        description="Create a payout instruction for an approved payroll item. Automated providers only mark paid after real provider confirmation."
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
              onClick={submitCreate}
              disabled={createPayout.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {createPayout.isPending ? "Creating..." : "Create Payout"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Approved payroll run" required className="sm:col-span-2">
            <select
              value={selectedRunId}
              onChange={(e) => {
                setSelectedRunId(e.target.value);
                setPayoutForm((prev) => ({ ...prev, payroll_item_id: "" }));
              }}
              className={selectClass}
            >
              <option value="">Select an approved run</option>
              {approvedRuns.map((run) => (
                <option key={run.id} value={run.id}>
                  {monthLabel(run.period_year, run.period_month)} · {run.currency}{" "}
                  {formatMoney(run.total_net, run.currency)}
                </option>
              ))}
            </select>
            {approvedRuns.length === 0 ? (
              <span className="mt-1 block text-[11px] text-amber-700">
                No approved payroll runs with pending items. Approve a calculated run first.
              </span>
            ) : null}
          </Field>
          <Field label="Payroll item" required className="sm:col-span-2">
            <select
              value={payoutForm.payroll_item_id}
              onChange={(e) =>
                setPayoutForm({ ...payoutForm, payroll_item_id: e.target.value })
              }
              className={selectClass}
              disabled={!selectedRunId}
            >
              <option value="">Select employee payroll item</option>
              {eligibleItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.employee_name} ({item.employee_code ?? "—"}) · net{" "}
                  {formatMoney(item.net_pay, item.currency)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Provider" required>
            <select
              value={payoutForm.provider}
              onChange={(e) => setPayoutForm({ ...payoutForm, provider: e.target.value })}
              className={selectClass}
            >
              {providers.map((p) => (
                <option key={p.code} value={p.code} disabled={!p.configured}>
                  {p.displayName}
                  {p.configured ? "" : " (not configured)"}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Destination (masked)" hint="e.g. bKash •••• 1234 or Bank •••• 5678">
            <input
              value={payoutForm.destination_masked}
              onChange={(e) =>
                setPayoutForm({ ...payoutForm, destination_masked: e.target.value })
              }
              className={inputClass}
              placeholder="Masked destination"
            />
          </Field>
          {payoutForm.provider === "stripe" ? (
            <Field
              label="Stripe connected account id"
              required
              hint="Destination acct_... for the employee's Stripe connected account."
              className="sm:col-span-2"
            >
              <input
                value={payoutForm.stripe_account_id}
                onChange={(e) =>
                  setPayoutForm({ ...payoutForm, stripe_account_id: e.target.value })
                }
                className={inputClass}
                placeholder="acct_..."
              />
            </Field>
          ) : null}
          <Field label="Note (optional)" className="sm:col-span-2">
            <textarea
              rows={2}
              value={payoutForm.note}
              onChange={(e) => setPayoutForm({ ...payoutForm, note: e.target.value })}
              className={inputClass}
              placeholder="Internal payment note"
            />
          </Field>
        </div>
      </Modal>

      {/* Settle payout modal */}
      <Modal
        open={Boolean(settleTarget)}
        onClose={() => setSettleTarget(null)}
        title="Settle Manual Payout"
        description={
          settleTarget
            ? `${settleTarget.employee_name ?? ""} · ${formatMoney(settleTarget.amount, settleTarget.currency)}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setSettleTarget(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitSettle}
              disabled={settlePayout.isPending}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {settlePayout.isPending ? "Recording..." : "Mark Paid & Record Ledger"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800">
            Execute the real bank/wallet/cash transfer first, then record the genuine external
            reference below. This action writes ledger entries and marks the payroll item paid.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="External payment reference" required className="sm:col-span-2">
              <input
                value={settleForm.provider_reference}
                onChange={(e) =>
                  setSettleForm({ ...settleForm, provider_reference: e.target.value })
                }
                className={inputClass}
                placeholder="Bank transaction id / bKash TrxID / cheque no."
              />
            </Field>
            <Field label="Payment method" required>
              <select
                value={settleForm.payment_method}
                onChange={(e) =>
                  setSettleForm({ ...settleForm, payment_method: e.target.value })
                }
                className={selectClass}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {humanize(m)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Paid at">
              <input
                type="datetime-local"
                value={settleForm.paid_at}
                onChange={(e) => setSettleForm({ ...settleForm, paid_at: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Destination (masked)" className="sm:col-span-2">
              <input
                value={settleForm.destination_masked}
                onChange={(e) =>
                  setSettleForm({ ...settleForm, destination_masked: e.target.value })
                }
                className={inputClass}
                placeholder="Account / wallet (masked)"
              />
            </Field>
            <Field label="Note (optional)" className="sm:col-span-2">
              <textarea
                rows={2}
                value={settleForm.note}
                onChange={(e) => setSettleForm({ ...settleForm, note: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </Modal>

      {/* Detail modal */}
      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="Payout Details"
        description="Payout record and double-entry ledger."
        size="lg"
        footer={
          <button
            type="button"
            onClick={() => setDetailId(null)}
            className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
          >
            Close
          </button>
        }
      >
        {detailLoading || !detailData ? (
          <p className="py-8 text-center text-xs text-muted">Loading payout...</p>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-lg bg-nav/50 px-3 py-2.5">
                <p className="text-[10px] tracking-wide text-muted uppercase">Employee</p>
                <p className="mt-1 font-medium text-ink">
                  {detailData.payout.employee_name ?? "—"}
                </p>
              </div>
              <div className="rounded-lg bg-nav/50 px-3 py-2.5">
                <p className="text-[10px] tracking-wide text-muted uppercase">Amount</p>
                <p className="mt-1 font-medium text-ink">
                  {formatMoney(detailData.payout.amount, detailData.payout.currency)}
                </p>
              </div>
              <div className="rounded-lg bg-nav/50 px-3 py-2.5">
                <p className="text-[10px] tracking-wide text-muted uppercase">Status</p>
                <div className="mt-1">
                  <Badge tone={statusTone(detailData.payout.status)}>
                    {humanize(detailData.payout.status)}
                  </Badge>
                </div>
              </div>
              <div className="rounded-lg bg-nav/50 px-3 py-2.5">
                <p className="text-[10px] tracking-wide text-muted uppercase">Provider</p>
                <p className="mt-1 font-medium text-ink">{humanize(detailData.payout.provider)}</p>
              </div>
              <div className="rounded-lg bg-nav/50 px-3 py-2.5">
                <p className="text-[10px] tracking-wide text-muted uppercase">Reference</p>
                <p className="mt-1 font-medium break-all text-ink">
                  {detailData.payout.provider_reference ?? "—"}
                </p>
              </div>
              <div className="rounded-lg bg-nav/50 px-3 py-2.5">
                <p className="text-[10px] tracking-wide text-muted uppercase">Paid at</p>
                <p className="mt-1 font-medium text-ink">
                  {formatDateTime(detailData.payout.paid_at)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-ink">Ledger Entries</h3>
              {detailData.ledger.length === 0 ? (
                <p className="rounded-lg border border-dashed border-ink/12 px-4 py-4 text-xs text-muted">
                  No ledger entries yet. Ledger entries are written when the payout is settled.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-ink/8">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                      <tr>
                        <th className="px-4 py-2.5">Account</th>
                        <th className="px-4 py-2.5">Direction</th>
                        <th className="px-4 py-2.5">Amount</th>
                        <th className="px-4 py-2.5">Memo</th>
                        <th className="px-4 py-2.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {detailData.ledger.map((entry, index) => (
                        <tr key={entry.id ?? index}>
                          <td className="px-4 py-3 text-xs font-medium text-ink">
                            {humanize(entry.account)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone={entry.direction === "D" ? "warning" : "success"}>
                              {entry.direction === "D" ? "Debit" : "Credit"}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-ink tabular-nums">
                            {formatMoney(entry.amount, entry.currency ?? detailData.payout.currency)}
                          </td>
                          <td className="px-4 py-3 text-xs text-muted">{entry.memo ?? "—"}</td>
                          <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                            {formatDateTime(entry.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete payout confirmation modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Payout"
        description={
          deleteTarget
            ? `Delete the ${formatMoney(deleteTarget.amount, deleteTarget.currency)} payout for ${deleteTarget.employee_name ?? "this employee"}?`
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
              onClick={confirmDeletePayout}
              disabled={deletePayout.isPending}
              className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deletePayout.isPending ? "Deleting..." : "Delete Payout"}
            </button>
          </>
        }
      >
        <div className="space-y-2.5 text-xs leading-relaxed text-muted">
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              If the payout is marked <span className="font-medium text-ink">paid</span> or has
              ledger entries, it is <span className="font-medium text-ink">archived</span> instead
              of permanently erased. The payment ledger and audit trail stay intact, while the
              payout disappears from active payout lists and totals.
            </li>
            <li>
              Pending, failed, cancelled or unpaid payouts with no ledger entries are permanently
              deleted. A pending payout is cancelled with its provider (when applicable) before
              deletion.
            </li>
            <li>
              The payroll run, employee profile and payroll history are not deleted.
            </li>
          </ul>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminHrmPayoutsPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_payments">
      <PayoutsContent />
    </PermissionGate>
    </Suspense>
  );
}
