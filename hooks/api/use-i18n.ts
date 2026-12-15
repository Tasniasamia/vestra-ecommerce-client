"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import type {
  ApiResponse,
  CurrencyRecord,
  CurrencyStatus,
  FaqRecord,
  LanguageRecord,
  ListFaqParams,
  LocalizedString,
  PaginatedFaqData,
  TranslationDict,
  TranslationRecord,
  UpsertCurrencyPayload,
  UpsertFaqPayload,
  UpsertLanguagePayload,
} from "@/lib/api/types";

/* ==================== LANGUAGES ==================== */
export function useLanguages(activeOnly = false) {
  return useQuery({
    queryKey: queryKeys.languages.list(activeOnly),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ languages: LanguageRecord[] }>>(
        API_ENDPOINTS.languages.list,
        { params: activeOnly ? { active_only: "true" } : undefined },
      );
      return data.data.languages;
    },
    staleTime: 5 * 60_000,
  });
}

export function useCreateLanguage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertLanguagePayload) => {
      const { data } = await apiClient.post<ApiResponse<{ language: LanguageRecord }>>(
        API_ENDPOINTS.languages.list,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.languages.all }),
  });
}

export function useUpdateLanguage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<UpsertLanguagePayload> }) => {
      const { data } = await apiClient.put<ApiResponse<{ language: LanguageRecord }>>(
        API_ENDPOINTS.languages.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.languages.all }),
  });
}

export function useSetDefaultLanguage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.post<ApiResponse<{ language: LanguageRecord }>>(
        API_ENDPOINTS.languages.setDefault,
        { id },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.languages.all }),
  });
}

export function useDeleteLanguage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.languages.detail(id),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.languages.all }),
  });
}

/* ==================== CURRENCIES ==================== */
export function useCurrencies(status?: CurrencyStatus) {
  return useQuery({
    queryKey: queryKeys.currencies.list(status),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ currencies: CurrencyRecord[] }>>(
        API_ENDPOINTS.currencies.list,
        { params: status ? { status } : undefined },
      );
      return data.data.currencies;
    },
    staleTime: 5 * 60_000,
  });
}

export function useCreateCurrency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertCurrencyPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ currency: CurrencyRecord }>>(
        API_ENDPOINTS.currencies.list,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.currencies.all }),
  });
}

export function useUpdateCurrency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<UpsertCurrencyPayload> }) => {
      const { data } = await apiClient.put<ApiResponse<{ currency: CurrencyRecord }>>(
        API_ENDPOINTS.currencies.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.currencies.all }),
  });
}

export function useSetDefaultCurrency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.post<ApiResponse<{ currency: CurrencyRecord }>>(
        API_ENDPOINTS.currencies.setDefault,
        { id },
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.currencies.all }),
  });
}

export function useDeleteCurrency() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.currencies.detail(id),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.currencies.all }),
  });
}

/* ==================== TRANSLATIONS ==================== */
export function useTranslationsList() {
  return useQuery({
    queryKey: queryKeys.translations.list(),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ translations: TranslationRecord[] }>>(
        API_ENDPOINTS.translations.list,
      );
      return data.data.translations;
    },
  });
}

export function useTranslationsGroup() {
  return useQuery({
    queryKey: queryKeys.translations.group(),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ translations: TranslationDict }>>(
        API_ENDPOINTS.translations.group,
      );
      return data.data.translations;
    },
    staleTime: 5 * 60_000,
  });
}

export function useUpsertTranslation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { key: string; values: LocalizedString }) => {
      const { data } = await apiClient.post<ApiResponse<{ translation: TranslationRecord }>>(
        API_ENDPOINTS.translations.list,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.translations.all }),
  });
}

export function useDeleteTranslation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (key: string) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.translations.byKey(key),
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.translations.all }),
  });
}

/* ==================== LOCALIZED FAQs ==================== */
export function useFaqs(filters: ListFaqParams = {}) {
  return useQuery({
    queryKey: queryKeys.faqs.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<PaginatedFaqData>>(
        API_ENDPOINTS.faqs.list,
        {
          params: {
            ...filters,
            ...(filters.active_only !== undefined
              ? { active_only: String(filters.active_only) }
              : {}),
          },
        },
      );
      return data.data;
    },
    placeholderData: keepPreviousData,
  });
}

export function useCreateFaq() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpsertFaqPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ faq: FaqRecord }>>(
        API_ENDPOINTS.faqs.list,
        payload,
      );
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.faqs.lists() }),
  });
}

export function useUpdateFaq() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: Partial<UpsertFaqPayload> }) => {
      const { data } = await apiClient.put<ApiResponse<{ faq: FaqRecord }>>(
        API_ENDPOINTS.faqs.detail(id),
        payload,
      );
      return data;
    },
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.faqs.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.faqs.lists() });
    },
  });
}

export function useDeleteFaq() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await apiClient.delete<ApiResponse<undefined>>(
        API_ENDPOINTS.faqs.detail(id),
      );
      return data;
    },
    onSuccess: (_data, id) => {
      qc.removeQueries({ queryKey: queryKeys.faqs.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.faqs.lists() });
    },
  });
}
