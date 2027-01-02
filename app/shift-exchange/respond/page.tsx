"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  ShieldCheck,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useRespondShiftToken, useShiftTokenPreview } from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDate, formatDateTime, formatTime } from "@/lib/hrm-format";

function RespondContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [note, setNote] = useState("");
  const [outcome, setOutcome] = useState<{
    action: "accept" | "reject" | "approve";
    message: string;
  } | null>(null);

  const { data, isLoading, isError, error, refetch } = useShiftTokenPreview(
    token || undefined,
  );
  const respond = useRespondShiftToken(token);

  if (!token) {
    return (
      <StandaloneCard>
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="size-6" />
          </div>
          <h1 className="text-lg font-semibold text-ink">Missing response token</h1>
          <p className="mt-2 text-sm text-muted">
            This link is incomplete. Open the full link from your shift exchange email.
          </p>
        </div>
      </StandaloneCard>
    );
  }

  if (isLoading) {
    return (
      <StandaloneCard>
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <Loader2 className="size-6 animate-spin text-muted" />
          <p className="mt-3 text-xs text-muted">Validating your secure response link...</p>
        </div>
      </StandaloneCard>
    );
  }

  if (outcome) {
    const accepted = outcome.action !== "reject";
    return (
      <StandaloneCard>
        <div className="text-center">
          <div
            className={`mx-auto mb-4 flex size-12 items-center justify-center rounded-full ${
              accepted ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
            }`}
          >
            {accepted ? (
              <CheckCircle2 className="size-6" />
            ) : (
              <XCircle className="size-6" />
            )}
          </div>
          <h1 className="text-lg font-semibold text-ink">
            {outcome.action === "accept"
              ? "Exchange accepted"
              : outcome.action === "approve"
                ? "Exchange approved"
                : "Exchange rejected"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">{outcome.message}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/employee/schedule"
              className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              Go to my schedule
            </Link>
            <Link
              href="/admin/hrm/shift-exchanges"
              className="rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Shift exchanges
            </Link>
          </div>
        </div>
      </StandaloneCard>
    );
  }

  if (isError || !data) {
    return (
      <StandaloneCard>
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="size-6" />
          </div>
          <h1 className="text-lg font-semibold text-ink">Link unavailable</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            {getApiErrorMessage(
              error,
              "This shift exchange link is invalid, expired, already used, or belongs to another account.",
            )}
          </p>
          <p className="mt-3 text-xs text-muted">
            Make sure you are signed in with the account that received the shift exchange email.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Try again
            </button>
            <Link
              href="/login"
              className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              Sign in
            </Link>
          </div>
        </div>
      </StandaloneCard>
    );
  }

  const { request, token_context: ctx } = data;
  const isTarget = ctx.recipient_type === "target";

  const submit = (action: "accept" | "reject" | "approve") => {
    respond.mutate(
      { action, ...(note.trim() ? { note: note.trim() } : {}) },
      {
        onSuccess: () => {
          setOutcome({
            action,
            message:
              action === "reject"
                ? "The shift exchange request has been rejected and all related links have been revoked."
                : action === "accept"
                  ? "Your acceptance has been recorded. The request is now awaiting approver approval."
                  : "The shift exchange has been approved. Confirmed assignments were recorded for the exchanged date and the employees have been notified.",
          });
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <StandaloneCard>
      <div className="mb-5 flex items-start justify-between gap-3 border-b border-border pb-5">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-muted uppercase">
            VESTRA · Shift Exchange
          </p>
          <h1 className="mt-1 text-xl font-semibold text-ink">
            {isTarget ? "Respond to exchange request" : "Approver authorization required"}
          </h1>
          <p className="mt-1 text-xs text-muted">
            {isTarget
              ? "A colleague has asked to exchange shifts with you on the same date. Accepting forwards the request to an authorized approver for final approval."
              : "The colleague has accepted this exchange. Approving records the exchanged-date assignments immediately."}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-nav px-2.5 py-1 text-[10px] font-medium text-muted">
          <ShieldCheck className="size-3" /> Secure link
        </span>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-ink/8 bg-nav/40 p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
            <UserIcon className="size-3.5" /> Requester
          </div>
          <p className="mt-2 text-sm font-semibold text-ink">{request.requester_name}</p>
          {request.requester_code ? (
            <p className="text-[11px] text-muted">{request.requester_code}</p>
          ) : null}
          <div className="mt-3 space-y-1 text-xs text-ink">
            <p className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-muted" />
              {formatDate(request.work_date || request.requester_work_date)}
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-muted" />
              {request.requester_shift_name} · {formatTime(request.requester_scheduled_start)} –{" "}
              {formatTime(request.requester_scheduled_end)}
              {request.requester_crosses_midnight ? " (+1 day)" : ""}
            </p>
            <p className="text-[11px] text-muted">
              {request.requester_employment_type.replace(/_/g, " ")} · break{" "}
              {request.requester_break_minutes ?? 0}m
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-ink/8 bg-nav/40 p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
            <UserIcon className="size-3.5" /> Colleague
          </div>
          <p className="mt-2 text-sm font-semibold text-ink">{request.target_name}</p>
          {request.target_code ? (
            <p className="text-[11px] text-muted">{request.target_code}</p>
          ) : null}
          <div className="mt-3 space-y-1 text-xs text-ink">
            <p className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-muted" />
              {formatDate(request.work_date || request.target_work_date)}
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="size-3.5 text-muted" />
              {request.target_shift_name} · {formatTime(request.target_scheduled_start)} –{" "}
              {formatTime(request.target_scheduled_end)}
              {request.target_crosses_midnight ? " (+1 day)" : ""}
            </p>
            <p className="text-[11px] text-muted">
              {request.target_employment_type.replace(/_/g, " ")} · break{" "}
              {request.target_break_minutes ?? 0}m
            </p>
          </div>
        </div>
      </div>

      <div className="mb-5 flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-xs text-white">
        <ArrowLeftRight className="size-4 shrink-0" />
        <span>
          On {formatDate(request.work_date || request.requester_work_date)}, {request.requester_name}{" "}
          will work {request.target_shift_name} ({formatTime(request.target_scheduled_start)} –{" "}
          {formatTime(request.target_scheduled_end)}) and {request.target_name} will work{" "}
          {request.requester_shift_name} ({formatTime(request.requester_scheduled_start)} –{" "}
          {formatTime(request.requester_scheduled_end)}).
        </span>
      </div>

      {request.requester_note ? (
        <div className="mb-4 rounded-lg border border-ink/8 px-4 py-3 text-xs">
          <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">
            Note from requester
          </p>
          <p className="mt-1 text-ink">{request.requester_note}</p>
        </div>
      ) : null}
      {request.target_note ? (
        <div className="mb-4 rounded-lg border border-ink/8 px-4 py-3 text-xs">
          <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">
            Note from colleague
          </p>
          <p className="mt-1 text-ink">{request.target_note}</p>
        </div>
      ) : null}

      <div className="mb-4">
        <label className="mb-1 block text-xs font-medium text-ink">
          Response note (optional)
        </label>
        <textarea
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={
            isTarget
              ? "Add a message for the requester or approver"
              : "Add a note for the record"
          }
          className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-ink"
          maxLength={500}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => submit("reject")}
          disabled={respond.isPending}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-60"
        >
          <XCircle className="size-4" />
          {respond.isPending ? "Submitting..." : "Reject"}
        </button>
        <button
          type="button"
          onClick={() => submit(isTarget ? "accept" : "approve")}
          disabled={respond.isPending}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
        >
          <CheckCircle2 className="size-4" />
          {respond.isPending
            ? "Submitting..."
            : isTarget
              ? "Accept Exchange"
              : "Approve Exchange"}
        </button>
      </div>

      <p className="mt-4 text-center text-[11px] text-muted">
        This secure link expires on {formatDateTime(ctx.expires_at)}. Current request status:{" "}
        {request.status.replace(/_/g, " ")}.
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

export default function ShiftExchangeRespondPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-bg">
          <Loader2 className="size-6 animate-spin text-muted" />
        </main>
      }
    >
      <RespondContent />
    </Suspense>
  );
}
