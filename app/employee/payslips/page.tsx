"use client";

import { Suspense, useState } from "react";
import {
  Banknote,
  CalendarRange,
  FileText,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useEmployeeProfile, useMyPayslip, useMyPayslips } from "@/hooks/api/use-hrm";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatMoney,
  humanize,
} from "@/lib/hrm-format";
import type { EmployeePayslip } from "@/lib/api/types";
import { PayrollBreakdown } from "@/components/hrm/PayrollBreakdown";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Modal,
  PageHeader,
  StatCard,
  statusTone,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

function grossOf(rev: {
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

function EmployeePayslipsPageContent() {
  const { data, isLoading, isError, error, refetch } = useMyPayslips();
  const { data: profileData } = useEmployeeProfile();
  const [detailId, setDetailId] = useState<string | null>(null);
  const { data: detailData, isLoading: detailLoading } = useMyPayslip(detailId ?? undefined);

  const payslips = data?.payslips ?? [];
  const history = profileData?.salary_history ?? [];
  const current = history[0] ?? null;
  const detail = detailData?.payslip ?? payslips.find((p) => p.id === detailId) ?? null;

  const totalPaid = payslips
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.net_pay), 0);
  const totalDeductions = payslips.reduce(
    (sum, p) => sum + Number(p.total_deductions),
    0,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Salary & Payslips"
        description="Your current compensation package, complete salary and promotion history, and every issued payslip with its calculation breakdown."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Current gross"
          value={current ? formatMoney(grossOf(current), current.currency) : "—"}
          sub={current ? `Effective ${formatDate(current.effective_from)}` : "No salary recorded"}
          icon={Wallet}
          tone="info"
        />
        <StatCard
          label="Payslips"
          value={payslips.length}
          sub="Issued by payroll"
          icon={FileText}
        />
        <StatCard
          label="Net paid"
          value={formatMoney(totalPaid, payslips[0]?.currency ?? "BDT")}
          sub="Across paid payslips"
          icon={Banknote}
          tone="success"
        />
        <StatCard
          label="Total deductions"
          value={formatMoney(totalDeductions, payslips[0]?.currency ?? "BDT")}
          sub="Late, absence, leave, adjustments"
          icon={TrendingUp}
          tone="warning"
        />
      </div>

      <Card
        title="Payslips"
        description="Payslips become visible after a payroll run is approved. Click a row to view the full calculation."
      >
        {isError ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ErrorBanner
              message={getApiErrorMessage(error, "Unable to load your payslips.")}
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
        {isLoading ? (
          <p className="py-12 text-center text-xs text-muted">Loading payslips...</p>
        ) : payslips.length === 0 ? (
          <EmptyState
            title="No payslips yet"
            description="Payslips will appear here after HR runs and approves payroll."
            icon={FileText}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className={tableHeadClass()}>
                <tr>
                  <th className={tableCellClass()}>Period</th>
                  <th className={tableCellClass()}>Pay date</th>
                  <th className={tableCellClass()}>Gross</th>
                  <th className={tableCellClass()}>Deductions</th>
                  <th className={tableCellClass()}>Net pay</th>
                  <th className={tableCellClass()}>Status</th>
                  <th className={tableCellClass()}>Payout</th>
                  <th className={tableCellClass()}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payslips.map((p) => (
                  <tr key={p.id} className="hover:bg-nav/40">
                    <td className={`${tableCellClass()} text-xs font-medium text-ink whitespace-nowrap`}>
                      {formatDate(p.period_start)} – {formatDate(p.period_end)}
                    </td>
                    <td className={`${tableCellClass()} text-xs text-muted whitespace-nowrap`}>
                      {formatDate(p.pay_date)}
                    </td>
                    <td className={`${tableCellClass()} text-xs text-ink tabular-nums whitespace-nowrap`}>
                      {formatMoney(p.gross_salary, p.currency)}
                    </td>
                    <td className={`${tableCellClass()} text-xs text-muted tabular-nums whitespace-nowrap`}>
                      {formatMoney(p.total_deductions, p.currency)}
                    </td>
                    <td className={`${tableCellClass()} text-xs font-semibold text-emerald-700 tabular-nums whitespace-nowrap`}>
                      {formatMoney(p.net_pay, p.currency)}
                    </td>
                    <td className={tableCellClass()}>
                      <Badge tone={statusTone(p.status)}>{humanize(p.status)}</Badge>
                    </td>
                    <td className={tableCellClass()}>
                      {p.payout_status ? (
                        (() => {
                          const cashConfirmed =
                            p.payout_payment_status === "employee_confirmed" ||
                            (p.payout_provider === "cash" && p.payout_status === "paid");
                          return (
                            <>
                              <Badge tone={cashConfirmed ? "info" : statusTone(p.payout_status)}>
                                {cashConfirmed
                                  ? "Employee confirmed"
                                  : humanize(p.payout_status)}
                              </Badge>
                              <p className="mt-1 text-[10px] text-muted">
                                {p.payout_provider === "stripe"
                                  ? "Stripe Checkout (verified)"
                                  : p.payout_provider === "cash"
                                    ? "Cash (employee confirmation, not gateway verified)"
                                    : humanize(p.payout_provider)}
                                {p.payout_paid_at
                                  ? ` · ${formatDate(p.payout_paid_at.slice(0, 10))}`
                                  : ""}
                              </p>
                            </>
                          );
                        })()
                      ) : (
                        <span className="text-[11px] text-muted">Not disbursed</span>
                      )}
                    </td>
                    <td className={tableCellClass()}>
                      <button
                        type="button"
                        onClick={() => setDetailId(p.id)}
                        className="cursor-pointer rounded-md border border-ink/12 px-2 py-1 text-[11px] font-medium text-ink hover:bg-nav"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card
          title="Current Salary Package"
          description={
            current ? `Effective from ${formatDate(current.effective_from)}` : "No salary on record"
          }
        >
          {current ? (
            <div className="space-y-2.5 text-xs">
              <SalaryRow label="Basic" value={current.basic_salary} currency={current.currency} />
              <SalaryRow
                label="House rent allowance"
                value={current.house_rent_allowance}
                currency={current.currency}
              />
              <SalaryRow
                label="Medical allowance"
                value={current.medical_allowance}
                currency={current.currency}
              />
              <SalaryRow
                label="Transport allowance"
                value={current.transport_allowance}
                currency={current.currency}
              />
              <SalaryRow
                label="Other allowances"
                value={current.other_allowances}
                currency={current.currency}
              />
              <div className="flex items-center justify-between rounded-lg bg-ink px-3 py-2.5 text-white">
                <span className="text-[11px] uppercase opacity-70">Gross monthly</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(grossOf(current), current.currency)}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted">Your salary package will appear here.</p>
          )}
        </Card>

        <Card
          title="Salary & Promotion History"
          description="Historical compensation records are never overwritten."
          className="lg:col-span-2"
        >
          {history.length === 0 ? (
            <EmptyState
              title="No salary history"
              description="Salary revisions and promotions will be listed here."
              icon={TrendingUp}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/8">
              <table className="w-full text-left text-sm">
                <thead className={tableHeadClass()}>
                  <tr>
                    <th className={tableCellClass()}>Effective from</th>
                    <th className={tableCellClass()}>Change</th>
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
                        {formatMoney(grossOf(rev), rev.currency)}
                      </td>
                      <td className={`${tableCellClass()} max-w-[240px] text-xs text-muted`}>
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

      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="Payslip Details"
        description={
          detail
            ? `${formatDate(detail.period_start)} – ${formatDate(detail.period_end)} · ${formatMoney(
                detail.net_pay,
                detail.currency,
              )}`
            : undefined
        }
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
        {detailLoading || !detail ? (
          <p className="py-8 text-center text-xs text-muted">Loading payslip...</p>
        ) : (
          <PayslipBreakdown payslip={detail} />
        )}
      </Modal>
    </div>
  );
}

function PayslipBreakdown({ payslip: p }: { payslip: EmployeePayslip }) {
  return (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <MiniStat label="Gross salary" value={formatMoney(p.gross_salary, p.currency)} />
        <MiniStat label="Prorated gross" value={formatMoney(p.prorated_gross, p.currency)} />
        <MiniStat
          label="Deductions"
          value={formatMoney(p.total_deductions, p.currency)}
          tone="danger"
        />
        <MiniStat label="Net pay" value={formatMoney(p.net_pay, p.currency)} tone="success" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-ink/8 p-4">
          <h3 className="mb-3 text-[11px] font-semibold tracking-wide text-muted uppercase">
            Attendance & Days
          </h3>
          <dl className="space-y-2">
            <Row label="Standard workdays" value={String(p.standard_workdays)} />
            <Row label="Eligible workdays" value={String(p.eligible_workdays)} />
            <Row label="Scheduled days" value={String(p.scheduled_days)} />
            <Row label="Present days" value={String(p.present_days)} />
            <Row label="Paid leave days" value={String(p.paid_leave_days)} />
            <Row label="Unpaid leave days" value={String(p.unpaid_leave_days)} />
            <Row label="Absent days" value={String(p.absent_days)} />
            <Row label="Half days" value={String(p.half_days)} />
            <Row label="Holidays" value={String(p.holiday_days)} />
            <Row label="Weekly off days" value={String(p.weekly_off_days)} />
            <Row label="Unpaid holidays" value={String(p.unpaid_holiday_days)} />
          </dl>
        </div>
        <div className="rounded-xl border border-ink/8 p-4">
          <h3 className="mb-3 text-[11px] font-semibold tracking-wide text-muted uppercase">
            Earnings & Deductions
          </h3>
          <dl className="space-y-2">
            <Row label="Basic" value={formatMoney(p.basic_salary, p.currency)} />
            <Row label="Allowances" value={formatMoney(p.allowances_total, p.currency)} />
            <Row
              label={`Overtime (${formatDuration(p.overtime_minutes)})`}
              value={`+ ${formatMoney(p.overtime_pay, p.currency)}`}
              positive
            />
            <Row
              label={`Late (${p.late_count}× · ${p.total_late_minutes} min)`}
              value={`− ${formatMoney(p.late_deduction, p.currency)}`}
            />
            <Row
              label={`Early leave (${p.early_leave_count}× · ${p.total_early_minutes} min)`}
              value={`− ${formatMoney(p.early_leave_deduction, p.currency)}`}
            />
            <Row
              label="Absence"
              value={`− ${formatMoney(p.absence_deduction, p.currency)}`}
            />
            <Row
              label="Unpaid leave"
              value={`− ${formatMoney(p.unpaid_leave_deduction, p.currency)}`}
            />
            <Row
              label="Half day"
              value={`− ${formatMoney(p.half_day_deduction, p.currency)}`}
            />
            <Row
              label="Unpaid holiday"
              value={`− ${formatMoney(p.unpaid_holiday_deduction, p.currency)}`}
            />
            <Row
              label="Adjustments (additions)"
              value={`+ ${formatMoney(p.adjustments_addition, p.currency)}`}
              positive
            />
            <Row
              label="Adjustments (deductions)"
              value={`− ${formatMoney(p.adjustments_deduction, p.currency)}`}
            />
          </dl>
        </div>
      </div>

      <div className="rounded-xl border border-ink/8 p-4">
        <h3 className="mb-3 text-[11px] font-semibold tracking-wide text-muted uppercase">
          Deduction Breakdown & Formula
        </h3>
        <PayrollBreakdown item={p} breakdown={p.calculation_breakdown} />
      </div>

      {p.calculation_breakdown ? (
        <details className="rounded-xl border border-ink/8 bg-nav/40 p-4">
          <summary className="cursor-pointer text-[11px] font-semibold tracking-wide text-ink uppercase">
            Full Calculation Snapshot
          </summary>
          <pre className="mt-3 max-h-72 overflow-auto rounded-lg bg-ink p-3 text-[10px] leading-relaxed text-white/90">
            {JSON.stringify(p.calculation_breakdown, null, 2)}
          </pre>
        </details>
      ) : null}

      {p.payout_status ? (
        <div className="rounded-xl border border-ink/8 p-4">
          <h3 className="mb-2 text-[11px] font-semibold tracking-wide text-muted uppercase">
            Payout
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MiniStat
              label="Status"
              value={
                p.payout_payment_status === "employee_confirmed" ||
                (p.payout_provider === "cash" && p.payout_status === "paid")
                  ? "Employee confirmed"
                  : humanize(p.payout_status)
              }
            />
            <MiniStat
              label="Method"
              value={
                p.payout_provider === "stripe"
                  ? "Stripe Checkout"
                  : p.payout_provider === "cash"
                    ? "Cash (employee confirmation)"
                    : humanize(p.payout_provider)
              }
            />
            <MiniStat label="Reference" value={p.payout_reference ?? "—"} />
            <MiniStat
              label="Paid at"
              value={p.payout_paid_at ? formatDateTime(p.payout_paid_at) : "—"}
            />
          </div>
          {p.payout_provider === "cash" && p.payout_status === "paid" ? (
            <p className="mt-2 text-[11px] text-muted">
              You confirmed receiving this cash payout via the secure link. This is an employee
              confirmation, not a gateway-verified money transfer.
            </p>
          ) : p.payout_provider === "stripe" && p.payout_status === "paid" ? (
            <p className="mt-2 text-[11px] text-muted">
              This payout was verified as paid through Stripe.
            </p>
          ) : null}
          {p.payout_destination_masked ? (
            <p className="mt-2 text-[11px] text-muted">
              Destination: {p.payout_destination_masked}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success" | "danger";
}) {
  return (
    <div className="rounded-lg bg-nav/60 px-3 py-2.5">
      <p className="text-[10px] tracking-wide text-muted uppercase">{label}</p>
      <p
        className={`mt-1 font-semibold break-words ${
          tone === "success"
            ? "text-emerald-700"
            : tone === "danger"
              ? "text-red-600"
              : "text-ink"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function Row({
  label,
  value,
  positive,
}: {
  label: string;
  value: string;
  positive?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd
        className={`font-medium tabular-nums ${positive ? "text-emerald-700" : "text-ink"}`}
      >
        {value}
      </dd>
    </div>
  );
}

function SalaryRow({
  label,
  value,
  currency,
}: {
  label: string;
  value: string | number;
  currency: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-nav/50 px-3 py-2">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink tabular-nums">{formatMoney(value, currency)}</span>
    </div>
  );
}

export default function EmployeePayslipsPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
      <EmployeePayslipsPageContent />
    </Suspense>
  );
}
