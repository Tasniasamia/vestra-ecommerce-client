"use client";

import { Suspense, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  Clock,
  Mail,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  useCancelAdminShiftExchange,
  useDecideShiftExchange,
  useHrmEmployeeDirectory,
  useHrmShiftExchanges,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDate, formatDateTime, formatTime, humanize } from "@/lib/hrm-format";
import type { HrmShiftExchange } from "@/lib/api/types";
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
} from "@/components/hrm/ui";

const STATUS_OPTIONS = [
  "pending_target",
  "pending_approval",
  "approved",
  "rejected",
  "cancelled",
  "expired",
] as const;

function ShiftExchangesContent() {
  const canUpdate = useHrmCan("hrm_shift_exchange", "update");

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [statusFilter, setStatusFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");

  const filters = useMemo(
    () => ({
      page,
      limit,
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(employeeFilter ? { employee_id: employeeFilter } : {}),
    }),
    [page, limit, statusFilter, employeeFilter],
  );

  const { data, isLoading, isError, error, refetch } = useHrmShiftExchanges(filters);
  const { data: dirData } = useHrmEmployeeDirectory();
  const employees = dirData?.employees ?? [];

  const decideMutation = useDecideShiftExchange();
  const cancelMutation = useCancelAdminShiftExchange();

  const requests = data?.requests ?? [];
  const pagination = data?.pagination;

  const [decisionTarget, setDecisionTarget] = useState<{
    request: HrmShiftExchange;
    decision: "approve" | "reject";
  } | null>(null);
  const [decisionNote, setDecisionNote] = useState("");

  const submitDecision = () => {
    if (!decisionTarget) return;
    decideMutation.mutate(
      {
        id: decisionTarget.request.id,
        decision: decisionTarget.decision,
        note: decisionNote.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.success(
            decisionTarget.decision === "approve"
              ? "Shift exchange approved. Confirmed assignments were recorded for the exchanged date."
              : "Shift exchange rejected.",
          );
          setDecisionTarget(null);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleCancel = (request: HrmShiftExchange) => {
    const reason = window.prompt("Cancel this shift exchange request? Optional reason:", "");
    if (reason === null) return;
    cancelMutation.mutate(
      { id: request.id, reason: reason.trim() || undefined },
      {
        onSuccess: () => toast.success("Shift exchange request cancelled."),
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const pendingApprovalCount = requests.filter((r) => r.status === "pending_approval").length;
  const pendingTargetCount = requests.filter((r) => r.status === "pending_target").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shift Exchanges"
        description="Employees request same-date mutual shift exchanges with an available colleague whose shift overlaps theirs. After the colleague accepts via secure email link, an approver or admin decides. Approval records only that exchanged date's assignments; the daily day-end job evaluates Worked / Attempt / Absent."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Awaiting Approver Decision"
          value={pendingApprovalCount}
          sub="On this page — target already accepted"
          icon={ShieldCheck}
          tone="warning"
        />
        <StatCard
          label="Awaiting Target Response"
          value={pendingTargetCount}
          sub="On this page — colleague has not responded yet"
          icon={Mail}
          tone="info"
        />
        <StatCard
          label="Total Requests"
          value={pagination?.total ?? requests.length}
          sub="Matching current filters"
          icon={ArrowLeftRight}
          tone="neutral"
        />
      </div>

      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Status">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {humanize(s)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Employee (requester or target)">
            <select
              value={employeeFilter}
              onChange={(e) => {
                setEmployeeFilter(e.target.value);
                setPage(1);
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
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => {
                setStatusFilter("");
                setEmployeeFilter("");
                setPage(1);
              }}
              className="w-full cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {isError ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <ErrorBanner message={getApiErrorMessage(error, "Unable to load shift exchanges.")} />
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
          <p className="py-12 text-center text-xs text-muted">Loading shift exchanges...</p>
        ) : requests.length === 0 ? (
          <EmptyState
            title="No shift exchange requests"
            description="Employees can request a swap from their Schedule & Exchange page. Secure links are emailed to the colleague and then to an authorized approver or admin."
            icon={ArrowLeftRight}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5">Requester</th>
                  <th className="px-4 py-2.5">Target Colleague</th>
                  <th className="px-4 py-2.5">Exchange Date &amp; Timeline</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Notes</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {requests.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-nav/40">
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-ink">{r.requester_name}</p>
                      <p className="text-[11px] text-muted">{r.requester_code ?? "—"}</p>
                      <p className="mt-1 text-[11px] text-muted whitespace-nowrap">
                        {r.requester_shift_name} · {formatTime(r.requester_scheduled_start)}–
                        {formatTime(r.requester_scheduled_end)}
                        {r.requester_crosses_midnight ? " (+1d)" : ""}
                      </p>
                      <p className="text-[10px] text-muted">
                        {r.requester_employment_type.replace(/_/g, " ")} · break{" "}
                        {r.requester_break_minutes ?? 0}m
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-ink">{r.target_name}</p>
                      <p className="text-[11px] text-muted">{r.target_code ?? "—"}</p>
                      <p className="text-[11px] text-muted">{r.target_email}</p>
                      <p className="mt-1 text-[11px] text-muted whitespace-nowrap">
                        {r.target_shift_name} · {formatTime(r.target_scheduled_start)}–
                        {formatTime(r.target_scheduled_end)}
                        {r.target_crosses_midnight ? " (+1d)" : ""}
                      </p>
                      <p className="text-[10px] text-muted">
                        {r.target_employment_type.replace(/_/g, " ")} · break{" "}
                        {r.target_break_minutes ?? 0}m
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1 text-[11px] text-muted">
                        <span className="font-medium text-[11px] text-ink">
                          {formatDate(r.work_date || r.requester_work_date)}
                        </span>
                        <span className="text-[10px]">
                          If approved, {r.requester_name} works {r.target_shift_name} and{" "}
                          {r.target_name} works {r.requester_shift_name} on this date.
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="size-3" />
                          Requested {formatDateTime(r.created_at)}
                        </span>
                        {r.target_responded_at ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            Target responded {formatDateTime(r.target_responded_at)}
                          </span>
                        ) : null}
                        {r.approver_decided_at ? (
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck className="size-3" />
                            Approver decided {formatDateTime(r.approver_decided_at)}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(r.status)}>{humanize(r.status)}</Badge>
                    </td>
                    <td className="max-w-[210px] px-4 py-3 text-[11px] text-muted">
                      {r.requester_note ? (
                        <p className="mb-1">
                          <span className="font-medium text-ink">Requester:</span> {r.requester_note}
                        </p>
                      ) : null}
                      {r.target_note ? (
                        <p className="mb-1">
                          <span className="font-medium text-ink">Target:</span> {r.target_note}
                        </p>
                      ) : null}
                      {r.approver_note ? (
                        <p>
                          <span className="font-medium text-ink">Approver:</span> {r.approver_note}
                        </p>
                      ) : null}
                      {!r.requester_note && !r.target_note && !r.approver_note ? "—" : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col items-end gap-1.5">
                        {r.status === "pending_approval" && canUpdate ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setDecisionTarget({ request: r, decision: "approve" });
                                setDecisionNote("");
                              }}
                              className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                            >
                              <Check className="size-3.5" /> Approve Swap
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDecisionTarget({ request: r, decision: "reject" });
                                setDecisionNote("");
                              }}
                              className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-600 hover:bg-red-100"
                            >
                              <X className="size-3.5" /> Reject
                            </button>
                          </>
                        ) : null}
                        {r.status === "pending_target" && canUpdate ? (
                          <span className="text-right text-[10px] text-muted">
                            Waiting for colleague via emailed link
                          </span>
                        ) : null}
                        {(r.status === "pending_target" || r.status === "pending_approval") && canUpdate ? (
                          <button
                            type="button"
                            onClick={() => handleCancel(r)}
                            disabled={cancelMutation.isPending}
                            className="w-full cursor-pointer rounded-md border border-ink/15 px-2.5 py-1.5 text-[11px] font-medium text-ink hover:bg-nav disabled:opacity-50"
                          >
                            Cancel Request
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
            itemLabel="requests"
          />
        ) : null}
      </Card>

      <Modal
        open={Boolean(decisionTarget)}
        onClose={() => setDecisionTarget(null)}
        title={decisionTarget?.decision === "approve" ? "Approve Shift Exchange" : "Reject Shift Exchange"}
        description={
          decisionTarget
            ? `${decisionTarget.request.requester_name} (${decisionTarget.request.requester_shift_name} ${formatTime(decisionTarget.request.requester_scheduled_start)}–${formatTime(decisionTarget.request.requester_scheduled_end)}) ↔ ${decisionTarget.request.target_name} (${decisionTarget.request.target_shift_name} ${formatTime(decisionTarget.request.target_scheduled_start)}–${formatTime(decisionTarget.request.target_scheduled_end)}) on ${formatDate(decisionTarget.request.work_date || decisionTarget.request.requester_work_date)}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setDecisionTarget(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submitDecision}
              disabled={decideMutation.isPending}
              className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60 ${
                decisionTarget?.decision === "approve"
                  ? "bg-emerald-700 hover:bg-emerald-800"
                  : "bg-red-600 hover:bg-red-700"
              }`}
            >
              {decideMutation.isPending
                ? "Processing..."
                : decisionTarget?.decision === "approve"
                  ? "Approve Exchange"
                  : "Reject Exchange"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="rounded-lg bg-nav/60 px-4 py-3 text-xs text-muted">
            {decisionTarget?.decision === "approve" ? (
              <>
                Approving records confirmed exchange assignments for this date only: the requester
                works the colleague&apos;s shift and the colleague works the requester&apos;s shift.
                Existing legacy assignments for the date are preserved as <strong>swapped</strong>,
                and attendance is matched against the exchanged assignment. The final{" "}
                <strong>Worked</strong> / <strong>Attempt</strong> / <strong>Absent</strong> status is
                recorded after the day ends.
              </>
            ) : (
              <>
                Rejecting closes the request without changing either employee&apos;s schedule. Both
                employees are notified by in-app notification and email.
              </>
            )}
            {decisionTarget?.request.target_note ? (
              <p className="mt-2 text-ink">
                Colleague note: {decisionTarget.request.target_note}
              </p>
            ) : null}
          </div>
          <Field label="Approver note (optional)">
            <textarea
              rows={3}
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
              className={inputClass}
              placeholder="Shared with both employees in notifications"
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}

export default function AdminHrmShiftExchangesPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_shift_exchange">
      <ShiftExchangesContent />
    </PermissionGate>
    </Suspense>
  );
}
