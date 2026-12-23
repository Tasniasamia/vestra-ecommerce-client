import { clearAuthSessionCookies, setAuthSessionCookies } from "./auth-cookies";
import type { TokenTimers, UserRole } from "./types";

const STORAGE_KEY = "vestra_auth_tokens";

type AuthListener = () => void;
const listeners = new Set<AuthListener>();

function emitAuthChange() {
  listeners.forEach((listener) => listener());
}

export function subscribeAuthChange(listener: AuthListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getStoredTokens(): TokenTimers | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TokenTimers>;
    if (!parsed.accessToken || !parsed.refreshToken) return null;
    return parsed as TokenTimers;
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens: TokenTimers, role?: UserRole): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));

  if (role) {
    setAuthSessionCookies({
      accessToken: tokens.accessToken,
      role,
      maxAgeSeconds: tokens.refreshTokenExpiresIn || 7 * 24 * 60 * 60,
    });
  }
  emitAuthChange();
}

/** Re-sync the role/access session cookies from live server auth state. */
export function syncStoredSessionCookies(role: UserRole): void {
  if (typeof window === "undefined") return;
  const tokens = getStoredTokens();
  if (!tokens?.accessToken) return;
  setAuthSessionCookies({
    accessToken: tokens.accessToken,
    role,
    maxAgeSeconds: tokens.refreshTokenExpiresIn || 7 * 24 * 60 * 60,
  });
}

export function clearStoredTokens(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  clearAuthSessionCookies();
  emitAuthChange();
}

/**
 * Returns true if the access token has expired or will expire within `bufferSeconds`.
 */
export function isAccessTokenExpiringSoon(bufferSeconds = 30): boolean {
  const tokens = getStoredTokens();
  if (!tokens?.accessTokenExpiresAt) return false;
  const expiresAtMs = new Date(tokens.accessTokenExpiresAt).getTime();
  return Date.now() + bufferSeconds * 1000 >= expiresAtMs;
}

/**
 * Returns true if the refresh token has already expired.
 */
export function isRefreshTokenExpired(): boolean {
  const tokens = getStoredTokens();
  if (!tokens?.refreshTokenExpiresAt) return true;
  return Date.now() >= new Date(tokens.refreshTokenExpiresAt).getTime();
}

/**
 * Milliseconds until the access token should be proactively refreshed.
 * Returns null if no valid session exists.
 */
export function getMsUntilAccessRefresh(bufferSeconds = 30): number | null {
  const tokens = getStoredTokens();
  if (!tokens?.accessTokenExpiresAt || isRefreshTokenExpired()) return null;
  const targetMs = new Date(tokens.accessTokenExpiresAt).getTime() - bufferSeconds * 1000;
  return Math.max(0, targetMs - Date.now());
}
