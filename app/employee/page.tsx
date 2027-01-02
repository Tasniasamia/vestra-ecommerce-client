"use client";

import { useMoney } from "@/hooks/use-money";
import { Suspense } from "react";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  Banknote,
  Bell,
  CalendarDays,
  CalendarOff,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Timer,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  useClockIn,
  useClockOut,
  useEmployeeDashboard,
} from "@/hooks/api/use-hrm";
import { useMe } from "@/hooks/api/use-auth";
import {
  listPermittedEcommerceSections,
  listPermittedHrmSections,
} from "@/lib/hrm-permissions";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatExactDuration,
  formatSecondsDuration,
  formatTime,
  formatWorkingDays,
  humanize,
} from "@/lib/hrm-format";
import { PayrollBreakdown } from "@/components/hrm/PayrollBreakdown";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PageLoader,
  ProgressBar,
  StatCard,
  statusTone,
} from "@/components/hrm/ui";

function EmployeeDashboardPageContent() {
  const money = useMoney();
  const { data, isLoading, isError, error, refetch } = useEmployeeDashboard();
  const { data: meData } = useMe();
  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const staffSections = [
    ...listPermittedEcommerceSections(meData?.user?.role, meData?.permissions),
    ...listPermittedHrmSections(meData?.user?.role, meData?.permissions),
  ];

  if (isLoading) return <PageLoader label="Loading your dashboard..." />;
  if (isError || !data) {
    return (
      <div className="space-y-4">
        <ErrorBanner
          message={getApiErrorMessage(error, "Unable to load your dashboard.")}
        />
        <button
          type="button"
          onClick={() => refetch()}
          className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
        >
          Retry
        </button>
      </div>
    );
  }

  const employee = data.employee;
  const monthly = data.monthly_attendance;
  const performance = data.performance;
  const today = data.today_attendance;
  const clockedIn = Boolean(today && !today.clock_out_at);
  const session = data.session_summary;
  const workConfig = data.work_config;
  const todaySchedule = data.today_schedule ?? null;
  const todayIsWorkingDay = data.today_is_working_day;
  const todayNote = data.today_note ?? null;
  const effectiveShift = workConfig?.effective_shift;
  const todayOff = todayIsWorkingDay === false && !todaySchedule && !today;

  const handleClockIn = () => {
    clockIn.mutate(undefined, {
      onSuccess: () => toast.success("Clocked in successfully."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleClockOut = () => {
    clockOut.mutate(undefined, {
      onSuccess: () => toast.success("Clocked out successfully."),
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Welcome back, ${employee.full_name.split(" ")[0] ?? "there"}`}
        description={`${employee.designation ?? "Team member"}${
          employee.department ? ` · ${employee.department}` : ""
        } · ${employee.employee_code ?? "—"} · ${formatDate(data.date)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone(employee.status)}>{humanize(employee.status)}</Badge>
            <Badge tone="neutral">{humanize(employee.employment_type)}</Badge>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Today's attendance"
          value={
            clockedIn
              ? "Clocked in"
              : today?.clock_out_at
                ? "Clocked out"
                : "Not clocked in"
          }
          sub={
            today
              ? `${formatTime(today.clock_in_at)}${
                  today.clock_out_at ? ` → ${formatTime(today.clock_out_at)}` : " → now"
                }`
              : "Start your workday below"
          }
          icon={Clock}
          tone={clockedIn ? "success" : today?.clock_out_at ? "info" : "warning"}
        />
        <StatCard
          label="This month's attendance"
          value={monthly ? ` ${monthly.total_records}` : "—"}
          sub={
            monthly
              ? `${monthly.late_days} late · ${monthly.absent_days} absent · ${formatDuration(
                  monthly.worked_minutes,
                )} worked`
              : "No records yet"
          }
          icon={CalendarDays}
          tone="info"
        />
        <StatCard
          label="Performance rank"
          value={performance ? `#${performance.rank}` : "—"}
          sub={
            performance
              ? `Score ${performance.score.toFixed(2)} / 100 · ${performance.total_employees} employees`
              : "No performance data yet"
          }
          icon={Award}
          tone="success"
        />
        <StatCard
          label="Current salary"
          value={
            data.current_salary
              ? money(
                  Number(data.current_salary.basic_salary) +
                    Number(data.current_salary.house_rent_allowance) +
                    Number(data.current_salary.medical_allowance) +
                    Number(data.current_salary.transport_allowance) +
                    Number(data.current_salary.other_allowances),
                  data.current_salary.currency,
                )
              : "—"
          }
          sub={
            data.current_salary
              ? `Effective ${formatDate(data.current_salary.effective_from)} · ${humanize(
                  data.current_salary.change_type,
                )}`
              : "No salary revision recorded"
          }
          icon={Wallet}
          tone="warning"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card
          title="Today's Time Clock"
          description="Clock in when you start and clock out when you finish. Any arrival after your exact scheduled start is recorded as late, to the second, using your assigned schedule."
          className="lg:col-span-1"
        >
          <div className="space-y-4">
            <div className="rounded-xl border border-ink/8 bg-white p-3.5">
              <p className="text-[10px] font-semibold tracking-wide text-muted uppercase">
                My work schedule
              </p>
              {todaySchedule ? (
                <div className="mt-2 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-ink">{todaySchedule.shiftName}</span>
                    <Badge tone={todaySchedule.source === "weekly_pattern" ? "info" : "neutral"}>
                      {todaySchedule.source === "exchange"
                        ? "Confirmed exchange"
                        : todaySchedule.source === "weekly_pattern"
                          ? "Recurring pattern"
                          : "Roster"}
                    </Badge>
                  </div>
                  <p className="text-muted">
                    Scheduled{" "}
                    <strong className="font-medium text-ink">
                      {formatTime(todaySchedule.scheduledStart)} –{" "}
                      {formatTime(todaySchedule.scheduledEnd)}
                    </strong>
                    {todaySchedule.crossesMidnight ? " (+1 day)" : ""}
                  </p>
                  <p className="text-muted">
                    Break <strong className="font-medium text-ink">{todaySchedule.breakMinutes} min</strong>
                    {effectiveShift?.dailyWorkingMinutes
                      ? ` · Daily working time ${Math.floor(
                          effectiveShift.dailyWorkingMinutes / 60,
                        )}h ${effectiveShift.dailyWorkingMinutes % 60}m`
                      : ""}
                  </p>
                </div>
              ) : todayOff ? (
                <p className="mt-2 text-xs text-muted">
                  Today is not a scheduled working day
                  {workConfig?.working_days
                    ? ` (you work ${formatWorkingDays(workConfig.working_days)}).`
                    : "."}
                </p>
              ) : effectiveShift?.startTime && effectiveShift?.endTime ? (
                <p className="mt-2 text-xs text-muted">
                  {effectiveShift.shiftName ?? "Custom schedule"} ·{" "}
                  {formatTime(effectiveShift.startTime)} – {formatTime(effectiveShift.endTime)} ·
                  break {effectiveShift.breakMinutes} min
                </p>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  No personal schedule configured yet — your company payroll policy applies.
                </p>
              )}
              {todayNote ? (
                <p className="mt-2 rounded-md bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                  {todayNote}
                </p>
              ) : null}
            </div>

            <div className="rounded-xl border border-ink/8 bg-nav/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] tracking-wide text-muted uppercase">Status</p>
                  <p className="mt-1 text-lg font-semibold text-ink">
                    {clockedIn
                      ? "Currently working"
                      : today?.clock_out_at
                        ? "Day completed"
                        : "Not started"}
                  </p>
                </div>
                <div
                  className={`flex size-11 items-center justify-center rounded-full ${
                    clockedIn
                      ? "bg-emerald-100 text-emerald-700"
                      : today?.clock_out_at
                        ? "bg-sky-100 text-sky-700"
                        : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {clockedIn ? (
                    <Timer className="size-5" />
                  ) : today?.clock_out_at ? (
                    <CheckCircle2 className="size-5" />
                  ) : (
                    <Clock className="size-5" />
                  )}
                </div>
              </div>
              {today ? (
                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-muted">Clock in</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {formatTime(today.clock_in_at)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Clock out</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {today.clock_out_at ? formatTime(today.clock_out_at) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Worked</dt>
                    <dd className="mt-0.5 font-medium text-ink">
                      {today.worked_seconds !== undefined
                        ? formatExactDuration(today.worked_seconds)
                        : formatDuration(today.worked_minutes)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Status</dt>
                    <dd className="mt-0.5">
                      <Badge tone={statusTone(today.status)}>{humanize(today.status)}</Badge>
                    </dd>
                  </div>
                  {(today.late_seconds ?? 0) > 0 || today.late_minutes > 0 ? (
                    <div>
                      <dt className="text-muted">Late by</dt>
                      <dd className="mt-0.5 font-medium text-amber-700">
                        {formatExactDuration(
                          today.late_seconds ?? today.late_minutes * 60,
                        )}
                      </dd>
                    </div>
                  ) : null}
                  {(today.early_leave_seconds ?? 0) > 0 || today.early_leave_minutes > 0 ? (
                    <div>
                      <dt className="text-muted">Early leave</dt>
                      <dd className="mt-0.5 font-medium text-amber-700">
                        {formatExactDuration(
                          today.early_leave_seconds ?? today.early_leave_minutes * 60,
                        )}
                      </dd>
                    </div>
                  ) : null}
                  {(today.overtime_seconds ?? 0) > 0 || today.overtime_minutes > 0 ? (
                    <div>
                      <dt className="text-muted">Overtime</dt>
                      <dd className="mt-0.5 font-medium text-emerald-700">
                        {formatExactDuration(
                          today.overtime_seconds ?? today.overtime_minutes * 60,
                        )}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              ) : (
                <p className="mt-3 text-xs text-muted">
                  No attendance recorded for today yet.
                </p>
              )}
            </div>

            {clockedIn ? (
              <button
                type="button"
                onClick={handleClockOut}
                disabled={clockOut.isPending}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
              >
                <LogOut className="size-4" />
                {clockOut.isPending ? "Clocking out..." : "Clock Out"}
              </button>
            ) : today?.clock_out_at ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800">
                You have completed today&apos;s attendance. See you tomorrow!
              </p>
            ) : todayOff ? (
              <p className="rounded-lg bg-nav px-3 py-2.5 text-xs text-muted">
                {todayNote ?? "Today is a weekly off / non-working day — no clock-in is required."}
              </p>
            ) : (
              <button
                type="button"
                onClick={handleClockIn}
                disabled={clockIn.isPending}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
              >
                <LogIn className="size-4" />
                {clockIn.isPending ? "Clocking in..." : "Clock In"}
              </button>
            )}

            <Link
              href="/employee/attendance"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-ink/15 bg-white px-4 py-2 text-xs font-medium text-ink hover:bg-nav"
            >
              View attendance history <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </Card>

        <Card
          title="This Month at a Glance"
          description={
            data.month_period
              ? `${formatDate(data.month_period.from)} – ${formatDate(data.month_period.to)}`
              : "Current month"
          }
          className="lg:col-span-2"
        >
          {monthly ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <MetricTile label="Present" value={monthly.present_days} tone="emerald" />
              <MetricTile label="Late" value={monthly.late_days} tone="amber" />
              <MetricTile
                label="Early leave"
                value={monthly.early_leave_days}
                tone="amber"
              />
              <MetricTile label="Half day" value={monthly.half_days} tone="sky" />
              <MetricTile label="Absent" value={monthly.absent_days} tone="red" />
              <MetricTile
                label="Late time"
                value={formatExactDuration(
                  monthly.total_late_seconds ?? monthly.total_late_minutes * 60,
                )}
                tone="amber"
              />
              <MetricTile
                label="Overtime"
                value={formatDuration(monthly.overtime_minutes)}
                tone="emerald"
              />
              <MetricTile
                label="Worked"
                value={formatExactDuration(
                  monthly.worked_seconds ?? monthly.worked_minutes * 60,
                )}
                tone="sky"
              />
            </div>
          ) : (
            <EmptyState
              title="No monthly summary yet"
              description="Attendance totals will appear once records exist."
              icon={CalendarDays}
            />
          )}

          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">
                  Leave Balances
                </h3>
                <Link
                  href="/employee/leave"
                  className="text-[11px] font-medium text-ink hover:underline"
                >
                  Request leave
                </Link>
              </div>
              {data.leave_balances.length === 0 ? (
                <p className="text-xs text-muted">No leave balances assigned yet.</p>
              ) : (
                <ul className="space-y-2.5">
                  {data.leave_balances.slice(0, 4).map((b) => (
                    <li key={b.leave_type_id}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink">{b.name}</span>
                        <span className="text-muted tabular-nums">
                          {b.available_days} / {b.annual_quota_days} days
                        </span>
                      </div>
                      <div className="mt-1">
                        <ProgressBar
                          value={
                            b.annual_quota_days > 0
                              ? (b.available_days / b.annual_quota_days) * 100
                              : 0
                          }
                          tone="emerald"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-nav/50 px-3 py-2.5 text-xs">
                <span className="text-muted">Pending leave requests</span>
                <Link
                  href="/employee/leave"
                  className="font-semibold text-ink hover:underline"
                >
                  {data.pending_leave_requests}
                </Link>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-nav/50 px-3 py-2.5 text-xs">
                <span className="text-muted">Pending shift exchanges</span>
                <Link
                  href="/employee/schedule"
                  className="font-semibold text-ink hover:underline"
                >
                  {data.pending_shift_exchanges}
                </Link>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-nav/50 px-3 py-2.5 text-xs">
                <span className="text-muted">Unread notifications</span>
                <Link
                  href="/employee/notifications"
                  className="inline-flex items-center gap-1 font-semibold text-ink hover:underline"
                >
                  <Bell className="size-3.5" /> {data.unread_notifications}
                </Link>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-nav/50 px-3 py-2.5 text-xs">
                <span className="text-muted">Payslips available</span>
                <Link
                  href="/employee/payslips"
                  className="font-semibold text-ink hover:underline"
                >
                  {data.payslip_count}
                </Link>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card
          title="Performance Snapshot"
          description={
            performance
              ? `${formatDate(performance.period.from)} – ${formatDate(performance.period.to)}`
              : "Current month"
          }
          actions={
            <Link
              href="/employee/performance"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
            >
              Details <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {performance ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] tracking-wide text-muted uppercase">Score</p>
                  <p className="text-3xl font-semibold tracking-tight text-ink tabular-nums">
                    {performance.score.toFixed(2)}
                    <span className="ml-1 text-sm font-normal text-muted">/ 100</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] tracking-wide text-muted uppercase">Rank</p>
                  <p className="text-lg font-semibold text-ink">
                    #{performance.rank}{" "}
                    <span className="text-xs font-normal text-muted">
                      of {performance.total_employees}
                    </span>
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                <ScoreBar
                  label="Attendance rate"
                  value={performance.breakdown.attendance_rate}
                  weight={performance.breakdown.weights.attendance}
                />
                <ScoreBar
                  label="Punctuality rate"
                  value={performance.breakdown.punctuality_rate}
                  weight={performance.breakdown.weights.punctuality}
                />
                <ScoreBar
                  label="Overtime score"
                  value={performance.breakdown.overtime_score}
                  weight={performance.breakdown.weights.overtime}
                />
              </div>
              {performance.scoring ? (
                <p className="rounded-lg bg-nav/50 px-3 py-2 text-[11px] text-muted">
                  Weights: attendance {performance.scoring.weights.attendance}, punctuality{" "}
                  {performance.scoring.weights.punctuality}, overtime{" "}
                  {performance.scoring.weights.overtime}; overtime points per hour{" "}
                  {performance.scoring.overtime_points_per_hour}.
                </p>
              ) : null}
            </div>
          ) : (
            <EmptyState
              title="No performance data yet"
              description="Your score appears after attendance records are added for the current period."
              icon={Award}
            />
          )}
        </Card>

        <Card
          title="Salary & Payslips"
          description={
            data.current_salary
              ? `Current package effective ${formatDate(data.current_salary.effective_from)}`
              : "No salary history yet"
          }
          actions={
            <Link
              href="/employee/payslips"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
            >
              Payslips <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          <div className="space-y-4">
            {data.current_salary ? (
              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                <PayLine label="Basic" value={data.current_salary.basic_salary} currency={data.current_salary.currency} />
                <PayLine label="House rent" value={data.current_salary.house_rent_allowance} currency={data.current_salary.currency} />
                <PayLine label="Medical" value={data.current_salary.medical_allowance} currency={data.current_salary.currency} />
                <PayLine label="Transport" value={data.current_salary.transport_allowance} currency={data.current_salary.currency} />
                <PayLine label="Other" value={data.current_salary.other_allowances} currency={data.current_salary.currency} />
                <PayLine
                  label="Gross"
                  value={
                    Number(data.current_salary.basic_salary) +
                    Number(data.current_salary.house_rent_allowance) +
                    Number(data.current_salary.medical_allowance) +
                    Number(data.current_salary.transport_allowance) +
                    Number(data.current_salary.other_allowances)
                  }
                  currency={data.current_salary.currency}
                  strong
                />
              </div>
            ) : (
              <p className="text-xs text-muted">
                Salary details are managed by HR and will appear here once recorded.
              </p>
            )}

            {data.latest_payslip ? (
              <div className="rounded-xl border border-ink/8 bg-nav/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] tracking-wide text-muted uppercase">
                      Latest payslip
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-ink">
                      {formatDate(data.latest_payslip.period_start)} –{" "}
                      {formatDate(data.latest_payslip.period_end)}
                    </p>
                  </div>
                  <Badge tone={statusTone(data.latest_payslip.status)}>
                    {humanize(data.latest_payslip.status)}
                  </Badge>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <p className="text-muted">Gross</p>
                    <p className="mt-0.5 font-medium text-ink">
                      {money(data.latest_payslip.gross_salary, data.latest_payslip.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">Deductions</p>
                    <p className="mt-0.5 font-medium text-ink">
                      {money(data.latest_payslip.total_deductions, data.latest_payslip.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">Net pay</p>
                    <p className="mt-0.5 font-semibold text-emerald-700">
                      {money(data.latest_payslip.net_pay, data.latest_payslip.currency)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 border-t border-border pt-4">
                  <p className="mb-2 text-[11px] font-semibold tracking-wide text-ink uppercase">
                    Salary deduction breakdown
                  </p>
                  <PayrollBreakdown
                    item={data.latest_payslip}
                    breakdown={data.latest_payslip_breakdown ?? data.latest_payslip.calculation_breakdown}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted">No payslip has been issued yet.</p>
            )}

            {(data.salary_history?.length ?? 0) > 0 ? (
              <div>
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
                  Salary History
                </h3>
                <ul className="space-y-2">
                  {data.salary_history!.slice(0, 4).map((rev) => (
                    <li
                      key={rev.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-ink/8 px-3 py-2 text-xs"
                    >
                      <span className="text-muted">{formatDate(rev.effective_from)}</span>
                      <Badge tone="neutral">{humanize(rev.change_type)}</Badge>
                      <span className="font-medium text-ink tabular-nums">
                        {money(
                          Number(rev.basic_salary) +
                            Number(rev.house_rent_allowance) +
                            Number(rev.medical_allowance) +
                            Number(rev.transport_allowance) +
                            Number(rev.other_allowances),
                          rev.currency,
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card
          title="Upcoming Working Days"
          description="Expected working days calculated from your recurring work pattern, holidays, approved leave and confirmed exchanges."
          actions={
            <Link
              href="/employee/schedule"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
            >
              Full schedule <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {data.upcoming_schedules.length === 0 ? (
            <EmptyState
              title="No upcoming working days"
              description="Expected working days from your recurring pattern or confirmed exchanges will appear here; future schedule rows are not pre-generated."
              icon={CalendarDays}
            />
          ) : (
            <ul className="divide-y divide-border">
              {data.upcoming_schedules.slice(0, 6).map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-ink">{formatDate(s.work_date)}</p>
                    <p className="mt-0.5 text-muted">
                      {s.shift_name} · {formatTime(s.scheduled_start)} –{" "}
                      {formatTime(s.scheduled_end)}
                      {s.break_minutes !== undefined ? ` · break ${s.break_minutes}m` : ""}
                    </p>
                  </div>
                  <Badge tone={s.source === "exchange" ? "info" : "neutral"}>
                    {s.source === "exchange"
                      ? "Confirmed exchange"
                      : s.source === "weekly_pattern"
                        ? "Recurring pattern"
                        : "Roster"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Recent Attendance"
          description="Your latest attendance records."
          actions={
            <Link
              href="/employee/attendance"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
            >
              All records <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {data.recent_attendance.length === 0 ? (
            <EmptyState
              title="No attendance yet"
              description="Clock in to create your first attendance record."
              icon={Clock}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-nav/80 text-[10px] font-medium tracking-wide text-muted uppercase">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">In</th>
                    <th className="px-3 py-2">Out</th>
                    <th className="px-3 py-2">Worked</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.recent_attendance.map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2 font-medium text-ink whitespace-nowrap">
                        {formatDate(r.work_date)}
                      </td>
                      <td className="px-3 py-2 text-muted">{formatTime(r.clock_in_at)}</td>
                      <td className="px-3 py-2 text-muted">
                        {r.clock_out_at ? formatTime(r.clock_out_at) : "—"}
                      </td>
                      <td className="px-3 py-2 text-muted">
                        {r.worked_seconds !== undefined
                          ? formatExactDuration(r.worked_seconds)
                          : formatDuration(r.worked_minutes)}
                      </td>
                      <td className="px-3 py-2">
                        <Badge tone={statusTone(r.status)}>{humanize(r.status)}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card
          title="Active Usage"
          description="Session duration is time since login; active usage only counts while you interact with the app."
          actions={
            <Link
              href="/employee/activity"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
            >
              Activity log <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {session ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricTile label="Total sessions" value={session.total_sessions} tone="sky" />
              <MetricTile
                label="Session time"
                value={formatSecondsDuration(session.total_session_seconds)}
                tone="sky"
              />
              <MetricTile
                label="Active usage"
                value={formatSecondsDuration(session.total_active_seconds)}
                tone="emerald"
              />
              <MetricTile
                label="Today active"
                value={formatSecondsDuration(session.today_active_seconds)}
                tone="amber"
              />
            </div>
          ) : (
            <p className="text-xs text-muted">Session data is not available yet.</p>
          )}
        </Card>

        <Card
          title="Recent Activity"
          description="Your latest account and HRM actions."
          actions={
            <Link
              href="/employee/activity"
              className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:underline"
            >
              View all <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {data.recent_activity.length === 0 ? (
            <p className="text-xs text-muted">No recent activity.</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recent_activity.map((log) => (
                <li key={log.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-ink">{humanize(log.action)}</p>
                    <p className="mt-0.5 text-muted">
                      {humanize(log.entity_type)}
                      {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted">
                    {formatDateTime(log.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {staffSections.length > 0 ? (
        <Card
          title="Staff Workspace"
          description="Admin-assigned modules you are permitted to open and manage."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {staffSections.map((section) => (
              <QuickLink
                key={section.href}
                href={section.href}
                label={section.label}
                icon={ArrowRight}
              />
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <QuickLink href="/employee/leave" label="Leave & Holidays" icon={CalendarOff} />
        <QuickLink href="/employee/schedule" label="Schedule & Exchange" icon={CalendarDays} />
        <QuickLink href="/employee/payslips" label="Payslips & Salary" icon={Banknote} />
        <QuickLink href="/employee/performance" label="Performance" icon={TrendingUp} />
        <QuickLink href="/employee/profile" label="My Profile" icon={Wallet} />
        <QuickLink href="/employee/notifications" label="Notifications" icon={Bell} />
      </div>
    </div>
  );
}

function MetricTile({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: "emerald" | "amber" | "sky" | "red";
}) {
  const toneClass =
    tone === "emerald"
      ? "bg-emerald-50 text-emerald-800 border-emerald-100"
      : tone === "amber"
        ? "bg-amber-50 text-amber-800 border-amber-100"
        : tone === "red"
          ? "bg-red-50 text-red-700 border-red-100"
          : "bg-sky-50 text-sky-800 border-sky-100";
  return (
    <div className={`rounded-xl border px-3.5 py-3 ${toneClass}`}>
      <p className="text-[10px] font-medium tracking-wide uppercase opacity-80">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function ScoreBar({
  label,
  value,
  weight,
}: {
  label: string;
  value: number;
  weight: number;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-muted">
          {label} <span className="text-[10px]">(weight {weight})</span>
        </span>
        <span className="font-medium text-ink tabular-nums">{value.toFixed(1)}%</span>
      </div>
      <ProgressBar value={value} tone={value >= 80 ? "emerald" : "amber"} />
    </div>
  );
}

function PayLine({
  label,
  value,
  currency,
  strong,
}: {
  label: string;
  value: string | number;
  currency: string;
  strong?: boolean;
}) {
  const money = useMoney();
  return (
    <div className={`rounded-lg px-3 py-2 ${strong ? "bg-ink text-white" : "bg-nav/50"}`}>
      <p className={`text-[10px] uppercase ${strong ? "text-white/70" : "text-muted"}`}>
        {label}
      </p>
      <p className={`mt-0.5 tabular-nums ${strong ? "font-semibold" : "font-medium text-ink"}`}>
        {money(value, currency)}
      </p>
    </div>
  );
}

function QuickLink({
  href,
  label,
  icon: Icon,
}: {
  href: string;
  label: string;
  icon: typeof Clock;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-xl border border-ink/10 bg-white px-3.5 py-3 text-xs font-medium text-ink transition-colors hover:bg-nav"
    >
      <Icon className="size-4 shrink-0 text-muted" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

export default function EmployeeDashboardPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeeDashboardPageContent />
    </Suspense>
  );
}
