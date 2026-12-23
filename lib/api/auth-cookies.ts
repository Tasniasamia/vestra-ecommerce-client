import type { UserRole } from "./types";

/**
 * Cookie names shared between client-side auth flows and Next.js 16 `proxy.ts`.
 */
export const AUTH_COOKIES = {
  accessToken: "vestra_access_token",
  role: "vestra_user_role",
  otpFlow: "vestra_otp_flow",
  resetFlow: "vestra_reset_flow",
  paymentFlow: "vestra_payment_flow",
} as const;

function setCookie(name: string, value: string, maxAgeSeconds: number) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${Math.max(0, Math.floor(maxAgeSeconds))}; SameSite=Lax${secure}`;
}

function deleteCookie(name: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
}

/** Persist auth session cookies so `proxy.ts` can enforce role-based route access. */
export function setAuthSessionCookies(input: {
  accessToken: string;
  role: UserRole;
  maxAgeSeconds: number;
}) {
  setCookie(AUTH_COOKIES.accessToken, input.accessToken, input.maxAgeSeconds);
  setCookie(AUTH_COOKIES.role, input.role, input.maxAgeSeconds);
}

/** Clear auth session cookies on logout or password change. */
export function clearAuthSessionCookies() {
  deleteCookie(AUTH_COOKIES.accessToken);
  deleteCookie(AUTH_COOKIES.role);
  deleteCookie(AUTH_COOKIES.paymentFlow);
}

/** Grant temporary access to `/verify-otp` when redirected from register / unverified login / forgot-password. */
export function grantOtpFlowCookie(reason: "registration" | "reset_password", maxAgeSeconds = 15 * 60) {
  setCookie(AUTH_COOKIES.otpFlow, reason, maxAgeSeconds);
}

export function clearOtpFlowCookie() {
  deleteCookie(AUTH_COOKIES.otpFlow);
}

/** Grant temporary access to `/reset-password` when redirected from verified OTP step. */
export function grantResetFlowCookie(maxAgeSeconds = 15 * 60) {
  setCookie(AUTH_COOKIES.resetFlow, "1", maxAgeSeconds);
}

export function clearResetFlowCookie() {
  deleteCookie(AUTH_COOKIES.resetFlow);
}

/** Grant temporary access to `/payment/*` when redirected from checkout / order initiation. */
export function grantPaymentFlowCookie(maxAgeSeconds = 30 * 60) {
  setCookie(AUTH_COOKIES.paymentFlow, "1", maxAgeSeconds);
}

export function clearPaymentFlowCookie() {
  deleteCookie(AUTH_COOKIES.paymentFlow);
}

/** Resolve default home route for a given user role. */
export function getRoleHomePath(role?: string | null): string {
  if (role === "admin") return "/admin";
  if (role === "employee") return "/employee";
  if (role === "customer" || role === "user") return "/user";
  return "/";
}
