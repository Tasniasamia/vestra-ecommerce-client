"use client";

import { Suspense, useMemo, useState, type FormEvent } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  PageLoader,
  inputClass,
  selectClass,
} from "@/components/hrm/ui";
import {
  FollowupStatusBadge,
  InlineNotice,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "@/components/salesman/SalesmanShared";
import {
  useCreateSalesmanFollowup,
  useSalesmanCustomers,
  useSalesmanFollowups,
  useUpdateSalesmanFollowup,
} from "@/hooks/api/use-salesman";
import { getApiErrorMessage } from "@/lib/api/client";
import type { SalesmanFollowup, SalesmanFollowupStatus } from "@/lib/api/types";
import { formatDateTime } from "@/lib/payments";
import { cn } from "@/lib/utils";

type TabKey = "pending" | "overdue" | "completed" | "all";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "pending", label: "Pending" },
  { key: "overdue", label: "Overdue" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
];

function FollowupsContent() {
  const [tab, setTab] = useState<TabKey>("pending");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [completing, setCompleting] = useState<SalesmanFollowup | null>(null);
  const [rescheduling, setRescheduling] = useState<SalesmanFollowup | null>(null);

  const queryFilters = useMemo(() => {
    const status: SalesmanFollowupStatus | undefined =
      tab === "pending" || tab === "overdue" ? "pending" : tab === "completed" ? "completed" : undefined;
    return {
      ...(status ? { status } : {}),
      ...(tab === "overdue" ? { overdue: true } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    };
  }, [tab, search]);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useSalesmanFollowups(queryFilters);
  const customersQuery = useSalesmanCustomers({});
  const createFollowup = useCreateSalesmanFollowup();
  const updateFollowup = useUpdateSalesmanFollowup();

  const followups = data?.followups ?? [];
  const verifiedCustomers = (customersQuery.data?.customers ?? []).filter(
    (c) => Boolean(c.verified_at),
  );

  const [createForm, setCreateForm] = useState({
    customer_user_id: "",
    note: "",
    follow_up_at: "",
    next_follow_up_at: "",
  });
  const [completeForm, setCompleteForm] = useState({
    outcome: "",
    next_follow_up_at: "",
  });
  const [rescheduleForm, setRescheduleForm] = useState({
    follow_up_at: "",
    next_follow_up_at: "",
    note: "",
  });

  const openCreate = () => {
    const inOneHour = new Date(Date.now() + 60 * 60 * 1000);
    setCreateForm({
      customer_user_id: "",
      note: "",
      follow_up_at: toDateTimeLocalValue(inOneHour.toISOString()),
      next_follow_up_at: "",
    });
    setCreateOpen(true);
  };

  const submitCreate = (e: FormEvent) => {
    e.preventDefault();
    const followUpAt = fromDateTimeLocalValue(createForm.follow_up_at);
    if (!createForm.customer_user_id || !followUpAt) {
      toast.error("Select a verified customer and a follow-up date/time.");
      return;
    }
    createFollowup.mutate(
      {
        customer_user_id: createForm.customer_user_id,
        note: createForm.note.trim(),
        follow_up_at: followUpAt,
        next_follow_up_at: fromDateTimeLocalValue(createForm.next_follow_up_at),
      },
      {
        onSuccess: () => {
          toast.success("Follow-up scheduled as Pending. Mark it completed with an outcome once done.");
          setCreateOpen(false);
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Could not schedule the follow-up.")),
      },
    );
  };

  const openComplete = (f: SalesmanFollowup) => {
    setCompleteForm({
      outcome: "",
      next_follow_up_at: f.next_follow_up_at ? toDateTimeLocalValue(f.next_follow_up_at) : "",
    });
    setCompleting(f);
  };

  const submitComplete = (e: FormEvent) => {
    e.preventDefault();
    if (!completing) return;
    if (!completeForm.outcome.trim()) {
      toast.error("An outcome is required to complete a follow-up.");
      return;
    }
    updateFollowup.mutate(
      {
        id: completing.id,
        status: "completed",
        outcome: completeForm.outcome.trim(),
        next_follow_up_at: fromDateTimeLocalValue(completeForm.next_follow_up_at),
      },
      {
        onSuccess: () => {
          toast.success("Follow-up marked as completed.");
          setCompleting(null);
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Could not complete the follow-up.")),
      },
    );
  };

  const openReschedule = (f: SalesmanFollowup) => {
    setRescheduleForm({
      follow_up_at: toDateTimeLocalValue(f.follow_up_at),
      next_follow_up_at: f.next_follow_up_at ? toDateTimeLocalValue(f.next_follow_up_at) : "",
      note: f.note ?? "",
    });
    setRescheduling(f);
  };

  const submitReschedule = (e: FormEvent) => {
    e.preventDefault();
    if (!rescheduling) return;
    const followUpAt = fromDateTimeLocalValue(rescheduleForm.follow_up_at);
    if (!followUpAt) {
      toast.error("A valid follow-up date/time is required.");
      return;
    }
    updateFollowup.mutate(
      {
        id: rescheduling.id,
        follow_up_at: followUpAt,
        next_follow_up_at: fromDateTimeLocalValue(rescheduleForm.next_follow_up_at),
        note: rescheduleForm.note.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Follow-up rescheduled.");
          setRescheduling(null);
        },
        onError: (err) =>
          toast.error(getApiErrorMessage(err, "Could not update the follow-up.")),
      },
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Follow-ups"
        description="Track every conversation with your customers. New follow-ups always start Pending; completing one requires recording an outcome."
        actions={
          <>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav disabled:opacity-60"
            >
              <RefreshCw className={isFetching ? "size-3.5 animate-spin" : "size-3.5"} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-ink/90"
            >
              <Plus className="size-3.5" /> Schedule follow-up
            </button>
          </>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-lg border border-ink/8 bg-nav/60 p-1" role="tablist">
            {TABS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                onClick={() => setTab(item.key)}
                className={cn(
                  "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  tab === item.key ? "bg-white text-ink shadow-xs" : "text-muted hover:text-ink",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <label className="block w-full sm:w-64">
            <span className="mb-1 block text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
              Search customer
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, email or phone..."
              className={`${inputClass} py-1.5 text-xs`}
            />
          </label>
        </div>

        {isError ? (
          <ErrorBanner
            message={getApiErrorMessage(error, "Unable to load your follow-ups.")}
          />
        ) : isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted">
            <Loader2 className="size-4 animate-spin" /> Loading follow-ups...
          </div>
        ) : followups.length === 0 ? (
          <EmptyState
            title={tab === "overdue" ? "No overdue follow-ups" : "No follow-ups found"}
            description="Schedule a follow-up for one of your verified customers to keep the relationship warm."
            icon={CalendarClock}
            action={
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-white"
              >
                <Plus className="size-3.5" /> Schedule follow-up
              </button>
            }
          />
        ) : (
          <ul className="space-y-3">
            {followups.map((f) => (
              <li
                key={f.id}
                className="rounded-lg border border-ink/8 bg-white px-4 py-3.5 shadow-[0_2px_10px_rgba(24,34,45,0.03)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="m-0 text-sm font-medium text-ink">
                        {f.customer_name || "Customer"}
                      </p>
                      <FollowupStatusBadge followup={f} />
                    </div>
                    <p className="m-0 mt-0.5 text-xs text-muted">
                      {f.customer_email}
                      {f.customer_phone ? ` · ${f.customer_phone}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {f.status === "pending" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openComplete(f)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-ink/90"
                        >
                          <CheckCircle2 className="size-3.5" /> Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => openReschedule(f)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-ink/15 bg-white px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-nav"
                        >
                          <Clock className="size-3.5" /> Reschedule
                        </button>
                      </>
                    ) : (
                      <Badge tone="success">Completed</Badge>
                    )}
                  </div>
                </div>

                <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-3">
                  <div>
                    <p className="m-0 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                      Follow-up due
                    </p>
                    <p className="m-0 mt-1 text-ink">{formatDateTime(f.follow_up_at)}</p>
                  </div>
                  <div>
                    <p className="m-0 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                      Next follow-up
                    </p>
                    <p className="m-0 mt-1 text-ink">
                      {f.next_follow_up_at ? formatDateTime(f.next_follow_up_at) : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="m-0 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                      Completed
                    </p>
                    <p className="m-0 mt-1 text-ink">
                      {f.completed_at ? formatDateTime(f.completed_at) : "—"}
                    </p>
                  </div>
                </div>

                {f.note ? (
                  <p className="m-0 mt-3 rounded-md bg-nav/50 px-3 py-2 text-xs leading-relaxed text-ink">
                    <span className="font-medium">Note:</span> {f.note}
                  </p>
                ) : null}
                {f.outcome ? (
                  <p className="m-0 mt-2 rounded-md border border-emerald-600/15 bg-emerald-50/60 px-3 py-2 text-xs leading-relaxed text-emerald-800">
                    <span className="font-medium">Outcome:</span> {f.outcome}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* Create follow-up */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule a follow-up"
        description="Follow-ups are always created as Pending. Only verified customers attributed to you are eligible."
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-followup-form"
              disabled={createFollowup.isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {createFollowup.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Schedule follow-up
            </button>
          </>
        }
      >
        <form id="create-followup-form" onSubmit={submitCreate} className="space-y-4">
          <Field label="Customer" required>
            <select
              value={createForm.customer_user_id}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, customer_user_id: e.target.value }))
              }
              className={selectClass}
              required
            >
              <option value="">
                {customersQuery.isLoading
                  ? "Loading customers..."
                  : verifiedCustomers.length === 0
                    ? "No verified customers yet"
                    : "Select a verified customer"}
              </option>
              {verifiedCustomers.map((c) => (
                <option key={c.customer_user_id} value={c.customer_user_id}>
                  {c.customer_name} · {c.customer_email}
                </option>
              ))}
            </select>
          </Field>
          {!customersQuery.isLoading && verifiedCustomers.length === 0 ? (
            <InlineNotice tone="warning">
              You need at least one verified onboarded customer before scheduling follow-ups. Share
              your referral link or register a customer from My Customers.
            </InlineNotice>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Follow-up date & time" required>
              <input
                type="datetime-local"
                value={createForm.follow_up_at}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, follow_up_at: e.target.value }))
                }
                className={inputClass}
                required
              />
            </Field>
            <Field label="Next follow-up (optional)">
              <input
                type="datetime-local"
                value={createForm.next_follow_up_at}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, next_follow_up_at: e.target.value }))
                }
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Note" hint="What should you talk about? (optional)">
            <textarea
              value={createForm.note}
              onChange={(e) => setCreateForm((p) => ({ ...p, note: e.target.value }))}
              rows={3}
              placeholder="e.g. Confirm delivery address and suggest matching accessories"
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>

      {/* Complete follow-up */}
      <Modal
        open={Boolean(completing)}
        onClose={() => setCompleting(null)}
        title="Complete follow-up"
        description={
          completing
            ? `${completing.customer_name || "Customer"} · due ${formatDateTime(completing.follow_up_at)}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setCompleting(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="complete-followup-form"
              disabled={updateFollowup.isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {updateFollowup.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Mark completed
            </button>
          </>
        }
      >
        <form id="complete-followup-form" onSubmit={submitComplete} className="space-y-4">
          <Field label="Outcome" required hint="Required before a follow-up can be completed.">
            <textarea
              value={completeForm.outcome}
              onChange={(e) =>
                setCompleteForm((p) => ({ ...p, outcome: e.target.value }))
              }
              rows={3}
              placeholder="e.g. Customer confirmed the order and will pay on delivery"
              className={inputClass}
              required
            />
          </Field>
          <Field label="Next follow-up (optional)">
            <input
              type="datetime-local"
              value={completeForm.next_follow_up_at}
              onChange={(e) =>
                setCompleteForm((p) => ({ ...p, next_follow_up_at: e.target.value }))
              }
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>

      {/* Reschedule follow-up */}
      <Modal
        open={Boolean(rescheduling)}
        onClose={() => setRescheduling(null)}
        title="Reschedule follow-up"
        description={
          rescheduling
            ? `${rescheduling.customer_name || "Customer"} · currently ${formatDateTime(rescheduling.follow_up_at)}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setRescheduling(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="reschedule-followup-form"
              disabled={updateFollowup.isPending}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {updateFollowup.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Save changes
            </button>
          </>
        }
      >
        <form id="reschedule-followup-form" onSubmit={submitReschedule} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Follow-up date & time" required>
              <input
                type="datetime-local"
                value={rescheduleForm.follow_up_at}
                onChange={(e) =>
                  setRescheduleForm((p) => ({ ...p, follow_up_at: e.target.value }))
                }
                className={inputClass}
                required
              />
            </Field>
            <Field label="Next follow-up (optional)">
              <input
                type="datetime-local"
                value={rescheduleForm.next_follow_up_at}
                onChange={(e) =>
                  setRescheduleForm((p) => ({ ...p, next_follow_up_at: e.target.value }))
                }
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Note">
            <textarea
              value={rescheduleForm.note}
              onChange={(e) => setRescheduleForm((p) => ({ ...p, note: e.target.value }))}
              rows={3}
              className={inputClass}
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}

export default function SalesmanFollowupsPage() {
  return (
    <PermissionGate moduleKey="salesman">
      <Suspense fallback={<PageLoader label="Loading follow-ups..." />}>
        <FollowupsContent />
      </Suspense>
    </PermissionGate>
  );
}
