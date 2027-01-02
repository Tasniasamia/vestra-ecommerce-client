"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { cleanListParams } from "@/lib/api/list-query";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  AdminPaymentListParams,
  ApiResponse,
  PaginatedPaymentsData,
  PaginationMeta,
  PaymentAggregateSummary,
  PaymentRecord,
  RevenueOverviewData,
} from "@/lib/api/types";
import {
  effectivePaymentStatusForPayment,
  normalizePaymentStatus,
} from "@/lib/payments";

interface RawPaymentsPayload {
  payments?: PaymentRecord[];
  data?: PaymentRecord[];
  pagination?: Partial<PaginationMeta>;
  /** Some list endpoints return pagination fields at the top level. */
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  total_pages?: number;
  summary?: PaymentAggregateSummary | null;
  stats?: PaymentAggregateSummary | null;
  overview?: PaymentAggregateSummary | null;
}

/** Shared paginated payment-list fetcher for both the admin and customer payment APIs. */
export async function fetchPaymentsPage(
  endpoint: string,
  params: AdminPaymentListParams,
): Promise<PaginatedPaymentsData> {
  const status = params.status ? normalizePaymentStatus(params.status) : undefined;
  const { data } = await apiClient.get<ApiResponse<RawPaymentsPayload> | RawPaymentsPayload>(
    endpoint,
    {
      params: cleanListParams({
        ...params,
        status: status || undefined,
      }),
    },
  );

  const envelope = data as ApiResponse<RawPaymentsPayload>;
  const payload: RawPaymentsPayload = (envelope?.data ?? data) as RawPaymentsPayload;
  const payments = Array.isArray(payload?.payments)
    ? payload.payments
    : Array.isArray(payload?.data)
      ? payload.data
      : [];

  const meta = payload?.pagination ?? payload ?? {};
  const rawPage = Number(meta.page ?? params.page ?? 1);
  const rawLimit = Number(meta.limit ?? params.limit ?? 10);
  const rawTotal = Number(meta.total ?? payments.length);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? rawLimit : 10;
  const total = Number.isFinite(rawTotal) ? rawTotal : payments.length;
  const rawTotalPages = Number(
    meta.totalPages ??
      payload?.total_pages ??
      Math.max(1, Math.ceil(total / Math.max(1, limit))),
  );

  const pagination: PaginationMeta = {
    page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
    limit,
    total,
    totalPages: Number.isFinite(rawTotalPages) && rawTotalPages > 0 ? rawTotalPages : 1,
  };

  const summary = payload?.summary ?? payload?.stats ?? payload?.overview ?? null;
  return { payments, pagination, summary };
}

async function fetchAdminPaymentsPage(
  params: AdminPaymentListParams,
): Promise<PaginatedPaymentsData> {
  return fetchPaymentsPage(API_ENDPOINTS.payments.listAdmin, params);
}

/** Admin: dynamic monthly revenue overview for a selected year (defaults to latest data). */
export function useRevenueOverview(year?: number | string) {
  return useQuery({
    queryKey: queryKeys.payments.revenue(year),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<RevenueOverviewData>>(
        API_ENDPOINTS.payments.revenue,
        { params: year ? { year } : undefined },
      );
      return data.data;
    },
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** Admin: paginated, searchable and filterable list of every payment. */
export function useAdminPayments(filters: AdminPaymentListParams = {}) {
  return useQuery({
    queryKey: queryKeys.payments.adminList(filters),
    queryFn: () => fetchAdminPaymentsPage(filters),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export interface AdminPaymentStats {
  /** Billed income = received + receivable (failed/cancelled excluded). */
  totalIncome: number;
  /** Successfully collected amount. */
  received: number;
  /** Pending/unpaid amount (including COD orders not delivered yet). */
  receivable: number;
  failedAmount: number;
  cancelledAmount: number;
  totalPayments: number;
  successCount: number;
  pendingCount: number;
  failedCount: number;
  cancelledCount: number;
  currency: string;
}

function readNumber(source: PaymentAggregateSummary | null | undefined, keys: string[]) {
  if (!source) return null;
  for (const key of keys) {
    const value = source[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim() !== "") {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

export function statsFromServerSummary(
  summary: PaymentAggregateSummary | null | undefined,
  fallbackCurrency: string,
): AdminPaymentStats | null {
  if (!summary) return null;
  const summaryCurrency =
    typeof summary.currency === "string" && summary.currency.trim() !== ""
      ? summary.currency.trim().toUpperCase()
      : fallbackCurrency;
  const received = readNumber(summary, [
    "total_received",
    "totalReceived",
    "received",
    "paid_amount",
    "paid",
  ]);
  const receivable = readNumber(summary, [
    "account_receivable",
    "accountReceivable",
    "receivable",
    "pending_amount",
    "pending",
  ]);
  const totalIncome = readNumber(summary, ["total_income", "totalIncome", "income"]);
  if (received === null && receivable === null) {
    // Only `total_income` was provided — aggregate the full payment list instead of
    // showing zeroes for received / receivable.
    return null;
  }
  const derivedReceived =
    received ??
    (totalIncome !== null && receivable !== null
      ? Math.max(0, totalIncome - receivable)
      : null);
  const derivedReceivable =
    receivable ??
    (totalIncome !== null && received !== null
      ? Math.max(0, totalIncome - received)
      : null);
  if (derivedReceived === null || derivedReceivable === null) {
    // Incomplete summary — aggregate the full payment list instead of showing zeroes.
    return null;
  }
  const safeReceived = derivedReceived;
  const safeReceivable = derivedReceivable;
  return {
    totalIncome: totalIncome ?? safeReceived + safeReceivable,
    received: safeReceived,
    receivable: safeReceivable,
    failedAmount:
      readNumber(summary, ["failed_amount", "failedAmount", "failed_total", "failed"]) ?? 0,
    cancelledAmount:
      readNumber(summary, [
        "cancelled_amount",
        "cancelledAmount",
        "cancelled_total",
        "cancelled",
        "canceled",
      ]) ?? 0,
    totalPayments: readNumber(summary, ["total_payments", "totalPayments", "count"]) ?? 0,
    successCount: readNumber(summary, ["success_count", "successCount"]) ?? 0,
    pendingCount: readNumber(summary, ["pending_count", "pendingCount"]) ?? 0,
    failedCount: readNumber(summary, ["failed_count", "failedCount"]) ?? 0,
    cancelledCount:
      readNumber(summary, ["cancelled_count", "cancelledCount", "canceledCount"]) ?? 0,
    currency: summaryCurrency,
  };
}

export function computePaymentStats(payments: PaymentRecord[]): AdminPaymentStats {
  const stats: AdminPaymentStats = {
    totalIncome: 0,
    received: 0,
    receivable: 0,
    failedAmount: 0,
    cancelledAmount: 0,
    totalPayments: payments.length,
    successCount: 0,
    pendingCount: 0,
    failedCount: 0,
    cancelledCount: 0,
    currency: payments[0]?.currency || "USD",
  };

  for (const payment of payments) {
    const amount = Number(payment.amount) || 0;
    const status = effectivePaymentStatusForPayment(payment);
    if (status === "success") {
      stats.received += amount;
      stats.successCount += 1;
    } else if (status === "pending") {
      stats.receivable += amount;
      stats.pendingCount += 1;
    } else if (status === "failed") {
      stats.failedAmount += amount;
      stats.failedCount += 1;
    } else {
      stats.cancelledAmount += amount;
      stats.cancelledCount += 1;
    }
  }

  stats.totalIncome = stats.received + stats.receivable;
  return stats;
}

/**
 * Aggregate payment totals for the admin payment dashboard:
 * income (billed), received (successful) and account receivable (pending/unpaid).
 * Reads the backend summary when present, otherwise aggregates all payment pages.
 */
export function useAdminPaymentStats() {
  return useQuery({
    queryKey: queryKeys.payments.adminStats(),
    queryFn: async (): Promise<AdminPaymentStats> => {
      const first = await fetchAdminPaymentsPage({ page: 1, limit: 100 });
      const currency = first.payments[0]?.currency || "USD";
      const serverStats = statsFromServerSummary(first.summary, currency);
      if (serverStats) return serverStats;

      const all: PaymentRecord[] = [...first.payments];
      const maxPages = Math.min(first.pagination.totalPages, 50);
      for (let p = 2; p <= maxPages; p += 1) {
        const next = await fetchAdminPaymentsPage({ page: p, limit: 100 });
        if (next.payments.length === 0) break;
        all.push(...next.payments);
      }
      return computePaymentStats(all);
    },
    retry: false,
    staleTime: 30_000,
  });
}
