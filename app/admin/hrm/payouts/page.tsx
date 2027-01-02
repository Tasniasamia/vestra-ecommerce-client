"use client";

import { useMoney } from "@/hooks/use-money";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Banknote,
  CheckCircle2,
  CircleSlash,
  Clock,
  ExternalLink,
  Info,
  Plus,
  ReceiptText,
  RefreshCw,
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
  useVerifyStripePayout,
} from "@/hooks/api/use-hrm";
import { useHrmCan, useHrmRole } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDateTime,
  humanize,
  makeIdempotencyKey,
  monthLabel,
} from "@/lib/hrm-format";
import type {
  PayoutProviderCode,
  PayrollPayout,
} from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import { Pagination } from "@/components/common/Pagination";
import {
  normalizePayoutProviders,
  PayoutPaymentBadge,
  payoutPaymentStatusLabel,
  payoutProviderLabel,
  payoutVerificationNote,
} from "@/components/hrm/PayoutStatus";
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

function PayoutsContent() {
  const money = useMoney();
  const router = useRouter();
  const searchParams = useSearchParams();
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
  const [providerFilter, setProviderFilter] = useState<PayoutProviderCode | "">("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<
    "pending" | "paid" | "failed" | "cancelled" | "employee_confirmed" | ""
  >("");

  const filters = useMemo(
    () => ({
      page,
      limit,
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(providerFilter ? { provider: providerFilter } : {}),
      ...(paymentStatusFilter ? { payment_status: paymentStatusFilter } : {}),
    }),
    [page, limit, statusFilter, providerFilter, paymentStatusFilter],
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
  const providers = useMemo(
    () => normalizePayoutProviders(providersData?.providers),
    [providersData],
  );
  const stripeProvider = providers.find((p) => p.code === "stripe")!;

  const verifyPayout = useVerifyStripePayout();
  const createPayout = useCreatePayout();
  const cancelPayout = useCancelPayout();
  const deletePayout = useDeletePayout();
  const [deleteTarget, setDeleteTarget] = useState<PayrollPayout | null>(null);

  /* ------------------- Stripe return handling (backend verified) -------- */
  const returnedPayoutId = searchParams.get("payout_id") ?? "";
  const returnedSessionId = searchParams.get("stripe_session_id") ?? "";
  const stripeCancelled = searchParams.get("stripe_cancelled") === "1";
  const handledReturnRef = useRef<string | null>(null);
  const [returnNotice, setReturnNotice] = useState<{
    tone: "success" | "warning" | "danger" | "info";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (stripeCancelled) {
      const key = `cancelled:${returnedPayoutId}`;
      if (handledReturnRef.current === key) return;
      handledReturnRef.current = key;
      setReturnNotice({
        tone: "warning",
        message:
          "Stripe Checkout was cancelled. No payment was confirmed and the payout remains pending — retry Checkout from the payout row or cancel the payout.",
      });
      router.replace("/admin/hrm/payouts");
      return;
    }
    if (!returnedPayoutId) return;
    const key = `verify:${returnedPayoutId}:${returnedSessionId}`;
    if (handledReturnRef.current === key) return;
    handledReturnRef.current = key;

    // The browser return URL is never trusted on its own. The backend checks
    // the Checkout Session directly with Stripe before marking anything paid.
    setReturnNotice({
      tone: "info",
      message: "Verifying the Stripe Checkout Session with the backend...",
    });
    verifyPayout.mutate(returnedPayoutId, {
      onSuccess: (detail) => {
        const p = detail.payout;
        const sessionMismatch =
          Boolean(returnedSessionId) &&
          Boolean(p.stripe_checkout_session_id) &&
          returnedSessionId !== p.stripe_checkout_session_id;
        if (sessionMismatch) {
          setReturnNotice({
            tone: "danger",
            message:
              "The Stripe return did not match the Checkout Session attached to this payout. Nothing was marked paid.",
          });
          toast.error("Stripe session mismatch. Payout was not marked paid.");
        } else if (p.status === "paid") {
          setReturnNotice({
            tone: "success",
            message: `Stripe payment verified for ${p.employee_name ?? "the employee"}. Payout marked as paid.`,
          });
          toast.success("Stripe payment verified. Payout marked as paid.");
        } else {
          setReturnNotice({
            tone: "warning",
            message: `Stripe payment is not complete yet (${payoutPaymentStatusLabel(
              p,
            )}). The payout stays pending until Stripe confirms the payment.`,
          });
          toast.message("Stripe payment is not complete yet. Status re-checked with the backend.");
        }
        router.replace("/admin/hrm/payouts");
      },
      onError: (err) => {
        setReturnNotice({
          tone: "danger",
          message: getApiErrorMessage(
            err,
            "Unable to verify the Stripe Checkout Session with the backend.",
          ),
        });
        toast.error(getApiErrorMessage(err));
        router.replace("/admin/hrm/payouts");
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnedPayoutId, returnedSessionId, stripeCancelled]);

  const verifyingId = verifyPayout.isPending ? verifyPayout.variables : null;

  const handleVerify = (payout: PayrollPayout) => {
    verifyPayout.mutate(payout.id, {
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

  /* ---------------------------- Create payout --------------------------- */
  const [createOpen, setCreateOpen] = useState(false);
  const [createKey, setCreateKey] = useState("");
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
          (!item.payout_id ||
            item.payout_status === "cancelled" ||
            item.payout_status === "failed"),
      ),
    [runDetail],
  );

  const [payoutForm, setPayoutForm] = useState<{
    payroll_item_id: string;
    provider: PayoutProviderCode;
    destination_masked: string;
    note: string;
  }>({
    payroll_item_id: "",
    provider: "cash",
    destination_masked: "",
    note: "",
  });

  const openCreate = () => {
    setPayoutForm({
      payroll_item_id: "",
      provider: stripeProvider.configured ? "stripe" : "cash",
      destination_masked: "",
      note: "",
    });
    setSelectedRunId(approvedRuns[0]?.id ?? "");
    setCreateKey(makeIdempotencyKey("payout"));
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
      toast.error(
        payoutForm.provider === "stripe"
          ? "Stripe Checkout is not configured. Add Stripe credentials in payment settings or use Cash."
          : "The selected payout method is not available.",
      );
      return;
    }
    createPayout.mutate(
      {
        payroll_item_id: payoutForm.payroll_item_id,
        provider: payoutForm.provider,
        ...(payoutForm.destination_masked.trim()
          ? { destination_masked: payoutForm.destination_masked.trim() }
          : {}),
        ...(payoutForm.note.trim() ? { note: payoutForm.note.trim() } : {}),
        idempotency_key: createKey || makeIdempotencyKey("payout"),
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
                "Payout was created but no Stripe Checkout URL was returned. Re-check its status before retrying.",
              );
            }
            setCreateOpen(false);
            return;
          }

          toast.success(
            result.duplicate
              ? "Existing cash payout returned for this payroll item."
              : "Cash payout created. A secure confirmation link was emailed to the employee. Awaiting employee confirmation.",
          );
          setCreateOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  /* ----------------------------- Detail modal --------------------------- */
  const [detailId, setDetailId] = useState<string | null>(null);
  const { data: detailData, isLoading: detailLoading } = usePayoutDetail(detailId ?? undefined);

  const handleCancel = (payout: PayrollPayout) => {
    const note = window.prompt(
      payout.provider === "stripe"
        ? "Cancel this pending Stripe payout? The Checkout Session will be expired. Optional reason:"
        : "Cancel this pending cash payout? The employee's confirmation link will stop working. Optional reason:",
      "",
    );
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

  const resetFilters = () => {
    setStatusFilter("");
    setProviderFilter("");
    setPaymentStatusFilter("");
    setPage(1);
  };

  const returnNoticeClasses =
    returnNotice?.tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : returnNotice?.tone === "danger"
        ? "border-red-200 bg-red-50 text-red-700"
        : returnNotice?.tone === "warning"
          ? "border-amber-200 bg-amber-50 text-amber-800"
          : "border-sky-200 bg-sky-50 text-sky-800";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payments & Payouts"
        description="Pay approved payroll items using Stripe Checkout (verified by Stripe) or Cash (employee confirmation via a secure expiring email link). Only approved payroll runs can be paid; nothing is marked paid without Stripe verification or employee confirmation."
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              <Plus className="size-4" /> Create Payment
            </button>
          ) : null
        }
      />

      {returnNotice ? (
        <div
          className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${returnNoticeClasses}`}
        >
          <span className="flex items-start gap-2">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>{returnNotice.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setReturnNotice(null)}
            className="cursor-pointer text-[11px] font-medium underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Payouts"
          value={pagination?.total ?? payouts.length}
          sub="All recorded payouts"
          icon={ReceiptText}
        />
        <StatCard
          label="Pending"
          value={pendingCount}
          sub={`${money(pendingAmount)} awaiting payment`}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Paid"
          value={paidCount}
          sub={`${money(paidAmount)} verified or confirmed`}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Stripe Checkout"
          value={stripeProvider.configured ? "Ready" : "Not configured"}
          sub="Cash is always available"
          icon={Wallet}
          tone={stripeProvider.configured ? "info" : "neutral"}
        />
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "payouts", label: "Payouts", count: pagination?.total },
          { id: "providers", label: "Methods", count: providers.length },
        ]}
      />

      {tab === "payouts" ? (
        <Card>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-4">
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
            <Field label="Method">
              <select
                value={providerFilter}
                onChange={(e) => {
                  setProviderFilter(e.target.value as PayoutProviderCode | "");
                  setPage(1);
                }}
                className={selectClass}
              >
                <option value="">All methods</option>
                <option value="stripe">Stripe Checkout</option>
                <option value="cash">Cash (employee confirmation)</option>
              </select>
            </Field>
            <Field label="Payment status">
              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(
                    e.target.value as
                      | "pending"
                      | "paid"
                      | "failed"
                      | "cancelled"
                      | "employee_confirmed"
                      | "",
                  );
                  setPage(1);
                }}
                className={selectClass}
              >
                <option value="">All payment statuses</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid (Stripe verified)</option>
                <option value="employee_confirmed">Employee confirmed (cash)</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </Field>
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={resetFilters}
                className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
              >
                Reset Filters
              </button>
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-nav"
              >
                <RefreshCw className="size-3.5" /> Refresh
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
              description="Create a payment from an approved payroll item, or adjust the filters."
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
                    <th className="px-4 py-2.5">Method</th>
                    <th className="px-4 py-2.5">Payment status</th>
                    <th className="px-4 py-2.5">Payout status</th>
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
                        {money(p.amount, p.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-ink">
                          {payoutProviderLabel(p.provider)}
                        </p>
                        <p className="text-[10px] text-muted">
                          {p.provider === "stripe"
                            ? "Gateway verified by Stripe"
                            : "Employee confirmation only"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <PayoutPaymentBadge payout={p} />
                        <p className="mt-1 max-w-[190px] text-[10px] leading-snug text-muted">
                          {p.provider === "stripe" && p.stripe_payment_status
                            ? `Stripe: ${humanize(p.stripe_payment_status)}`
                            : payoutVerificationNote(p)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone(p.status)}>{humanize(p.status)}</Badge>
                      </td>
                      <td
                        className="max-w-[180px] truncate px-4 py-3 text-xs text-muted"
                        title={p.transaction_reference ?? p.provider_reference ?? undefined}
                      >
                        {p.transaction_reference || p.provider_reference || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                        {formatDateTime(p.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailId(p.id)}
                            className="cursor-pointer rounded-md border border-ink/12 px-2 py-1 text-[11px] font-medium text-ink hover:bg-nav"
                          >
                            Details
                          </button>
                          {p.status === "pending" && p.provider === "stripe" && canUpdate ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleVerify(p)}
                                disabled={verifyPayout.isPending}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                              >
                                <RefreshCw
                                  className={`size-3 ${verifyingId === p.id ? "animate-spin" : ""}`}
                                />
                                {verifyingId === p.id ? "Verifying..." : "Verify Stripe"}
                              </button>
                              {p.stripe_checkout_url ? (
                                <a
                                  href={p.stripe_checkout_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-md border border-ink/12 px-2 py-1 text-[11px] font-medium text-ink hover:bg-nav"
                                >
                                  <ExternalLink className="size-3" /> Checkout
                                </a>
                              ) : null}
                            </>
                          ) : null}
                          {p.status === "pending" && canUpdate ? (
                            <button
                              type="button"
                              onClick={() => handleCancel(p)}
                              disabled={cancelPayout.isPending}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                            >
                              <CircleSlash className="size-3" /> Cancel
                            </button>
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
          title="Payout Methods"
          description="Only two payout methods are supported: Stripe Checkout and Cash (employee confirmation)."
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {providers.map((provider) => (
              <div key={provider.code} className="rounded-xl border border-ink/8 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">{provider.displayName}</p>
                    <p className="mt-0.5 text-[11px] text-muted uppercase">
                      {provider.code === "stripe"
                        ? "Stripe Checkout · Gateway verified"
                        : "Cash · Employee confirmation"}
                    </p>
                  </div>
                  <Badge tone={provider.configured ? "success" : "neutral"}>
                    {provider.configured ? "Available" : "Not configured"}
                  </Badge>
                </div>
                {provider.description ? (
                  <p className="mt-3 text-xs leading-relaxed text-muted">{provider.description}</p>
                ) : null}
                <div className="mt-3 rounded-lg bg-nav/50 px-3 py-2 text-[11px] text-muted">
                  {provider.code === "stripe"
                    ? "Admin is redirected to Stripe Checkout. Paid status is set only after Stripe webhook or backend Checkout Session verification."
                    : "The employee receives a secure expiring email link. Make Payment records employee confirmation that cash was received — it is not a gateway-verified transfer."}
                </div>
              </div>
            ))}
          </div>
          {!stripeProvider.configured ? (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-3 text-xs text-amber-800">
              <Info className="mt-0.5 size-4 shrink-0" />
              Stripe Checkout is unavailable until a Stripe secret key (and webhook secret for
              automatic confirmation) is configured in payment settings. Cash payouts remain
              available and require employee confirmation via the secure emailed link.
            </p>
          ) : (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-nav/60 px-4 py-3 text-xs text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" />
              Stripe payments are confirmed via the shared Stripe webhook or backend Checkout
              Session verification. Cash payouts are confirmed only by the employee through their
              secure link and are clearly labelled as employee-confirmed, not gateway-verified.
            </p>
          )}
        </Card>
      ) : null}

      {/* Create payment modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Payment"
        description="Pay an approved payroll item using Stripe Checkout or Cash (employee confirmation)."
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
              disabled={createPayout.isPending || !providerIsConfigured}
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
                  {money(run.total_net, run.currency)}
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
                  {money(item.net_pay, item.currency)}
                </option>
              ))}
            </select>
          </Field>

          <div className="sm:col-span-2">
            <p className="mb-2 text-xs font-medium text-ink">Payment method</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {providers.map((provider) => {
                const selected = payoutForm.provider === provider.code;
                const code = provider.code as PayoutProviderCode;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() =>
                      setPayoutForm((prev) => ({ ...prev, provider: code }))
                    }
                    disabled={!provider.configured}
                    className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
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
            {!stripeProvider.configured ? (
              <p className="mt-2 text-[11px] text-amber-700">
                Stripe Checkout is not configured. Configure Stripe in payment settings or use Cash.
              </p>
            ) : null}
          </div>

          <Field
            label="Destination (masked, optional)"
            hint="Shown for reference only, e.g. Cash in hand or Bank •••• 1234"
            className="sm:col-span-2"
          >
            <input
              value={payoutForm.destination_masked}
              onChange={(e) =>
                setPayoutForm({ ...payoutForm, destination_masked: e.target.value })
              }
              className={inputClass}
              placeholder="Masked destination"
            />
          </Field>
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

      {/* Detail modal */}
      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="Payout Details"
        description="Payout record, verification details and double-entry ledger."
        size="lg"
        footer={
          <>
            {detailData?.payout.status === "pending" &&
            detailData.payout.provider === "stripe" &&
            canUpdate ? (
              <button
                type="button"
                onClick={() => handleVerify(detailData.payout)}
                disabled={verifyPayout.isPending}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-60"
              >
                <RefreshCw className="size-3.5" /> Verify with Stripe
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setDetailId(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Close
            </button>
          </>
        }
      >
        {detailLoading || !detailData ? (
          <p className="py-8 text-center text-xs text-muted">Loading payout...</p>
        ) : (
          <div className="space-y-5">
            <div
              className={`rounded-lg border px-4 py-3 text-xs ${
                detailData.payout.provider === "stripe"
                  ? "border-sky-200 bg-sky-50 text-sky-900"
                  : "border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <p className="font-medium">
                {payoutProviderLabel(detailData.payout.provider)} ·{" "}
                {payoutPaymentStatusLabel(detailData.payout)}
              </p>
              <p className="mt-1">{payoutVerificationNote(detailData.payout)}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
              <DetailStat label="Employee" value={detailData.payout.employee_name ?? "—"} />
              <DetailStat
                label="Amount"
                value={money(detailData.payout.amount, detailData.payout.currency)}
              />
              <DetailStat
                label="Period"
                value={
                  detailData.payout.period_year && detailData.payout.period_month
                    ? monthLabel(detailData.payout.period_year, detailData.payout.period_month)
                    : "—"
                }
              />
              <DetailStat
                label="Payment status"
                value={<PayoutPaymentBadge payout={detailData.payout} />}
              />
              <DetailStat
                label="Payout status"
                value={
                  <Badge tone={statusTone(detailData.payout.status)}>
                    {humanize(detailData.payout.status)}
                  </Badge>
                }
              />
              <DetailStat
                label="Method"
                value={payoutProviderLabel(detailData.payout.provider)}
              />
              <DetailStat
                label="Transaction reference"
                value={
                  detailData.payout.transaction_reference ??
                  detailData.payout.provider_reference ??
                  "—"
                }
              />
              <DetailStat
                label="Stripe Checkout Session"
                value={detailData.payout.stripe_checkout_session_id ?? "—"}
                breakAll
              />
              <DetailStat
                label="Stripe Payment Intent"
                value={detailData.payout.stripe_payment_intent_id ?? "—"}
                breakAll
              />
              <DetailStat
                label="Stripe payment status"
                value={
                  detailData.payout.stripe_payment_status
                    ? humanize(detailData.payout.stripe_payment_status)
                    : "—"
                }
              />
              <DetailStat label="Created" value={formatDateTime(detailData.payout.created_at)} />
              <DetailStat
                label="Paid at"
                value={formatDateTime(detailData.payout.paid_at)}
              />
              <DetailStat
                label="Employee confirmed at"
                value={formatDateTime(detailData.payout.confirmed_at)}
              />
              <DetailStat
                label="Cancelled at"
                value={formatDateTime(detailData.payout.cancelled_at)}
              />
              <DetailStat
                label="Destination"
                value={detailData.payout.destination_masked ?? "—"}
              />
            </div>

            {detailData.payout.failure_reason ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                Failure reason: {detailData.payout.failure_reason}
              </p>
            ) : null}
            {detailData.payout.note ? (
              <div className="rounded-lg border border-ink/8 px-4 py-3 text-xs">
                <p className="text-[10px] tracking-wide text-muted uppercase">Note</p>
                <p className="mt-1 whitespace-pre-line text-ink">{detailData.payout.note}</p>
              </div>
            ) : null}

            <div>
              <h3 className="mb-2 text-sm font-semibold text-ink">Ledger Entries</h3>
              {detailData.ledger.length === 0 ? (
                <p className="rounded-lg border border-dashed border-ink/12 px-4 py-4 text-xs text-muted">
                  No ledger entries yet. Ledger entries are written when Stripe verifies the
                  payment or the employee confirms receipt of cash.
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
                            {money(
                              entry.amount,
                              entry.currency ?? detailData.payout.currency,
                            )}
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
            ? `Delete the ${money(deleteTarget.amount, deleteTarget.currency)} ${payoutProviderLabel(
                deleteTarget.provider,
              )} payout for ${deleteTarget.employee_name ?? "this employee"}?`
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
              Pending Stripe payouts have their Checkout Session expired first (a completed Stripe
              payment is preserved and marked paid). Pending cash payouts have their employee
              confirmation link revoked.
            </li>
            <li>
              Pending, failed or cancelled payouts with no ledger entries are permanently deleted.
              The payroll run, employee profile and payroll history are not deleted.
            </li>
          </ul>
        </div>
      </Modal>
    </div>
  );
}

function DetailStat({
  label,
  value,
  breakAll = false,
}: {
  label: string;
  value: React.ReactNode;
  breakAll?: boolean;
}) {
  return (
    <div className="rounded-lg bg-nav/50 px-3 py-2.5">
      <p className="text-[10px] tracking-wide text-muted uppercase">{label}</p>
      <div
        className={`mt-1 font-medium text-ink ${breakAll ? "text-[11px] break-all" : "text-xs"}`}
      >
        {value}
      </div>
    </div>
  );
}

export default function AdminHrmPayoutsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">
          Loading...
        </div>
      }
    >
      <PermissionGate moduleKey="hrm_payments">
        <PayoutsContent />
      </PermissionGate>
    </Suspense>
  );
}
