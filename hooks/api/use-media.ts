"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  ApiResponse,
  ListMediaParams,
  MediaModelName,
  MediaRecord,
  PaginatedMediaData,
  UploadMediaResponseData,
  UploadMultipleMediaResponseData,
} from "@/lib/api/types";

export interface UploadMediaInput {
  file: File;
  modelName: MediaModelName;
  modelId?: string | number;
  folder?: string;
}

export interface UploadMultipleMediaInput {
  files: File[];
  modelName: MediaModelName;
  modelId?: string | number;
  folder?: string;
}

/** Direct helper for imperative uploads (e.g., deferred form submit sessions). */
export async function uploadMediaFile(input: UploadMediaInput): Promise<MediaRecord> {
  const formData = new FormData();
  formData.append("file", input.file);
  formData.append("model_name", input.modelName);
  if (input.modelId !== undefined && input.modelId !== null) {
    formData.append("model_id", String(input.modelId));
  }
  if (input.folder) {
    formData.append("folder", input.folder);
  }

  const { data } = await apiClient.post<ApiResponse<UploadMediaResponseData>>(
    API_ENDPOINTS.media.upload,
    formData,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  return data.data.media;
}

/** Direct helper for deleting a media record from Cloudinary + PostgreSQL. */
export async function deleteMediaFile(id: number): Promise<void> {
  await apiClient.delete<ApiResponse<undefined>>(API_ENDPOINTS.media.delete(id));
}

export function useMediaList(filters: ListMediaParams = {}) {
  return useQuery({
    queryKey: queryKeys.media.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedMediaData>>(
        API_ENDPOINTS.media.list,
        { params: filters },
      );
      return data.data;
    },
    placeholderData: keepPreviousData,
  });
}

export function useMedia(id?: number) {
  return useQuery({
    queryKey: queryKeys.media.detail(id ?? ""),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<UploadMediaResponseData>>(
        API_ENDPOINTS.media.detail(id!),
      );
      return data.data.media;
    },
    enabled: Boolean(id && id > 0),
  });
}

export function useUploadMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadMediaFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.media.lists() });
    },
  });
}

export function useUploadMultipleMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UploadMultipleMediaInput) => {
      const formData = new FormData();
      for (const file of input.files) {
        formData.append("files", file);
      }
      formData.append("model_name", input.modelName);
      if (input.modelId !== undefined && input.modelId !== null) {
        formData.append("model_id", String(input.modelId));
      }
      if (input.folder) {
        formData.append("folder", input.folder);
      }

      const { data } = await apiClient.post<ApiResponse<UploadMultipleMediaResponseData>>(
        API_ENDPOINTS.media.uploadMultiple,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data.data.media;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.media.lists() });
    },
  });
}

export function useDeleteMedia() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteMediaFile,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.media.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.media.lists() });
    },
  });
}
