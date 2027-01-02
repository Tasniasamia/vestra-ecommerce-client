"use client";

import { useMoney } from "@/hooks/use-money";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import {
  AlertTriangle,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCancelPayoutToken,
  useConfirmPayoutToken,
  usePayoutTokenPreview,
} from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDateTime, monthLabel } from "@/lib/hrm-format";

function isUnauthorized(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

function ConfirmContent() {
  const money = useMoney();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [outcome, setOutcome] = useState<{
    action: "confirm" | "cancel";
    message: string;
  } | null>(null);

  const { data, isLoading, isError, error, refetch } = usePayoutTokenPreview(
    token || undefined,
  );
  const confirmToken = useConfirmPayoutToken(token);
  const cancelToken = useCancelPayoutToken(token);
  const busy = confirmToken.isPending || cancelToken.isPending;

  if (!token) {
    return (
      <StandaloneCard>
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="size-6" />
          </div>
          <h1 className="text-lg font-semibold text-ink">Missing confirmation token</h1>
          <p className="mt-2 text-sm text-muted">
            This link is incomplete. Open the full link from your payout confirmation email.
          </p>
        </div>
      </StandaloneCard>
    );
  }

  if (outcome) {
    const confirmed = outcome.action === "confirm";
    return (
      <StandaloneCard>
        <div className="text-center">
          <div
            className={`mx-auto mb-4 flex size-12 items-center justify-center rounded-full ${
              confirmed ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
            }`}
          >
            {confirmed ? (
              <CheckCircle2 className="size-6" />
            ) : (
              <XCircle className="size-6" />
            )}
          </div>
          <h1 className="text-lg font-semibold text-ink">
            {confirmed ? "Payment confirmed by you" : "Payout cancelled"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">{outcome.message}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/employee/payslips"
              className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              Go to my payslips
            </Link>
          </div>
        </div>
      </StandaloneCard>
    );
  }

  if (isLoading) {
    return (
      <StandaloneCard>
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <Loader2 className="size-6 animate-spin text-muted" />
          <p className="mt-3 text-xs text-muted">Validating your secure payout link...</p>
        </div>
      </StandaloneCard>
    );
  }

  if (isError || !data) {
    const unauthorized = isUnauthorized(error);
    const nextPath = `/payouts/confirm?token=${encodeURIComponent(token)}`;
    return (
      <StandaloneCard>
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="size-6" />
          </div>
          <h1 className="text-lg font-semibold text-ink">
            {unauthorized ? "Sign in to continue" : "Link unavailable"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {unauthorized
              ? "Sign in with the employee account that received this payout confirmation email to continue."
              : getApiErrorMessage(
                  error,
                  "This payout confirmation link is invalid, expired, already used, or belongs to another account.",
                )}
          </p>
          {!unauthorized ? (
            <p className="mt-3 text-xs text-muted">
              Make sure you are signed in with the account that received the payout confirmation
              email.
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {!unauthorized ? (
              <button
                type="button"
                onClick={() => refetch()}
                className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
              >
                Try again
              </button>
            ) : null}
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              Sign in
            </Link>
          </div>
        </div>
      </StandaloneCard>
    );
  }

  const { payout, token_context: ctx, notice } = data;
  const canAct = ctx.can_confirm && payout.status === "pending";

  const handleConfirm = () => {
    if (!canAct) return;
    confirmToken.mutate(undefined, {
      onSuccess: () => {
        setOutcome({
          action: "confirm",
          message:
            "Thank you. Your confirmation that you received this cash payout has been recorded. This is an employee confirmation, not a gateway-verified money transfer.",
        });
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleCancel = () => {
    if (!canAct) return;
    const confirmed = window.confirm(
      "Cancel this payout? This records that you did not receive the payment and the confirmation link will stop working.",
    );
    if (!confirmed) return;
    cancelToken.mutate(undefined, {
      onSuccess: () => {
        setOutcome({
          action: "cancel",
          message:
            "This payout has been cancelled and the confirmation link is no longer valid. No payment was recorded as completed.",
        });
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  return (
    <StandaloneCard>
      <div className="mb-5 flex items-start justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-muted uppercase">
            VESTRA · Cash Payout Confirmation
          </p>
          <h1 className="mt-1 text-xl font-semibold text-ink">
            Confirm your cash payout
          </h1>
          <p className="mt-1 text-xs text-muted">
            Review the payout details below. Choose <strong>Make Payment</strong> once you have
            received the cash, or <strong>Cancel</strong> if this payout did not happen.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-nav px-2.5 py-1 text-[10px] font-medium text-muted">
          <ShieldCheck className="size-3" /> Secure link
        </span>
      </div>

      <div className="mb-5 rounded-xl border border-ink/8 bg-nav/40 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">
              Amount
            </p>
            <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
              {money(payout.amount, payout.currency)}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-medium text-amber-700">
            <Banknote className="size-3" /> Cash payout
          </span>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="flex items-start gap-2">
            <UserIcon className="mt-0.5 size-3.5 shrink-0 text-muted" />
            <div>
              <p className="text-[10px] tracking-wide text-muted uppercase">Employee</p>
              <p className="font-medium text-ink">{payout.employee_name ?? "—"}</p>
              {payout.employee_email ? (
                <p className="text-[11px] text-muted">{payout.employee_email}</p>
              ) : null}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <CalendarDays className="mt-0.5 size-3.5 shrink-0 text-muted" />
            <div>
              <p className="text-[10px] tracking-wide text-muted uppercase">Payroll period</p>
              <p className="font-medium text-ink">
                {payout.period_year && payout.period_month
                  ? monthLabel(payout.period_year, payout.period_month)
                  : "—"}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 size-3.5 shrink-0 text-muted" />
            <div>
              <p className="text-[10px] tracking-wide text-muted uppercase">Requested</p>
              <p className="font-medium text-ink">{formatDateTime(payout.created_at)}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="mt-0.5 size-3.5 shrink-0 text-muted" />
            <div>
              <p className="text-[10px] tracking-wide text-muted uppercase">Status</p>
              <p className="font-medium text-ink">
                {String(payout.status).replace(/_/g, " ")}
                {payout.payment_status
                  ? ` · ${String(payout.payment_status).replace(/_/g, " ")}`
                  : ""}
              </p>
            </div>
          </div>
        </div>
        {payout.note ? (
          <div className="mt-4 rounded-lg border border-ink/8 bg-white px-3.5 py-3 text-xs">
            <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">Note</p>
            <p className="mt-1 whitespace-pre-line text-ink">{payout.note}</p>
          </div>
        ) : null}
      </div>

      <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
        {notice ||
          "Confirming records that you received this cash payout. This is an employee confirmation, not a gateway-verified money transfer."}
      </div>

      {!canAct ? (
        <p className="mb-4 rounded-lg border border-ink/8 bg-white px-4 py-3 text-xs text-muted">
          This payout is no longer awaiting your confirmation, so no action can be taken from this
          link.
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleCancel}
          disabled={!canAct || busy}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <XCircle className="size-4" />
          {cancelToken.isPending ? "Cancelling..." : "Cancel"}
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!canAct || busy}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <CheckCircle2 className="size-4" />
          {confirmToken.isPending ? "Confirming..." : "Make Payment"}
        </button>
      </div>

      <p className="mt-4 text-center text-[11px] text-muted">
        This secure link expires on {formatDateTime(ctx.expires_at)}. Confirmation can only be made
        from the employee account that received the email ({ctx.recipient_email}).
      </p>
    </StandaloneCard>
  );
}

function StandaloneCard({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-xl rounded-2xl border border-ink/10 bg-white p-6 shadow-[0_20px_60px_rgba(24,34,45,0.12)] sm:p-8">
        {children}
      </div>
    </main>
  );
}

export default function PayoutConfirmPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-bg">
          <Loader2 className="size-6 animate-spin text-muted" />
        </main>
      }
    >
      <ConfirmContent />
    </Suspense>
  );
}
