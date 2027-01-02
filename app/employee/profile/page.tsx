"use client";

import { useMoney } from "@/hooks/use-money";
import { Suspense } from "react";

import {
  BadgeCheck,
  Briefcase,
  CalendarDays,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User as UserIcon,
  Wallet,
} from "lucide-react";
import { useEmployeeProfile } from "@/hooks/api/use-hrm";
import { useMe } from "@/hooks/api/use-auth";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDateTime,
  formatTime,
  formatWorkingDays,
  humanize,
} from "@/lib/hrm-format";
import type { HrmModuleKey } from "@/lib/api/types";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  PageLoader,
  statusTone,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

const MODULE_LABELS: Record<string, string> = {
  products: "Products",
  categories: "Categories",
  looks: "Looks",
  orders: "Orders",
  payment_methods: "Payment Methods",
  pages: "Pages",
  site_settings: "Site Settings",
  faqs: "FAQs",
  contacts: "Contacts",
  hrm_dashboard: "HRM Dashboard",
  hrm_employees: "Employees",
  hrm_schedules: "Shifts & Schedules",
  hrm_attendance: "Attendance",
  hrm_leave: "Leave & Holidays",
  hrm_shift_exchange: "Shift Exchanges",
  hrm_payroll: "Payroll",
  hrm_payments: "Payments & Payouts",
  hrm_performance: "Performance",
  hrm_activity: "Activity Log",
};

function gross(rev: {
  basic_salary: string | number;
  house_rent_allowance: string | number;
  medical_allowance: string | number;
  transport_allowance: string | number;
  other_allowances: string | number;
}) {
  return (
    Number(rev.basic_salary) +
    Number(rev.house_rent_allowance) +
    Number(rev.medical_allowance) +
    Number(rev.transport_allowance) +
    Number(rev.other_allowances)
  );
}

function EmployeeProfilePageContent() {
  const money = useMoney();
  const { data, isLoading, isError, error, refetch } = useEmployeeProfile();
  const { data: meData } = useMe();

  if (isLoading) return <PageLoader label="Loading your profile..." />;
  if (isError || !data) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={getApiErrorMessage(error, "Unable to load your profile.")} />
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

  const { employee, salary_history: history, permissions, work_config: workConfig } = data;
  const current = history[0] ?? null;
  // Live permissions from /auth/me take precedence so changes granted by an
  // admin are visible immediately without re-login.
  const livePermissions = meData?.permissions ?? permissions;
  const grantedPermissions = livePermissions.filter(
    (p) =>
      (p.module_key as string) !== "hrm" &&
      (p.can_view || p.can_create || p.can_update || p.can_delete),
  );
  const user = meData?.user;

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Profile"
        description="Your employment details, compensation history and granted workspace permissions. Contact HR to correct any information."
        actions={<Badge tone={statusTone(employee.status)}>{humanize(employee.status)}</Badge>}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Employee Details" className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-4 border-b border-border pb-5">
            <div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-ink text-xl font-semibold text-white">
              {employee.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={employee.avatar_url}
                  alt={employee.full_name}
                  className="size-full object-cover"
                />
              ) : (
                employee.full_name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() ?? "")
                  .join("")
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-ink">{employee.full_name}</h2>
              <p className="text-xs text-muted">
                {employee.designation ?? "—"}
                {employee.department ? ` · ${employee.department}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="neutral">{employee.employee_code ?? "No code"}</Badge>
                <Badge tone="info">{humanize(employee.employment_type)}</Badge>
                <Badge tone={employee.user_is_active ? "success" : "danger"}>
                  {employee.user_is_active ? "Account active" : "Account disabled"}
                </Badge>
              </div>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoRow icon={Mail} label="Email" value={employee.email} />
            <InfoRow icon={Phone} label="Phone" value={employee.phone ?? "—"} />
            <InfoRow
              icon={Briefcase}
              label="Employment type"
              value={humanize(workConfig?.employment_type ?? employee.employment_type)}
            />
            <InfoRow
              icon={CalendarDays}
              label="Working days"
              value={formatWorkingDays(workConfig?.working_days ?? employee.working_days, "Policy default")}
            />
            <InfoRow
              icon={CalendarDays}
              label="Weekend"
              value={formatWorkingDays(
                workConfig?.weekend_days ?? employee.weekend_days,
                "Not configured",
              )}
            />
            <InfoRow
              icon={MapPin}
              label="Work location"
              value={employee.work_location ?? "—"}
            />
            <InfoRow
              icon={MapPin}
              label="Present address"
              value={employee.present_address ?? "—"}
            />
            <InfoRow
              icon={CalendarDays}
              label="Joined"
              value={formatDate(employee.joined_at)}
            />
            <InfoRow
              icon={CalendarDays}
              label="Last login"
              value={
                employee.user_last_login_at
                  ? formatDateTime(employee.user_last_login_at)
                  : "Never logged in"
              }
            />
            <InfoRow
              icon={CalendarDays}
              label="Created At"
              value={formatDateTime(employee.created_at)}
            />
            <InfoRow
              icon={CalendarDays}
              label="Updated At"
              value={formatDateTime(employee.updated_at)}
            />
            <InfoRow
              icon={Briefcase}
              label="Assigned shift"
              value={
                workConfig?.effective_shift?.shiftName ??
                employee.assigned_shift_name ??
                (workConfig?.effective_shift?.source === "custom" ? "Custom schedule" : "Not assigned")
              }
            />
            <InfoRow
              icon={CalendarDays}
              label="Scheduled time"
              value={
                workConfig?.effective_shift?.startTime && workConfig?.effective_shift?.endTime
                  ? `${formatTime(workConfig.effective_shift.startTime)} – ${formatTime(
                      workConfig.effective_shift.endTime,
                    )}${workConfig.effective_shift.crossesMidnight ? " (+1 day)" : ""}`
                  : "Not configured"
              }
            />
            <InfoRow
              icon={CalendarDays}
              label="Break / daily hours"
              value={
                workConfig?.effective_shift?.dailyWorkingMinutes
                  ? `${workConfig.effective_shift.breakMinutes} min break · ${Math.floor(
                      workConfig.effective_shift.dailyWorkingMinutes / 60,
                    )}h ${workConfig.effective_shift.dailyWorkingMinutes % 60}m worked`
                  : workConfig?.effective_shift?.startTime
                    ? `${workConfig.effective_shift.breakMinutes} min break`
                    : "Policy default"
              }
            />
          </dl>
        </Card>

        <Card
          title="Account"
          description="Signed-in account information."
        >
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-3 rounded-lg bg-nav/50 px-3 py-2.5">
              <UserIcon className="size-4 text-muted" />
              <div className="min-w-0">
                <p className="text-[10px] tracking-wide text-muted uppercase">Full name</p>
                <p className="truncate font-medium text-ink">
                  {user?.full_name ?? employee.full_name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-nav/50 px-3 py-2.5">
              <Mail className="size-4 text-muted" />
              <div className="min-w-0">
                <p className="text-[10px] tracking-wide text-muted uppercase">Email</p>
                <p className="truncate font-medium text-ink">{user?.email ?? employee.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg bg-nav/50 px-3 py-2.5">
              <BadgeCheck className="size-4 text-muted" />
              <div>
                <p className="text-[10px] tracking-wide text-muted uppercase">Verification</p>
                <p className="font-medium text-ink">
                  {employee.user_is_verified ? "Verified" : "Not verified"}
                </p>
              </div>
            </div>
            <p className="rounded-lg bg-nav/40 px-3 py-2.5 leading-relaxed text-muted">
              To update your name, phone number or password, use the account menu in the top bar.
              Employment and payroll fields are managed by HR.
            </p>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card
          title="Current Compensation"
          description={
            current
              ? `Effective from ${formatDate(current.effective_from)} · ${current.currency}`
              : "No salary revision recorded"
          }
        >
          {current ? (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-ink px-4 py-3 text-white">
                <p className="text-[10px] tracking-wide text-white/60 uppercase">Gross monthly</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {money(gross(current), current.currency)}
                </p>
                <p className="mt-1 text-[11px] text-white/60">
                  {humanize(current.change_type)} · {current.designation ?? employee.designation ?? "—"}
                </p>
              </div>
              <PayRow label="Basic" value={current.basic_salary} currency={current.currency} />
              <PayRow
                label="House rent allowance"
                value={current.house_rent_allowance}
                currency={current.currency}
              />
              <PayRow
                label="Medical allowance"
                value={current.medical_allowance}
                currency={current.currency}
              />
              <PayRow
                label="Transport allowance"
                value={current.transport_allowance}
                currency={current.currency}
              />
              <PayRow
                label="Other allowances"
                value={current.other_allowances}
                currency={current.currency}
              />
            </div>
          ) : (
            <EmptyState
              title="No compensation data"
              description="Your salary package will appear once HR records it."
              icon={Wallet}
            />
          )}
        </Card>

        <Card
          title="Salary & Promotion History"
          description="Append-only record of every compensation and designation change."
          className="lg:col-span-2"
        >
          {history.length === 0 ? (
            <EmptyState
              title="No salary history"
              description="Salary revisions and promotions will be listed here."
              icon={Wallet}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass()}>
                  <tr>
                    <th className={tableCellClass()}>Effective</th>
                    <th className={tableCellClass()}>Type</th>
                    <th className={tableCellClass()}>Designation</th>
                    <th className={tableCellClass()}>Gross</th>
                    <th className={tableCellClass()}>Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {history.map((rev) => (
                    <tr key={rev.id} className="hover:bg-nav/40">
                      <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                        {formatDate(rev.effective_from)}
                      </td>
                      <td className={tableCellClass()}>
                        <Badge
                          tone={
                            rev.change_type === "promotion"
                              ? "success"
                              : rev.change_type === "increment"
                                ? "info"
                                : "neutral"
                          }
                        >
                          {humanize(rev.change_type)}
                        </Badge>
                      </td>
                      <td className={`${tableCellClass()} text-xs text-ink`}>
                        {rev.designation ?? "—"}
                        {rev.department ? (
                          <p className="text-[11px] text-muted">{rev.department}</p>
                        ) : null}
                      </td>
                      <td className={`${tableCellClass()} text-xs font-medium text-ink tabular-nums whitespace-nowrap`}>
                        {money(gross(rev), rev.currency)}
                      </td>
                      <td className={`${tableCellClass()} max-w-[260px] text-xs text-muted`}>
                        {rev.reason || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Card
        title="Workspace Permissions"
        description="HRM staff modules you have been granted access to. Permissions are enforced by the server."
      >
        {grantedPermissions.length === 0 ? (
          <EmptyState
            title="No staff permissions"
            description="You have standard employee self-service access only."
            icon={ShieldCheck}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {grantedPermissions.map((p) => (
              <div
                key={p.module_key}
                className="rounded-xl border border-ink/8 bg-white p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">
                    {MODULE_LABELS[p.module_key as HrmModuleKey] ?? humanize(p.module_key)}
                  </p>
                  <ShieldCheck className="size-4 text-emerald-600" />
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {p.can_view ? <Badge tone="info">View</Badge> : null}
                  {p.can_create ? <Badge tone="success">Create</Badge> : null}
                  {p.can_update ? <Badge tone="warning">Update</Badge> : null}
                  {p.can_delete ? <Badge tone="danger">Delete</Badge> : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-nav text-muted">
        <Icon className="size-4" />
      </div>
      <div className="min-w-0">
        <dt className="text-[10px] tracking-wide text-muted uppercase">{label}</dt>
        <dd className="mt-0.5 truncate text-xs font-medium text-ink">{value}</dd>
      </div>
    </div>
  );
}

function PayRow({
  label,
  value,
  currency,
}: {
  label: string;
  value: string | number;
  currency: string;
}) {
  const money = useMoney();
  return (
    <div className="flex items-center justify-between rounded-lg bg-nav/50 px-3 py-2">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink tabular-nums">{money(value, currency)}</span>
    </div>
  );
}

export default function EmployeeProfilePage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeeProfilePageContent />
    </Suspense>
  );
}
