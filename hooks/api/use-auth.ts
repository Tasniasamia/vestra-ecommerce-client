"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import {
  clearStoredTokens,
  getStoredTokens,
  isRefreshTokenExpired,
  setStoredTokens,
  syncStoredSessionCookies,
} from "@/lib/api/token-storage";
import type {
  ApiResponse,
  AuthSession,
  ForgotPasswordPayload,
  ForgotPasswordResponseData,
  LoginPayload,
  MeResponseData,
  RegisterPayload,
  RegisterResponseData,
  ResendOtpPayload,
  ResendOtpResponseData,
  ResetPasswordPayload,
  SafeUser,
  UpdateMePayload,
  UpdatePasswordPayload,
  VerifyOtpPayload,
  VerifyOtpResponseData,
} from "@/lib/api/types";

export function useMe(enabled = true) {
  const hasSession = Boolean(getStoredTokens() && !isRefreshTokenExpired());

  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<MeResponseData>>(API_ENDPOINTS.auth.me);
      // Keep the proxy role cookie and live server role/permissions in sync.
      syncStoredSessionCookies(data.data.user.role);
      return data.data;
    },
    enabled: enabled && hasSession,
    retry: false,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: async (payload: RegisterPayload) => {
      const { data } = await apiClient.post<ApiResponse<RegisterResponseData>>(
        API_ENDPOINTS.auth.register,
        payload,
      );
      return data;
    },
  });
}

export function useVerifyOtp() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: VerifyOtpPayload) => {
      const { data } = await apiClient.post<ApiResponse<VerifyOtpResponseData>>(
        API_ENDPOINTS.auth.verifyOtp,
        payload,
      );
      return data;
    },
    onSuccess: (response) => {
      // Registration verification also completes login and returns a full session.
      const session = response.data;
      if (session.accessToken && session.refreshToken && session.user) {
        setStoredTokens(
          {
            accessToken: session.accessToken,
            refreshToken: session.refreshToken,
            accessTokenExpiresIn: session.accessTokenExpiresIn ?? 0,
            accessTokenExpiresAt: session.accessTokenExpiresAt ?? "",
            refreshTokenExpiresIn: session.refreshTokenExpiresIn ?? 0,
            refreshTokenExpiresAt: session.refreshTokenExpiresAt ?? "",
          },
          session.user.role,
        );
        queryClient.setQueryData<MeResponseData>(queryKeys.auth.me(), {
          user: session.user,
          permissions: session.permissions ?? [],
        });
        queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
      }
    },
  });
}

export function useResendOtp() {
  return useMutation({
    mutationFn: async (payload: ResendOtpPayload) => {
      const { data } = await apiClient.post<ApiResponse<ResendOtpResponseData>>(
        API_ENDPOINTS.auth.resendOtp,
        payload,
      );
      return data;
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const { data } = await apiClient.post<ApiResponse<AuthSession>>(
        API_ENDPOINTS.auth.login,
        payload,
      );
      return data;
    },
    onSuccess: (response) => {
      const session = response.data;
      setStoredTokens(
        {
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
          accessTokenExpiresIn: session.accessTokenExpiresIn,
          accessTokenExpiresAt: session.accessTokenExpiresAt,
          refreshTokenExpiresIn: session.refreshTokenExpiresIn,
          refreshTokenExpiresAt: session.refreshTokenExpiresAt,
        },
        session.user.role,
      );
      queryClient.setQueryData<MeResponseData>(queryKeys.auth.me(), {
        user: session.user,
        permissions: session.permissions,
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.all });
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (payload: ForgotPasswordPayload) => {
      const { data } = await apiClient.post<ApiResponse<ForgotPasswordResponseData>>(
        API_ENDPOINTS.auth.forgotPassword,
        payload,
      );
      return data;
    },
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (payload: ResetPasswordPayload) => {
      const { data } = await apiClient.post<ApiResponse<undefined>>(
        API_ENDPOINTS.auth.resetPassword,
        payload,
      );
      return data;
    },
  });
}

export function useUpdatePassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdatePasswordPayload) => {
      const { data } = await apiClient.patch<ApiResponse<undefined>>(
        API_ENDPOINTS.auth.updatePassword,
        payload,
      );
      return data;
    },
    onSuccess: () => {
      // Backend revokes all refresh tokens on password change
      clearStoredTokens();
      queryClient.removeQueries({ queryKey: queryKeys.auth.all });
    },
  });
}

export function useUpdateMe() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: UpdateMePayload) => {
      const { data } = await apiClient.patch<ApiResponse<{ user: SafeUser }>>(
        API_ENDPOINTS.auth.updateMe,
        payload,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const tokens = getStoredTokens();
      if (tokens?.refreshToken) {
        await apiClient.post(API_ENDPOINTS.auth.logout, {
          refreshToken: tokens.refreshToken,
        });
      }
    },
    onSettled: () => {
      clearStoredTokens();
      queryClient.removeQueries({ queryKey: queryKeys.auth.all });
      queryClient.removeQueries({ queryKey: queryKeys.users.all });
    },
  });
}
