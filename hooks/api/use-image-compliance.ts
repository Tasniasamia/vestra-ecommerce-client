"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  ApiResponse,
  ImageCorrectionRecord,
  ImageInspectionRecord,
  ImageStandardRecord,
  InspectImagePayload,
  UpsertImageStandardPayload,
} from "@/lib/api/types";

/* ==================== IMAGE STANDARDS ==================== */
export function useImageStandards(filters?: {
  product_type?: string;
  category_id?: number;
  active_only?: boolean;
}) {
  return useQuery({
    queryKey: queryKeys.imageStandards.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ standards: ImageStandardRecord[] }>>(
        API_ENDPOINTS.imageStandards.list,
        { params: filters },
      );
      return data.data.standards;
    },
  });
}

export function useResolvedImageStandard(productType?: string, categoryId?: number | null) {
  return useQuery({
    queryKey: queryKeys.imageStandards.resolve(productType ?? "", categoryId),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ standard: ImageStandardRecord | null }>>(
        API_ENDPOINTS.imageStandards.resolve,
        { params: { product_type: productType, category_id: categoryId ?? undefined } },
      );
      return data.data.standard;
    },
    enabled: Boolean(productType?.trim()),
  });
}

export function useCreateImageStandard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertImageStandardPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ standard: ImageStandardRecord }>>(
        API_ENDPOINTS.imageStandards.list,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.imageStandards.all }),
  });
}

export function useUpdateImageStandard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<UpsertImageStandardPayload>;
    }) => {
      const { data } = await apiClient.put<ApiResponse<{ standard: ImageStandardRecord }>>(
        API_ENDPOINTS.imageStandards.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.imageStandards.all }),
  });
}

export function useToggleImageStandard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, is_active }: { id: number; is_active: boolean }) => {
      const { data } = await apiClient.patch<ApiResponse<{ standard: ImageStandardRecord }>>(
        API_ENDPOINTS.imageStandards.status(id),
        { is_active },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.imageStandards.all }),
  });
}

export function useDeleteImageStandard() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.imageStandards.detail(id),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.imageStandards.all }),
  });
}

/* ==================== IMAGE COMPLIANCE (INSPECT / CORRECT / APPROVE) ==================== */
export function useInspectProductImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: InspectImagePayload) => {
      const { data } = await apiClient.post<ApiResponse<{ inspection: ImageInspectionRecord }>>(
        API_ENDPOINTS.imageCompliance.inspect,
        payload,
      );
      return data.data.inspection;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.imageCompliance.all }),
  });
}

export function useRequestImageCorrection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      inspectionId,
      customNote,
    }: {
      inspectionId: number;
      customNote?: string;
    }) => {
      const { data } = await apiClient.post<
        ApiResponse<{ inspection: ImageInspectionRecord; correction: ImageCorrectionRecord }>
      >(API_ENDPOINTS.imageCompliance.correct(inspectionId), {
        custom_note: customNote,
      });
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.imageCompliance.all }),
  });
}

export function useApproveInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      inspectionId,
      correctionId,
      override,
      note,
    }: {
      inspectionId: number;
      correctionId?: number | null;
      override?: boolean;
      note?: string;
    }) => {
      const { data } = await apiClient.post<ApiResponse<{ inspection: ImageInspectionRecord }>>(
        API_ENDPOINTS.imageCompliance.approve(inspectionId),
        { correction_id: correctionId ?? null, override, note },
      );
      return data.data.inspection;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.imageCompliance.all }),
  });
}

export function useRejectInspection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ inspectionId, note }: { inspectionId: number; note?: string }) => {
      const { data } = await apiClient.post<ApiResponse<{ inspection: ImageInspectionRecord }>>(
        API_ENDPOINTS.imageCompliance.reject(inspectionId),
        { note },
      );
      return data.data.inspection;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.imageCompliance.all }),
  });
}

export function useInspectionHistory(filters?: { product_id?: number; status?: string }) {
  return useQuery({
    queryKey: queryKeys.imageCompliance.inspections(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ inspections: ImageInspectionRecord[] }>>(
        API_ENDPOINTS.imageCompliance.inspections,
        { params: filters },
      );
      return data.data.inspections;
    },
  });
}
