import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIES, getRoleHomePath } from "@/lib/api/auth-cookies";

/** Gateway return pages that render and verify a payment result. */
const PAYMENT_RESULT_PATHS = new Set(["/payment/success", "/payment/failed", "/payment/cancel"]);

/**
 * `/admin/*` module routes that an employee account may reach when granted the matching
 * module permission. `/admin` (main dashboard) and `/admin/users` stay admin-only.
 * Fine-grained module access is enforced by each page's PermissionGate and by the API.
 */
const EMPLOYEE_ADMIN_MODULE_PREFIXES = [
  "/admin/employees",
  "/admin/hrm",
  "/admin/products",
  "/admin/image-standards",
  "/admin/media",
  "/admin/categories",
  "/admin/looks",
  "/admin/orders",
  "/admin/payment",
  "/admin/coupons",
  "/admin/payment-methods",
  "/admin/pages",
  "/admin/contacts",
  "/admin/faqs",
  "/admin/settings",
  "/admin/languages",
  "/admin/translations",
  "/admin/currencies",
  "/admin/profile",
];

function redirectTo(request: NextRequest, path: string) {
  const url = request.nextUrl.clone();
  const [pathname, search] = path.split("?");
  url.pathname = pathname;
  url.search = search ? `?${search}` : "";
  return NextResponse.redirect(url);
}

/**
 * Next.js 16 Request Proxy — enforces role-based route isolation and redirect-only flows:
 * - `/admin/*`          → admin only, except module routes permitted to employee staff (others redirected to role home)
 * - `/user/*`           → customer/user only (admins are redirected to `/admin`)
 * - `/verify-otp`       → redirect-only (requires `vestra_otp_flow` cookie)
 * - `/reset-password`   → redirect-only (requires `vestra_reset_flow` cookie)
 * - `/payment/*`        → authenticated user only; result pages verify the gateway reference
 * - `/update-password`  → authenticated users only
 * - `/login`, `/register` → guests only (logged-in users redirect to role home)
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const isPaymentPath = pathname === "/payment" || pathname.startsWith("/payment/");
  const isPaymentResultPath = PAYMENT_RESULT_PATHS.has(pathname);

  // Cross-site POST returns from gateways (SSLCommerz posts back to the success/fail/cancel URL)
  // do not carry SameSite=Lax cookies. Rewrite them to a route handler that converts the POST
  // body into query parameters and redirects (303) to the GET result page.
  if (isPaymentResultPath && request.method === "POST") {
    const url = request.nextUrl.clone();
    const outcome = pathname.split("/").pop() || "success";
    const incoming = request.nextUrl.searchParams;
    url.pathname = "/api/payment-return";
    url.search = "";
    incoming.forEach((value, key) => {
      url.searchParams.set(key, value);
    });
    // The rewrite query is not reliably visible on `request.url` in the route handler, so the
    // outcome travels as a request header instead.
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-payment-outcome", outcome);
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  }

  const accessToken = request.cookies.get(AUTH_COOKIES.accessToken)?.value;
  const role = request.cookies.get(AUTH_COOKIES.role)?.value;
  const isAuthenticated = Boolean(accessToken && role);

  const hasOtpFlow = Boolean(request.cookies.get(AUTH_COOKIES.otpFlow)?.value);
  const hasResetFlow = Boolean(request.cookies.get(AUTH_COOKIES.resetFlow)?.value);
  const hasPaymentFlow = Boolean(request.cookies.get(AUTH_COOKIES.paymentFlow)?.value);

  const isAdmin = role === "admin";
  const isEmployee = role === "employee";
  const isRegularUser = role === "customer" || role === "user";
  const isEmployeeStaffPath = EMPLOYEE_ADMIN_MODULE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  // 1. Admin routes — admin, plus employee accounts reaching module workspace routes.
  //    Fine-grained module permissions are enforced by PermissionGate and the API.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!isAuthenticated) {
      return redirectTo(request, `/login?next=${encodeURIComponent(pathname)}`);
    }
    if (!isAdmin && !(isEmployee && isEmployeeStaffPath)) {
      return redirectTo(request, getRoleHomePath(role));
    }
    return NextResponse.next();
  }

  // 2. Employee self-service routes — strictly employee role
  if (pathname === "/employee" || pathname.startsWith("/employee/")) {
    if (!isAuthenticated) {
      return redirectTo(request, `/login?next=${encodeURIComponent(pathname + search)}`);
    }
    if (!isEmployee) {
      return redirectTo(request, getRoleHomePath(role));
    }
    return NextResponse.next();
  }

  // 2b. Secure shift-exchange email link landing — any authenticated account
  if (pathname === "/shift-exchange/respond") {
    if (!isAuthenticated) {
      return redirectTo(
        request,
        `/login?next=${encodeURIComponent(pathname + search)}`,
      );
    }
    return NextResponse.next();
  }

  // 2b(ii). Secure cash-payout confirmation email link landing — any authenticated account.
  // The employee must be signed in as the payout recipient; the API enforces ownership.
  if (pathname === "/payouts/confirm" || pathname.startsWith("/payouts/confirm/")) {
    if (!isAuthenticated) {
      return redirectTo(
        request,
        `/login?next=${encodeURIComponent(pathname + search)}`,
      );
    }
    return NextResponse.next();
  }

  // 2c. User routes — strictly regular users (customer/user) only; admin cannot enter
  if (pathname === "/user" || pathname.startsWith("/user/")) {
    if (!isAuthenticated) {
      return redirectTo(request, `/login?next=${encodeURIComponent(pathname + search)}`);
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

  // 6. Payment routes — authenticated non-admin users.
  // Gateway return pages (`/payment/success|failed|cancel`) stay reachable even when the
  // temporary payment-flow cookie has expired while the customer was on the gateway; every
  // result is verified against the backend before anything is shown as paid.
  if (isPaymentPath) {
    if (!isAuthenticated) {
      return redirectTo(request, `/login?next=${encodeURIComponent(pathname + search)}`);
    }
    if (isAdmin) {
      return redirectTo(request, "/admin");
    }
    if (isEmployee) {
      return redirectTo(request, getRoleHomePath(role));
    }
    if (!isPaymentResultPath && !hasPaymentFlow) {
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
    "/employee/:path*",
    "/user/:path*",
    "/payment/:path*",
    "/shift-exchange/:path*",
    "/payouts/:path*",
    "/verify-otp",
    "/reset-password",
    "/update-password",
    "/login",
    "/register",
  ],
};
