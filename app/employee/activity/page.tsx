"use client";

import { Suspense, useMemo, useState } from "react";
import {
  Activity,
  Clock,
  FileClock,
  History,
  RefreshCw,
  Users,
} from "lucide-react";
import { useMyActivity } from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDateTime,
  formatSecondsDuration,
  humanize,
  shiftDate,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type { HrmAuditLog } from "@/lib/api/types";
import { Pagination } from "@/components/common/Pagination";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  StatCard,
  inputClass,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

function EmployeeActivityPageContent() {
  const [tab, setTab] = useState<"sessions" | "logs">("sessions");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [action, setAction] = useState("");

  const filters = useMemo(
    () => ({
      page,
      limit,
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
      ...(action.trim() ? { action: action.trim() } : {}),
    }),
    [page, limit, from, to, action],
  );

  const { data, isLoading, isError, error, refetch, isFetching } =
    useMyActivity(filters);

  const logs = data?.logs ?? [];
  const sessions = data?.sessions ?? [];
  const summary = data?.session_summary;
  const pagination = data?.pagination;

  const reset = () => {
    setFrom("");
    setTo("");
    setAction("");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Activity"
        description="Your logged-in sessions and account activity. Session duration runs from login to logout, while active usage only accumulates while you interact with the app."
        actions={
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav"
          >
            <RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total sessions"
          value={summary?.total_sessions ?? 0}
          sub="All-time logins"
          icon={Users}
        />
        <StatCard
          label="Total session time"
          value={formatSecondsDuration(summary?.total_session_seconds ?? 0)}
          sub="Login → logout"
          icon={Clock}
          tone="info"
        />
        <StatCard
          label="Active usage time"
          value={formatSecondsDuration(summary?.total_active_seconds ?? 0)}
          sub="Interaction heartbeats"
          icon={Activity}
          tone="success"
        />
        <StatCard
          label="Today"
          value={formatSecondsDuration(summary?.today_session_seconds ?? 0)}
          sub={`${formatSecondsDuration(summary?.today_active_seconds ?? 0)} active today`}
          icon={FileClock}
          tone="warning"
        />
      </div>

      <Card>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="From">
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
              className={inputClass}
            />
          </Field>
          <Field label="To">
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
              className={inputClass}
            />
          </Field>
          <Field label="Action contains">
            <input
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              className={inputClass}
              placeholder="e.g. leave, attendance"
            />
          </Field>
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={reset}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                const today = todayDhakaDate();
                setFrom(shiftDate(today, -6));
                setTo(today);
                setPage(1);
              }}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Last 7 days
            </button>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap gap-1 rounded-xl border border-ink/10 bg-white p-1">
        {(
          [
            { id: "sessions", label: "My Sessions", count: data?.session_total },
            { id: "logs", label: "My Activity Log", count: pagination?.total },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === item.id ? "bg-ink text-white" : "text-muted hover:bg-nav hover:text-ink"
            }`}
          >
            {item.label}
            {typeof item.count === "number" ? (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  tab === item.id ? "bg-white/20 text-white" : "bg-nav text-muted"
                }`}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ErrorBanner
            message={getApiErrorMessage(error, "Unable to load your activity.")}
          />
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
          >
            Retry
          </button>
        </div>
      ) : null}

      {tab === "sessions" ? (
        <Card
          title="My Login Sessions"
          description="Each session starts at login and ends at logout or token expiry. Active usage only counts time when you are actually interacting."
        >
          {isLoading ? (
            <p className="py-12 text-center text-xs text-muted">Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <EmptyState
              title="No sessions yet"
              description="Your login sessions will be tracked automatically."
              icon={Users}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass()}>
                  <tr>
                    <th className={tableCellClass()}>Login</th>
                    <th className={tableCellClass()}>Last seen</th>
                    <th className={tableCellClass()}>Session duration</th>
                    <th className={tableCellClass()}>Active usage</th>
                    <th className={tableCellClass()}>Status</th>
                    <th className={tableCellClass()}>IP address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sessions.map((s) => (
                    <tr key={s.id} className="hover:bg-nav/40">
                      <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                        {formatDateTime(s.login_at)}
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {formatDateTime(s.last_seen_at)}
                      </td>
                      <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                        {s.duration_seconds !== undefined
                          ? formatSecondsDuration(s.duration_seconds)
                          : s.logout_at
                            ? formatSecondsDuration(
                                (new Date(s.logout_at).getTime() -
                                  new Date(s.login_at).getTime()) /
                                  1000,
                              )
                            : "Open"}
                      </td>
                      <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                        {formatSecondsDuration(s.active_seconds)}
                      </td>
                      <td className={tableCellClass()}>
                        {s.logout_at ? (
                          <Badge tone="neutral">
                            {humanize(s.ended_reason ?? "logged_out")}
                          </Badge>
                        ) : (
                          <Badge tone="success">Current session</Badge>
                        )}
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted`}>
                        {s.ip_address ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[11px] text-muted">
            Showing your latest {sessions.length} session(s). Use the date filter to narrow the
            audit log below.
          </p>
        </Card>
      ) : (
        <Card
          title="My Activity Log"
          description="Audit trail of your own account actions."
        >
          {isLoading ? (
            <p className="py-12 text-center text-xs text-muted">Loading activity log...</p>
          ) : logs.length === 0 ? (
            <EmptyState
              title="No activity found"
              description="No activity records match the current filters."
              icon={History}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass()}>
                  <tr>
                    <th className={tableCellClass()}>When</th>
                    <th className={tableCellClass()}>Action</th>
                    <th className={tableCellClass()}>Entity</th>
                    <th className={tableCellClass()}>IP address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log: HrmAuditLog) => (
                    <tr key={log.id} className="hover:bg-nav/40">
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className={tableCellClass()}>
                        <Badge tone="neutral">{humanize(log.action)}</Badge>
                      </td>
                      <td className={tableCellClass()}>
                        <p className="text-xs font-medium text-ink">
                          {humanize(log.entity_type)}
                        </p>
                        <p className="font-mono text-[10px] text-muted">
                          {log.entity_id ? log.entity_id.slice(0, 12) : "—"}
                        </p>
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted`}>
                        {log.ip_address ?? "—"}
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
              limitOptions={[15, 25, 50]}
              itemLabel="events"
            />
          ) : null}
        </Card>
      )}
    </div>
  );
}

export default function EmployeeActivityPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeeActivityPageContent />
    </Suspense>
  );
}
