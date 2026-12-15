import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIES, getRoleHomePath } from "@/lib/api/auth-cookies";

function redirectTo(request: NextRequest, path: string) {
  const url = request.nextUrl.clone();
  const [pathname, search] = path.split("?");
  url.pathname = pathname;
  url.search = search ? `?${search}` : "";
  return NextResponse.redirect(url);
}

/**
 * Next.js 16 Request Proxy — enforces role-based route isolation and redirect-only flows:
 * - `/admin/*`          → admin only (users are redirected to `/user`)
 * - `/user/*`           → customer/user only (admins are redirected to `/admin`)
 * - `/verify-otp`       → redirect-only (requires `vestra_otp_flow` cookie)
 * - `/reset-password`   → redirect-only (requires `vestra_reset_flow` cookie)
 * - `/payment/*`        → authenticated user + redirect-only (requires `vestra_payment_flow` cookie)
 * - `/update-password`  → authenticated users only
 * - `/login`, `/register` → guests only (logged-in users redirect to role home)
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const accessToken = request.cookies.get(AUTH_COOKIES.accessToken)?.value;
  const role = request.cookies.get(AUTH_COOKIES.role)?.value;
  const isAuthenticated = Boolean(accessToken && role);

  const hasOtpFlow = Boolean(request.cookies.get(AUTH_COOKIES.otpFlow)?.value);
  const hasResetFlow = Boolean(request.cookies.get(AUTH_COOKIES.resetFlow)?.value);
  const hasPaymentFlow = Boolean(request.cookies.get(AUTH_COOKIES.paymentFlow)?.value);

  const isAdmin = role === "admin";
  const isRegularUser = role === "customer" || role === "user";

  // 1. Admin routes — strictly admin only
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!isAuthenticated) {
      return redirectTo(request, `/login?next=${encodeURIComponent(pathname)}`);
    }
    if (!isAdmin) {
      return redirectTo(request, getRoleHomePath(role));
    }
    return NextResponse.next();
  }

  // 2. User routes — strictly regular users (customer/user) only; admin cannot enter
  if (pathname === "/user" || pathname.startsWith("/user/")) {
    if (!isAuthenticated) {
      return redirectTo(request, `/login?next=${encodeURIComponent(pathname)}`);
    }
    if (!isRegularUser) {
      return redirectTo(request, getRoleHomePath(role));
    }
    return NextResponse.next();
  }

  // 3. Authenticated password update route
  if (pathname === "/update-password") {
    if (!isAuthenticated) {
      return redirectTo(request, "/login?next=/update-password");
    }
    return NextResponse.next();
  }

  // 4. Redirect-only OTP verification route (cannot be forced via URL bar)
  if (pathname === "/verify-otp") {
    if (!hasOtpFlow) {
      return redirectTo(request, isAuthenticated ? getRoleHomePath(role) : "/login");
    }
    return NextResponse.next();
  }

  // 5. Redirect-only password reset route (only reachable after OTP verification)
  if (pathname === "/reset-password") {
    if (!hasResetFlow) {
      return redirectTo(request, isAuthenticated ? getRoleHomePath(role) : "/forgot-password");
    }
    return NextResponse.next();
  }

  // 6. Redirect-only payment routes (requires authenticated non-admin + active checkout flow)
  if (pathname === "/payment" || pathname.startsWith("/payment/")) {
    if (!isAuthenticated) {
      return redirectTo(request, `/login?next=${encodeURIComponent(pathname)}`);
    }
    if (isAdmin) {
      return redirectTo(request, "/admin");
    }
    if (!hasPaymentFlow) {
      return redirectTo(request, getRoleHomePath(role));
    }
    return NextResponse.next();
  }

  // 7. Guest-only auth entry routes — redirect already logged-in users to their role home
  if (pathname === "/login" || pathname === "/register") {
    if (isAuthenticated) {
      return redirectTo(request, getRoleHomePath(role));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/user/:path*",
    "/payment/:path*",
    "/verify-otp",
    "/reset-password",
    "/update-password",
    "/login",
    "/register",
  ],
};
