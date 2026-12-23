"use client";

import { Suspense, useMemo, useState } from "react";
import {
  Activity,
  Clock,
  FileClock,
  Filter,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { useHrmActivity } from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDateTime,
  formatSecondsDuration,
  humanize,
  shiftDate,
  todayDhakaDate,
} from "@/lib/hrm-format";
import type { HrmAuditLog } from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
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
  selectClass,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

const ENTITY_OPTIONS = [
  "employee",
  "salary_revision",
  "employee_permission",
  "shift",
  "schedule",
  "attendance",
  "leave_type",
  "leave_request",
  "leave_balance",
  "holiday",
  "special_working_day",
  "shift_exchange",
  "payroll_policy",
  "payroll_run",
  "payroll_adjustment",
  "payout",
  "performance_settings",
  "auth",
  "user",
];

function summarizeValues(value: unknown): string {
  if (value === null || value === undefined) return "—";
  try {
    const text = typeof value === "string" ? value : JSON.stringify(value);
    return text.length > 160 ? `${text.slice(0, 157)}...` : text;
  } catch {
    return String(value);
  }
}

function ActivityContent() {
  const [tab, setTab] = useState<"overview" | "sessions" | "logs">("overview");

  const [logPage, setLogPage] = useState(1);
  const [logLimit, setLogLimit] = useState(15);
  const [entityType, setEntityType] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const logFilters = useMemo(
    () => ({
      page: logPage,
      limit: logLimit,
      ...(entityType.trim() ? { entity_type: entityType.trim() } : {}),
      ...(actionFilter.trim() ? { action: actionFilter.trim() } : {}),
      ...(from ? { from } : {}),
      ...(to ? { to } : {}),
    }),
    [logPage, logLimit, entityType, actionFilter, from, to],
  );

  const {
    data: logData,
    isLoading: logsLoading,
    isError: logsError,
    error: logsErrorObj,
    refetch: refetchLogs,
    isFetching,
  } = useHrmActivity(logFilters);

  const logs = logData?.logs ?? [];
  const pagination = logData?.pagination;
  const sessions = logData?.sessions ?? [];
  const sessionTotal = logData?.session_total ?? 0;
  const summary = logData?.session_summary;
  const sessionsLoading = logsLoading;
  const sessionsError = logsError;

  const resetFilters = () => {
    setEntityType("");
    setActionFilter("");
    setFrom("");
    setTo("");
    setLogPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Activity & Session Tracking"
        description="Logged-in session duration (login to logout) is tracked separately from active usage time, which only accumulates while the user is actually interacting with the app."
        actions={
          <button
            type="button"
            onClick={() => refetchLogs()}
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
          sub={`${summary?.open_sessions ?? 0} currently open`}
          icon={Users}
        />
        <StatCard
          label="Session time"
          value={formatSecondsDuration(summary?.total_session_seconds ?? 0)}
          sub="Login → logout duration"
          icon={Clock}
          tone="info"
        />
        <StatCard
          label="Active usage time"
          value={formatSecondsDuration(summary?.total_active_seconds ?? 0)}
          sub="Interaction heartbeats only"
          icon={Activity}
          tone="success"
        />
        <StatCard
          label="Today"
          value={formatSecondsDuration(summary?.today_session_seconds ?? 0)}
          sub={`${summary?.today_sessions ?? 0} sessions · ${formatSecondsDuration(
            summary?.today_active_seconds ?? 0,
          )} active`}
          icon={FileClock}
          tone="warning"
        />
      </div>

      <Card>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Entity type">
            <select
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setLogPage(1);
              }}
              className={selectClass}
            >
              <option value="">All entities</option>
              {ENTITY_OPTIONS.map((entity) => (
                <option key={entity} value={entity}>
                  {humanize(entity)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Action contains">
            <input
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setLogPage(1);
              }}
              className={inputClass}
              placeholder="e.g. payroll, leave"
            />
          </Field>
          <Field label="From">
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setLogPage(1);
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
                setLogPage(1);
              }}
              className={inputClass}
            />
          </Field>
          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3.5 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              <Filter className="size-4" /> Reset
            </button>
            <button
              type="button"
              onClick={() => {
                const today = todayDhakaDate();
                setFrom(shiftDate(today, -6));
                setTo(today);
                setLogPage(1);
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
            { id: "overview", label: "Audit Log", count: pagination?.total },
            { id: "sessions", label: "Login Sessions", count: sessionTotal },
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

      {tab === "overview" ? (
        <Card title="Audit Trail" description="Every privileged HRM action is recorded with actor, entity and before/after values.">
          {logsError ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ErrorBanner
                message={getApiErrorMessage(logsErrorObj, "Unable to load the activity log.")}
              />
              <button
                type="button"
                onClick={() => refetchLogs()}
                className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
              >
                Retry
              </button>
            </div>
          ) : null}
          {logsLoading ? (
            <p className="py-12 text-center text-xs text-muted">Loading activity log...</p>
          ) : logs.length === 0 ? (
            <EmptyState
              title="No activity found"
              description="No audit records match the current filters."
              icon={Search}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass()}>
                  <tr>
                    <th className={tableCellClass()}>When</th>
                    <th className={tableCellClass()}>Actor</th>
                    <th className={tableCellClass()}>Action</th>
                    <th className={tableCellClass()}>Entity</th>
                    <th className={tableCellClass()}>Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log: HrmAuditLog) => (
                    <tr key={log.id} className="hover:bg-nav/40">
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className={tableCellClass()}>
                        <p className="text-xs font-medium text-ink">
                          {log.actor_name ?? "System"}
                        </p>
                        <p className="text-[11px] text-muted">{log.actor_email ?? "—"}</p>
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
                      <td className={`${tableCellClass()} max-w-[320px]`}>
                        <p
                          className="truncate text-[11px] text-muted"
                          title={summarizeValues(log.new_values ?? log.metadata)}
                        >
                          {summarizeValues(log.new_values ?? log.metadata)}
                        </p>
                        {log.old_values ? (
                          <p
                            className="truncate text-[11px] text-muted/70"
                            title={summarizeValues(log.old_values)}
                          >
                            was: {summarizeValues(log.old_values)}
                          </p>
                        ) : null}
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
              limit={logLimit}
              onPageChange={setLogPage}
              onLimitChange={(l) => {
                setLogLimit(l);
                setLogPage(1);
              }}
              limitOptions={[15, 25, 50]}
              itemLabel="events"
            />
          ) : null}
        </Card>
      ) : null}

      {tab === "sessions" ? (
        <Card
          title="Login Sessions"
          description="Each row is one authenticated session from login to logout/expiry. Active time accumulates only from real interaction heartbeats."
        >
          {sessionsError ? (
            <ErrorBanner
              message={getApiErrorMessage(logsErrorObj, "Unable to load sessions.")}
            />
          ) : sessionsLoading ? (
            <p className="py-12 text-center text-xs text-muted">Loading sessions...</p>
          ) : sessions.length === 0 ? (
            <EmptyState
              title="No sessions recorded"
              description="Sessions are created on login and closed on logout, refresh-token rotation or account deactivation."
              icon={Users}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass()}>
                  <tr>
                    <th className={tableCellClass()}>User</th>
                    <th className={tableCellClass()}>Login</th>
                    <th className={tableCellClass()}>Last seen</th>
                    <th className={tableCellClass()}>Session duration</th>
                    <th className={tableCellClass()}>Active usage</th>
                    <th className={tableCellClass()}>Status</th>
                    <th className={tableCellClass()}>IP / Agent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sessions.map((session) => (
                    <tr key={session.id} className="hover:bg-nav/40">
                      <td className={tableCellClass()}>
                        <p className="text-xs font-medium text-ink">
                          {session.user_name ?? session.employee_name ?? "—"}
                        </p>
                        <p className="text-[11px] text-muted">{session.user_email ?? "—"}</p>
                        {session.employee_code ? (
                          <p className="text-[10px] text-muted">{session.employee_code}</p>
                        ) : null}
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {formatDateTime(session.login_at)}
                      </td>
                      <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                        {formatDateTime(session.last_seen_at)}
                      </td>
                      <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                        {session.duration_seconds !== undefined
                          ? formatSecondsDuration(session.duration_seconds)
                          : session.logout_at
                            ? formatSecondsDuration(
                                (new Date(session.logout_at).getTime() -
                                  new Date(session.login_at).getTime()) /
                                  1000,
                              )
                            : "Open"}
                      </td>
                      <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                        {formatSecondsDuration(session.active_seconds)}
                        <p className="text-[10px] text-muted">
                          {session.logout_at ? "final" : "live"}
                        </p>
                      </td>
                      <td className={tableCellClass()}>
                        {session.logout_at ? (
                          <Badge tone="neutral">
                            {humanize(session.ended_reason ?? "logged_out")}
                          </Badge>
                        ) : (
                          <Badge tone="success">Active now</Badge>
                        )}
                      </td>
                      <td className={`${tableCellClass()} max-w-[220px]`}>
                        <p className="truncate text-[11px] text-muted">
                          {session.ip_address ?? "—"}
                        </p>
                        <p
                          className="truncate text-[10px] text-muted/70"
                          title={session.user_agent ?? undefined}
                        >
                          {session.user_agent ?? ""}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[11px] text-muted">
            Showing the latest {sessions.length} of {sessionTotal} session(s) matching the date
            filter.
          </p>
        </Card>
      ) : null}

      <p className="text-[11px] text-muted">
        Filters from {from ? formatDate(from) : "all time"} to {to ? formatDate(to) : "now"}.
      </p>
    </div>
  );
}

export default function AdminHrmActivityPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_activity">
      <ActivityContent />
    </PermissionGate>
    </Suspense>
  );
}
