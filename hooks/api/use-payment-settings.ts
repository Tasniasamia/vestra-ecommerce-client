"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  ApiResponse,
  PaymentMethodRecord,
  SiteSettingsRecord,
  UpsertPaymentMethodPayload,
} from "@/lib/api/types";

/* ==================== PAYMENT METHODS ==================== */
export function usePaymentMethods(admin = false) {
  return useQuery({
    queryKey: queryKeys.paymentMethods.list(admin),
    queryFn: async () => {
      const url = admin ? API_ENDPOINTS.paymentMethods.listAdmin : API_ENDPOINTS.paymentMethods.list;
      const { data } = await apiClient.get<ApiResponse<{ payment_methods: PaymentMethodRecord[] }>>(url);
      return data.data.payment_methods;
    },
  });
}

export function useCreatePaymentMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertPaymentMethodPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ payment_method: PaymentMethodRecord }>>(
        API_ENDPOINTS.paymentMethods.list,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.paymentMethods.all }),
  });
}

export function useUpdatePaymentMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<UpsertPaymentMethodPayload> }) => {
      const { data } = await apiClient.patch<ApiResponse<{ payment_method: PaymentMethodRecord }>>(
        API_ENDPOINTS.paymentMethods.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.paymentMethods.all }),
  });
}

export function useDeletePaymentMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.paymentMethods.detail(id),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.paymentMethods.all }),
  });
}

/* ==================== SITE SETTINGS ==================== */
export function useSiteSettings(admin = false) {
  return useQuery({
    queryKey: queryKeys.settings.detail(admin),
    queryFn: async () => {
      const url = admin ? API_ENDPOINTS.settings.admin : API_ENDPOINTS.settings.public;
      const { data } = await apiClient.get<ApiResponse<{ settings: SiteSettingsRecord }>>(url);
      return data.data.settings;
    },
    staleTime: 5 * 60_000,
  });
}

export function useUpdateSiteSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<SiteSettingsRecord>) => {
      const { data } = await apiClient.put<ApiResponse<{ settings: SiteSettingsRecord }>>(
        API_ENDPOINTS.settings.public,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.settings.all }),
  });
}
