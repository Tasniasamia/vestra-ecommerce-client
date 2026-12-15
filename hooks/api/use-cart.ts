"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import { getStoredTokens, isRefreshTokenExpired } from "@/lib/api/token-storage";
import type {
  AddCartItemPayload,
  ApiResponse,
  CartRecord,
  CheckoutPayload,
  OrderRecord,
} from "@/lib/api/types";

function hasSession() {
  return Boolean(getStoredTokens() && !isRefreshTokenExpired());
}

export function useCart(enabled = true) {
  return useQuery({
    queryKey: queryKeys.cart.detail(),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ cart: CartRecord }>>(
        API_ENDPOINTS.cart.root,
      );
      return data.data.cart;
    },
    enabled: enabled && hasSession(),
    retry: false,
  });
}

export function useAddToCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AddCartItemPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ cart: CartRecord }>>(
        API_ENDPOINTS.cart.items,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.cart.all }),
  });
}

export function useUpdateCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: number; quantity: number }) => {
      const { data } = await apiClient.patch<ApiResponse<{ cart: CartRecord }>>(
        API_ENDPOINTS.cart.item(itemId),
        { quantity },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.cart.all }),
  });
}

export function useRemoveCartItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (itemId: number) => {
      const { data } = await apiClient.delete<ApiResponse<{ cart: CartRecord }>>(
        API_ENDPOINTS.cart.item(itemId),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.cart.all }),
  });
}

export function useClearCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.delete<ApiResponse<{ cart: CartRecord }>>(
        API_ENDPOINTS.cart.root,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.cart.all }),
  });
}

// export function useCheckout() {
//   const qc = useQueryClient();
//   return useMutation({
//     mutationFn: async (payload: CheckoutPayload) => {
//       const { data } = await apiClient.post<
//         ApiResponse<{
//           order: OrderRecord;
//           payment: {
//             mode: string;
//             redirect_url: string | null;
//             status: string;
//             credentials_configured?: boolean;
//           };
//         }>
//       >(API_ENDPOINTS.orders.checkout, payload);
//       return data;
//     },
//     onSuccess: () => {
//       qc.invalidateQueries({ queryKey: queryKeys.cart.all });
//       qc.invalidateQueries({ queryKey: queryKeys.orders.all });
//     },
//   });
// }
export function useCheckout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CheckoutPayload) => {
      const { data } = await apiClient.post(
        API_ENDPOINTS.orders.checkout,
        payload, // সরাসরি payload — মোড়ানো যাবে না
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.cart.all });
    },
  });
}
export function useConfirmPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { order_number: string; transaction_id?: string }) => {
      const { data } = await apiClient.post<ApiResponse<{ order: OrderRecord }>>(
        API_ENDPOINTS.orders.confirmPayment,
        payload,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.cart.all });
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
    },
  });
}

export function useMyOrders() {
  return useQuery({
    queryKey: queryKeys.orders.mine(),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ orders: OrderRecord[] }>>(
        API_ENDPOINTS.orders.mine,
      );
      return data.data.orders;
    },
    enabled: hasSession(),
  });
}
