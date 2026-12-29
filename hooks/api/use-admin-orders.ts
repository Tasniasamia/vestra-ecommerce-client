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

/** Admin / scoped staff: paginated list of orders (salesmen receive only their scope). */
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

/** Admin / assigned salesman: confirm a Pending order (records confirmer + timestamp). */
export function useConfirmAdminOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, note }: { id: number; note?: string }) => {
      const { data } = await apiClient.post<ApiResponse<{ order: OrderRecord }>>(
        API_ENDPOINTS.orders.adminConfirm(id),
        { ...(note ? { note } : {}) },
      );
      return data.data.order;
    },
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      qc.invalidateQueries({ queryKey: queryKeys.salesman.all });
      qc.invalidateQueries({ queryKey: queryKeys.adminSalesmen.all });
      if (order?.order_number) {
        qc.invalidateQueries({ queryKey: queryKeys.orders.detail(order.order_number) });
      }
    },
  });
}

/** Admin: assign or reassign an order to a designated salesman (null unassigns). */
export function useAssignAdminOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      salesman_employee_id,
      note,
    }: {
      id: number;
      salesman_employee_id: string | null;
      note?: string;
    }) => {
      const { data } = await apiClient.patch<ApiResponse<{ order: OrderRecord }>>(
        API_ENDPOINTS.orders.adminAssign(id),
        { salesman_employee_id, ...(note ? { note } : {}) },
      );
      return data.data.order;
    },
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      qc.invalidateQueries({ queryKey: queryKeys.salesman.all });
      qc.invalidateQueries({ queryKey: queryKeys.adminSalesmen.all });
      if (order?.order_number) {
        qc.invalidateQueries({ queryKey: queryKeys.orders.detail(order.order_number) });
      }
    },
  });
}

/** Admin / scoped staff: advance fulfillment (shipped / delivered) or cancel. */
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
      qc.invalidateQueries({ queryKey: queryKeys.salesman.all });
      qc.invalidateQueries({ queryKey: queryKeys.adminSalesmen.all });
      if (order?.order_number) {
        qc.invalidateQueries({ queryKey: queryKeys.orders.detail(order.order_number) });
      }
    },
  });
}
