"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  AdminOrderActionStatus,
  AdminOrderListParams,
  ApiResponse,
  OrderRecord,
  PaginatedOrdersData,
} from "@/lib/api/types";

/** Admin: paginated / searchable list of every customer order. */
export function useAdminOrders(filters: AdminOrderListParams = {}) {
  return useQuery({
    queryKey: queryKeys.orders.adminList(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedOrdersData>>(
        API_ENDPOINTS.orders.adminList,
        { params: filters },
      );
      return data.data;
    },
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** Admin: update fulfillment status (shipped / completed / cancelled). */
export function useUpdateAdminOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      status,
      note,
    }: {
      id: number;
      status: AdminOrderActionStatus;
      note?: string;
    }) => {
      const { data } = await apiClient.patch<ApiResponse<{ order: OrderRecord }>>(
        API_ENDPOINTS.orders.adminUpdateStatus(id),
        { status, ...(note ? { note } : {}) },
      );
      return data.data.order;
    },
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      qc.invalidateQueries({ queryKey: queryKeys.payments.all });
      if (order?.order_number) {
        qc.invalidateQueries({ queryKey: queryKeys.orders.detail(order.order_number) });
      }
    },
  });
}
