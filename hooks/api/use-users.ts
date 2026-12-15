"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  ApiResponse,
  ListUsersParams,
  MeResponseData,
  PaginatedUsersData,
  SafeUser,
  UpdateMemberPayload,
} from "@/lib/api/types";

/**
 * Fetch a paginated, filterable list of users (Admin only).
 */
export function useUsers(filters: ListUsersParams = {}) {
  return useQuery({
    queryKey: queryKeys.users.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedUsersData>>(
        API_ENDPOINTS.users.list,
        { params: filters },
      );
      return data.data;
    },
    placeholderData: keepPreviousData,
  });
}

/**
 * Fetch a single user by ID (Admin only).
 * Uses `enabled` so the query does not fire without a valid ID.
 */
export function useUser(id?: string) {
  return useQuery({
    queryKey: queryKeys.users.detail(id ?? ""),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<MeResponseData>>(
        API_ENDPOINTS.users.detail(id!),
      );
      return data.data;
    },
    enabled: Boolean(id),
  });
}

/**
 * Update a member's profile, role, or active status (Admin only).
 * Demonstrates optimistic UI update with rollback on error + cache invalidation on settle.
 */
export function useUpdateMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: UpdateMemberPayload }) => {
      const { data } = await apiClient.patch<ApiResponse<{ user: SafeUser }>>(
        API_ENDPOINTS.users.updateMember(id),
        payload,
      );
      return data;
    },
    onMutate: async ({ id, payload }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.users.detail(id) });

      const previousDetail = queryClient.getQueryData<MeResponseData>(queryKeys.users.detail(id));

      if (previousDetail) {
        queryClient.setQueryData<MeResponseData>(queryKeys.users.detail(id), {
          ...previousDetail,
          user: {
            ...previousDetail.user,
            ...(payload.full_name !== undefined ? { full_name: payload.full_name } : {}),
            ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
            ...(payload.avatar_url !== undefined ? { avatar_url: payload.avatar_url } : {}),
            ...(payload.role !== undefined ? { role: payload.role } : {}),
            ...(payload.is_active !== undefined ? { is_active: payload.is_active } : {}),
            ...(payload.is_verified !== undefined ? { is_verified: payload.is_verified } : {}),
          },
        });
      }

      return { previousDetail };
    },
    onError: (_err, { id }, context) => {
      if (context?.previousDetail) {
        queryClient.setQueryData(queryKeys.users.detail(id), context.previousDetail);
      }
    },
    onSettled: (_data, _error, { id }) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() });
    },
  });
}

/**
 * Delete a user by ID (Admin only) and invalidate cached user lists.
 */
export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.users.delete(id),
      );
      return data;
    },
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.users.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.lists() });
    },
  });
}
