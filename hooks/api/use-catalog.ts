"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import { cleanListParams } from "@/lib/api/list-query";
import type {
  ApiResponse,
  CategoryRecord,
  EntityStatus,
  HoodieValidationResult,
  ListProductsParams,
  LookRecord,
  PaginatedCommentsData,
  PaginatedProductsData,
  ProductCommentRecord,
  ProductLikeStatus,
  ProductRecord,
  UpsertCategoryPayload,
  UpsertLookPayload,
  UpsertProductPayload,
} from "@/lib/api/types";

/* ==================== CATEGORIES ==================== */
export function useCategories(admin = false, search = "") {
  return useQuery({
    queryKey: queryKeys.categories.list(admin, search),
    queryFn: async () => {
      const url = admin ? API_ENDPOINTS.categories.listAdmin : API_ENDPOINTS.categories.list;
      const { data } = await apiClient.get<ApiResponse<{ categories: CategoryRecord[] }>>(url, {
        params: search.trim() ? { search: search.trim() } : undefined,
      });
      return data.data.categories;
    },
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertCategoryPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ category: CategoryRecord }>>(
        API_ENDPOINTS.categories.list,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.categories.all }),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<UpsertCategoryPayload> }) => {
      const { data } = await apiClient.put<ApiResponse<{ category: CategoryRecord }>>(
        API_ENDPOINTS.categories.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.categories.all }),
  });
}

export function useToggleCategoryStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: EntityStatus }) => {
      const { data } = await apiClient.patch<ApiResponse<{ category: CategoryRecord }>>(
        API_ENDPOINTS.categories.status(id),
        { status },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.categories.all }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.categories.detail(id),
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.categories.all });
      qc.invalidateQueries({ queryKey: queryKeys.products.all });
    },
  });
}

/* ==================== PRODUCTS ==================== */
export function useProducts(filters: ListProductsParams = {}, admin = false) {
  const params = cleanListParams(filters as Record<string, unknown>);
  return useQuery({
    queryKey: queryKeys.products.list(params as ListProductsParams, admin),
    queryFn: async () => {
      const url = admin ? API_ENDPOINTS.products.listAdmin : API_ENDPOINTS.products.list;
      const { data } = await apiClient.get<ApiResponse<PaginatedProductsData>>(url, {
        params,
      });
      return data.data;
    },
    placeholderData: keepPreviousData,
  });
}

export function useProductDetail(slugOrId?: string | number) {
  return useQuery({
    queryKey: queryKeys.products.detail(slugOrId ?? ""),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ product: ProductRecord }>>(
        API_ENDPOINTS.products.detail(slugOrId!),
      );
      return data.data.product;
    },
    enabled: Boolean(slugOrId),
    retry: false,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertProductPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ product: ProductRecord }>>(
        API_ENDPOINTS.products.list,
        payload,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.products.all });
      qc.invalidateQueries({ queryKey: queryKeys.categories.all });
    },
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<UpsertProductPayload> }) => {
      const { data } = await apiClient.put<ApiResponse<{ product: ProductRecord }>>(
        API_ENDPOINTS.products.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.products.all });
      qc.invalidateQueries({ queryKey: queryKeys.categories.all });
      qc.invalidateQueries({ queryKey: queryKeys.looks.all });
    },
  });
}

export function useToggleProductStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: EntityStatus }) => {
      const { data } = await apiClient.patch<ApiResponse<{ product: ProductRecord }>>(
        API_ENDPOINTS.products.status(id),
        { status },
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.products.all });
      qc.invalidateQueries({ queryKey: queryKeys.categories.all });
      qc.invalidateQueries({ queryKey: queryKeys.looks.all });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.products.detail(id),
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.products.all });
      qc.invalidateQueries({ queryKey: queryKeys.categories.all });
      qc.invalidateQueries({ queryKey: queryKeys.looks.all });
    },
  });
}

export function useValidateHoodieThumbnail() {
  return useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      const { data } = await apiClient.post<ApiResponse<{ validation: HoodieValidationResult }>>(
        API_ENDPOINTS.products.validateHoodie,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } },
      );
      return data.data.validation;
    },
  });
}

/* ==================== LOOKS ==================== */
export function useLooks(admin = false) {
  return useQuery({
    queryKey: queryKeys.looks.list(admin),
    queryFn: async () => {
      const url = admin ? API_ENDPOINTS.looks.listAdmin : API_ENDPOINTS.looks.list;
      const { data } = await apiClient.get<ApiResponse<{ looks: LookRecord[] }>>(url);
      return data.data.looks;
    },
  });
}

export function useCreateLook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertLookPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ look: LookRecord }>>(
        API_ENDPOINTS.looks.list,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.looks.all }),
  });
}

export function useUpdateLook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<UpsertLookPayload> }) => {
      const { data } = await apiClient.put<ApiResponse<{ look: LookRecord }>>(
        API_ENDPOINTS.looks.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.looks.all }),
  });
}

export function useToggleLookStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: EntityStatus }) => {
      const { data } = await apiClient.patch<ApiResponse<{ look: LookRecord }>>(
        API_ENDPOINTS.looks.status(id),
        { status },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.looks.all }),
  });
}

export function useDeleteLook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.looks.detail(id),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.looks.all }),
  });
}

/* ==================== LIKES & COMMENTS ==================== */
export function useProductLikes(productIdOrSlug?: number | string) {
  return useQuery({
    queryKey: queryKeys.products.likes(productIdOrSlug ?? ""),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<ProductLikeStatus>>(
        API_ENDPOINTS.products.likes(productIdOrSlug!),
      );
      return data.data;
    },
    enabled: Boolean(productIdOrSlug),
    retry: false,
  });
}

export function useToggleProductLike(productIdOrSlug: number | string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (currentlyLiked: boolean) => {
      const url = API_ENDPOINTS.products.like(productIdOrSlug);
      const { data } = currentlyLiked
        ? await apiClient.delete<ApiResponse<ProductLikeStatus>>(url)
        : await apiClient.post<ApiResponse<ProductLikeStatus>>(url);
      return data.data;
    },
    onSuccess: (status) => {
      qc.setQueryData(queryKeys.products.likes(productIdOrSlug), status);
      qc.invalidateQueries({ queryKey: queryKeys.products.detail(productIdOrSlug) });
    },
  });
}

export function useProductComments(productIdOrSlug?: number | string, page = 1, limit = 10) {
  return useQuery({
    queryKey: queryKeys.products.comments(productIdOrSlug ?? "", page),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedCommentsData>>(
        API_ENDPOINTS.products.comments(productIdOrSlug!),
        { params: { page, limit } },
      );
      return data.data;
    },
    enabled: Boolean(productIdOrSlug),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useCreateComment(productIdOrSlug: number | string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      const { data } = await apiClient.post<ApiResponse<{ comment: ProductCommentRecord }>>(
        API_ENDPOINTS.products.comments(productIdOrSlug),
        { content },
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.products.all });
    },
  });
}

export function useUpdateComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, content }: { id: number; content: string }) => {
      const { data } = await apiClient.put<ApiResponse<{ comment: ProductCommentRecord }>>(
        API_ENDPOINTS.comments.detail(id),
        { content },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.products.all }),
  });
}

export function useDeleteComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.comments.detail(id),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.products.all }),
  });
}
