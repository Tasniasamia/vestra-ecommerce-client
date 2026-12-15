"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  ApiResponse,
  GenerationResponse,
  ListGenerationsParams,
  StartGenerationPayload,
  VirtualTryOnRecord,
} from "@/lib/api/types";

export function useGenerateTryOn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: StartGenerationPayload) => {
      const { data } = await apiClient.post<ApiResponse<GenerationResponse>>(
        API_ENDPOINTS.virtualTryOn.generate,
        payload,
      );
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.virtualTryOn.all }),
  });
}

export function useVirtualTryOnGenerations(filters?: ListGenerationsParams) {
  return useQuery({
    queryKey: queryKeys.virtualTryOn.generations(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ generations: VirtualTryOnRecord[] }>>(
        API_ENDPOINTS.virtualTryOn.generations,
        { params: filters },
      );
      return data.data.generations;
    },
  });
}

export function useInspectGeneratedTryOn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (generationId: number) => {
      const { data } = await apiClient.post<ApiResponse<{ generation: VirtualTryOnRecord }>>(
        API_ENDPOINTS.virtualTryOn.inspect(generationId),
      );
      return data.data.generation;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.virtualTryOn.all }),
  });
}

export function useApproveTryOnGeneration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ generationId, note }: { generationId: number; note?: string }) => {
      const { data } = await apiClient.post<ApiResponse<{ generation: VirtualTryOnRecord }>>(
        API_ENDPOINTS.virtualTryOn.approve(generationId),
        { note },
      );
      return data.data.generation;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.virtualTryOn.all }),
  });
}

export function useRejectTryOnGeneration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ generationId, note }: { generationId: number; note?: string }) => {
      const { data } = await apiClient.post<ApiResponse<{ generation: VirtualTryOnRecord }>>(
        API_ENDPOINTS.virtualTryOn.reject(generationId),
        { note },
      );
      return data.data.generation;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.virtualTryOn.all }),
  });
}

export function useRetryTryOnGeneration() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (generationId: number) => {
      const { data } = await apiClient.post<ApiResponse<GenerationResponse>>(
        API_ENDPOINTS.virtualTryOn.retry(generationId),
      );
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.virtualTryOn.all }),
  });
}