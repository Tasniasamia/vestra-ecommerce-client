"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type { ApiResponse, CouponRecord, UpsertCouponPayload } from "@/lib/api/types";

export function useCoupons(admin = true) {
  return useQuery({
    queryKey: queryKeys.coupons.list(),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ coupons: CouponRecord[] }>>(
        API_ENDPOINTS.coupons.root,
      );
      return data.data.coupons;
    },
    enabled: admin,
  });
}

export function useCreateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertCouponPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ coupon: CouponRecord }>>(
        API_ENDPOINTS.coupons.root,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.coupons.all }),
  });
}

export function useUpdateCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<UpsertCouponPayload> }) => {
      const { data } = await apiClient.patch<ApiResponse<{ coupon: CouponRecord }>>(
        API_ENDPOINTS.coupons.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.coupons.all }),
  });
}

export function useDeleteCoupon() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.coupons.detail(id),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.coupons.all }),
  });
}

export function useValidateCoupon() {
  return useMutation({
    mutationFn: async (input: { code: string; subtotal: number }) => {
      const { data } = await apiClient.post<
        ApiResponse<{
          coupon: Pick<CouponRecord, "id" | "code" | "name" | "discount_type" | "discount_value">;
          discount: number;
          subtotal: number;
          total: number;
        }>
      >(API_ENDPOINTS.coupons.validate, input);
      return data.data;
    },
  });
}
