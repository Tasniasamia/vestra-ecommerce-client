"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  AdminPaymentListParams,
  PaginatedPaymentsData,
  PaymentRecord,
} from "@/lib/api/types";
import {
  computePaymentStats,
  fetchPaymentsPage,
  statsFromServerSummary,
  type AdminPaymentStats,
} from "./use-admin-payments";

async function fetchUserPaymentsPage(
  params: AdminPaymentListParams,
): Promise<PaginatedPaymentsData> {
  return fetchPaymentsPage(API_ENDPOINTS.payments.listUser, params);
}

/** Customer: paginated, searchable and filterable list of the logged-in user's payments. */
export function useUserPayments(filters: AdminPaymentListParams = {}) {
  return useQuery({
    queryKey: queryKeys.payments.userList(filters),
    queryFn: () => fetchUserPaymentsPage(filters),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** Customer payment dashboard totals scoped to the logged-in user by the backend. */
export function useUserPaymentStats() {
  return useQuery({
    queryKey: queryKeys.payments.userStats(),
    queryFn: async (): Promise<AdminPaymentStats> => {
      const first = await fetchUserPaymentsPage({ page: 1, limit: 100 });
      const currency = first.payments[0]?.currency || "USD";
      const serverStats = statsFromServerSummary(first.summary, currency);
      if (serverStats) return serverStats;

      const all: PaymentRecord[] = [...first.payments];
      const maxPages = Math.min(first.pagination.totalPages, 50);
      for (let p = 2; p <= maxPages; p += 1) {
        const next = await fetchUserPaymentsPage({ page: p, limit: 100 });
        if (next.payments.length === 0) break;
        all.push(...next.payments);
      }
      return computePaymentStats(all);
    },
    retry: false,
    staleTime: 30_000,
  });
}
