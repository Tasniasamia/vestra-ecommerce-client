import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { API_ENDPOINTS } from "./endpoints";
import {
  clearStoredTokens,
  getStoredTokens,
  isAccessTokenExpiringSoon,
  isRefreshTokenExpired,
  setStoredTokens,
} from "./token-storage";
import type { ApiErrorResponse, ApiResponse, AuthSession } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

/** Single-flight refresh promise so concurrent 401s or timer ticks only trigger one refresh call. */
let refreshPromise: Promise<AuthSession | null> | null = null;

const PUBLIC_AUTH_ROUTES = new Set<string>([
  API_ENDPOINTS.auth.login,
  API_ENDPOINTS.auth.register,
  API_ENDPOINTS.auth.verifyOtp,
  API_ENDPOINTS.auth.resendOtp,
  API_ENDPOINTS.auth.forgotPassword,
  API_ENDPOINTS.auth.resetPassword,
  API_ENDPOINTS.auth.refresh,
]);

function isPublicAuthUrl(url?: string): boolean {
  if (!url) return false;
  return Array.from(PUBLIC_AUTH_ROUTES).some((route) => url.includes(route));
}

/**
 * Refresh the access/refresh token pair using the stored refresh token
 * and persist the updated backend expiration timers.
 */
export async function refreshAuthTokens(): Promise<AuthSession | null> {
  if (refreshPromise) return refreshPromise;

  const current = getStoredTokens();
  if (!current?.refreshToken || isRefreshTokenExpired()) {
    clearStoredTokens();
    return null;
  }

  refreshPromise = axios
    .post<ApiResponse<AuthSession>>(
      `${BASE_URL}${API_ENDPOINTS.auth.refresh}`,
      { refreshToken: current.refreshToken },
      {
        withCredentials: true,
        headers: { "Content-Type": "application/json" },
      },
    )
    .then(({ data }) => {
      const session = data.data;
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
      return session;
    })
    .catch(() => {
      clearStoredTokens();
      return null;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

// Request interceptor: attach Bearer token & proactively refresh if access token is about to expire.
apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (!isPublicAuthUrl(config.url)) {
    let tokens = getStoredTokens();

    if (tokens && isAccessTokenExpiringSoon(30) && !isRefreshTokenExpired()) {
      const refreshed = await refreshAuthTokens();
      tokens = refreshed ?? getStoredTokens();
    }

    if (tokens?.accessToken) {
      config.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }
  }
  return config;
});

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Response interceptor: handle 401 globally by rotating refresh token once and replaying request.
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isPublicAuthUrl(originalRequest.url)
    ) {
      originalRequest._retry = true;
      const refreshed = await refreshAuthTokens();

      if (refreshed?.accessToken) {
        originalRequest.headers.Authorization = `Bearer ${refreshed.accessToken}`;
        return apiClient(originalRequest);
      }
    }

    return Promise.reject(error);
  },
);

/** Extract a user-friendly error message from an Axios/API error. */
export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const res = error.response?.data;
    if (res?.errors) {
      const firstFieldError = Object.values(res.errors).flat().find(Boolean);
      if (firstFieldError) return firstFieldError;
    }
    if (res?.message) return res.message;
    if (error.message) return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Extract structured error payload (e.g. requiresVerification, retryAfterSeconds) from an Axios error. */
export function getApiErrorResponse(error: unknown): ApiErrorResponse | null {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data ?? null;
  }
  return null;
}
