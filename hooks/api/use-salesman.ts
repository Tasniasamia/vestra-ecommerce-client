"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import { cleanParams } from "@/lib/hrm-format";
import type {
  AdminOrderListParams,
  AdminSalesmanDetail,
  ApiResponse,
  CustomerAttribution,
  PaginatedOrdersData,
  SalesmanCandidate,
  SalesmanDashboardData,
  SalesmanFollowup,
  SalesmanFollowupStatus,
  SalesmanLeaderboardData,
  SalesmanMeResponse,
  SalesmanPerformanceData,
  SalesmanPerformanceSettings,
  SalesmanProfile,
} from "@/lib/api/types";

function unwrap<T>(response: { data: ApiResponse<T> }): T {
  return response.data.data;
}

function invalidateSalesman(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: queryKeys.salesman.all });
  qc.invalidateQueries({ queryKey: queryKeys.adminSalesmen.all });
  qc.invalidateQueries({ queryKey: ["hrm"] });
}

/* ==========================================================================
   Salesman workspace
   ========================================================================== */

export function useSalesmanMe() {
  return useQuery({
    queryKey: queryKeys.salesman.me(),
    queryFn: async () =>
      unwrap(await apiClient.get<ApiResponse<SalesmanMeResponse>>(API_ENDPOINTS.salesman.me)),
    retry: false,
  });
}

export function useSalesmanDashboard(filters: { from?: string; to?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.salesman.dashboard(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<SalesmanDashboardData>>(
          API_ENDPOINTS.salesman.dashboard,
          { params: cleanParams(filters) },
        ),
      ),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useSalesmanPerformance(filters: { from?: string; to?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.salesman.performance(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<SalesmanPerformanceData>>(
          API_ENDPOINTS.salesman.performance,
          { params: cleanParams(filters) },
        ),
      ),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useSalesmanCustomers(
  filters: { search?: string; from?: string; to?: string } = {},
) {
  return useQuery({
    queryKey: queryKeys.salesman.customers(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ customers: CustomerAttribution[] }>>(
          API_ENDPOINTS.salesman.customers,
          { params: cleanParams(filters) },
        ),
      ),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useAssistedRegisterCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      full_name: string;
      email: string;
      password: string;
      phone?: string;
    }) =>
      unwrap(
        await apiClient.post<
          ApiResponse<{
            user: { id: string; full_name: string; email: string };
            attribution: {
              salesman_employee_id: string;
              attribution_method: string;
              verified: boolean;
              verification_required: boolean;
            };
          }>
        >(API_ENDPOINTS.salesman.assistedRegister, payload),
      ),
    onSuccess: () => invalidateSalesman(qc),
  });
}

export function useSalesmanFollowups(
  filters: {
    status?: SalesmanFollowupStatus;
    customer_id?: string;
    search?: string;
    overdue?: boolean;
    from?: string;
    to?: string;
  } = {},
) {
  return useQuery({
    queryKey: queryKeys.salesman.followups(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ followups: SalesmanFollowup[] }>>(
          API_ENDPOINTS.salesman.followups,
          { params: cleanParams(filters) },
        ),
      ),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useCreateSalesmanFollowup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      customer_user_id: string;
      order_id?: number | null;
      note?: string;
      follow_up_at: string;
      next_follow_up_at?: string | null;
    }) =>
      unwrap(
        await apiClient.post<ApiResponse<{ followup: SalesmanFollowup }>>(
          API_ENDPOINTS.salesman.followups,
          payload,
        ),
      ).followup,
    onSuccess: () => invalidateSalesman(qc),
  });
}

export function useUpdateSalesmanFollowup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: number;
      note?: string;
      follow_up_at?: string;
      next_follow_up_at?: string | null;
      status?: SalesmanFollowupStatus;
      outcome?: string | null;
    }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ followup: SalesmanFollowup }>>(
          API_ENDPOINTS.salesman.followup(id),
          payload,
        ),
      ).followup,
    onSuccess: () => invalidateSalesman(qc),
  });
}

/* ==========================================================================
   Admin Salesman Management
   ========================================================================== */

export function useSalesmanCandidates() {
  return useQuery({
    queryKey: queryKeys.adminSalesmen.candidates(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ employees: SalesmanCandidate[] }>>(
          API_ENDPOINTS.adminSalesmen.candidates,
        ),
      ).employees,
    retry: false,
  });
}

/** Active designated salesmen for order assignment dropdowns (no metric computation). */
export function useAdminSalesmenDirectory(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.adminSalesmen.directory(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ salesmen: SalesmanProfile[] }>>(
          API_ENDPOINTS.adminSalesmen.directory,
        ),
      ).salesmen,
    enabled: options.enabled ?? true,
    retry: false,
    staleTime: 60_000,
  });
}

export function useAdminSalesmen(filters: { from?: string; to?: string; search?: string } = {}) {
  return useQuery({
    queryKey: queryKeys.adminSalesmen.list(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<SalesmanLeaderboardData>>(
          API_ENDPOINTS.adminSalesmen.list,
          { params: cleanParams(filters) },
        ),
      ),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useAdminSalesmanDetail(
  id: string | null,
  filters: { from?: string; to?: string } = {},
) {
  return useQuery({
    queryKey: queryKeys.adminSalesmen.detail(id ?? "", filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<AdminSalesmanDetail>>(
          API_ENDPOINTS.adminSalesmen.detail(id as string),
          { params: cleanParams(filters) },
        ),
      ),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useAssignSalesman() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ employeeId }: { employeeId: string }) =>
      unwrap(
        await apiClient.post<ApiResponse<{ profile: unknown; referral_code: string }>>(
          API_ENDPOINTS.adminSalesmen.assign(employeeId),
        ),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminSalesmen.all });
      qc.invalidateQueries({ queryKey: queryKeys.hrm.all });
    },
  });
}

export function useRemoveSalesman() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ employeeId }: { employeeId: string }) =>
      unwrap(
        await apiClient.delete<ApiResponse<{ profile: unknown }>>(
          API_ENDPOINTS.adminSalesmen.remove(employeeId),
        ),
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminSalesmen.all });
      qc.invalidateQueries({ queryKey: queryKeys.hrm.all });
    },
  });
}

export function useAdminSalesmanOrders(
  id: string | null,
  params: AdminOrderListParams & { view?: "confirmations" } = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.adminSalesmen.orders(id ?? "", params),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<PaginatedOrdersData>>(
          API_ENDPOINTS.adminSalesmen.orders(id as string),
          { params: cleanParams(params) },
        ),
      ),
    enabled: Boolean(id) && (options.enabled ?? true),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useAdminSalesmenFollowups(
  filters: {
    salesman_id?: string;
    status?: SalesmanFollowupStatus;
    customer_id?: string;
    search?: string;
    overdue?: boolean;
    from?: string;
    to?: string;
  } = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.adminSalesmen.followups(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ followups: SalesmanFollowup[] }>>(
          API_ENDPOINTS.adminSalesmen.followups,
          { params: cleanParams(filters) },
        ),
      ).followups,
    enabled: options.enabled ?? true,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useUpdateAdminSalesmanFollowup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...payload
    }: {
      id: number;
      note?: string;
      status?: SalesmanFollowupStatus;
      outcome?: string | null;
      next_follow_up_at?: string | null;
    }) =>
      unwrap(
        await apiClient.patch<ApiResponse<{ followup: SalesmanFollowup }>>(
          API_ENDPOINTS.adminSalesmen.followup(id),
          payload,
        ),
      ).followup,
    onSuccess: () => invalidateSalesman(qc),
  });
}

export function useAdminSalesmenCustomers(
  filters: { salesman_id?: string; search?: string; from?: string; to?: string } = {},
  options: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: queryKeys.adminSalesmen.customers(filters),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ customers: CustomerAttribution[] }>>(
          API_ENDPOINTS.adminSalesmen.customers,
          { params: cleanParams(filters) },
        ),
      ).customers,
    enabled: options.enabled ?? true,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useAdminSalesmanSettings() {
  return useQuery({
    queryKey: queryKeys.adminSalesmen.settings(),
    queryFn: async () =>
      unwrap(
        await apiClient.get<ApiResponse<{ settings: SalesmanPerformanceSettings }>>(
          API_ENDPOINTS.adminSalesmen.settings,
        ),
      ).settings,
    retry: false,
  });
}

export function useUpdateAdminSalesmanSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SalesmanPerformanceSettings) =>
      unwrap(
        await apiClient.put<ApiResponse<{ settings: SalesmanPerformanceSettings }>>(
          API_ENDPOINTS.adminSalesmen.settings,
          payload,
        ),
      ).settings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.adminSalesmen.all });
      qc.invalidateQueries({ queryKey: queryKeys.salesman.all });
    },
  });
}
