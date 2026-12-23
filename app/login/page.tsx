"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AuthShell,
  authButtonClass,
  authFieldErrorClass,
  authLabelClass,
  getAuthInputClass,
} from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { useLogin } from "@/hooks/api/use-auth";
import { getRoleHomePath, grantOtpFlowCookie } from "@/lib/api/auth-cookies";
import { getApiErrorMessage, getApiErrorResponse } from "@/lib/api/client";
import {
  getZodFieldErrors,
  loginFormSchema,
  type FieldErrors,
} from "@/lib/validations/auth.schema";

type LoginField = "email" | "password";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const loginMutation = useLogin();

  const initialEmail = searchParams.get("email") ?? "";
  const verifiedNotice = searchParams.get("verified") === "1";
  const resetNotice = searchParams.get("reset") === "1";
  const passwordUpdatedNotice = searchParams.get("passwordUpdated") === "1";

  const [values, setValues] = useState({ email: initialEmail, password: "" });
  const [touched, setTouched] = useState<Partial<Record<LoginField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const shownNoticeRef = useRef(false);

  useEffect(() => {
    if (shownNoticeRef.current) return;
    if (verifiedNotice) {
      shownNoticeRef.current = true;
      toast.success("Email verified successfully. Please sign in.");
    } else if (resetNotice) {
      shownNoticeRef.current = true;
      toast.success("Password reset successfully. Sign in with your new password.");
    } else if (passwordUpdatedNotice) {
      shownNoticeRef.current = true;
      toast.success("Password updated successfully. Please sign in again.");
    }
  }, [verifiedNotice, resetNotice, passwordUpdatedNotice]);

  const parsed = loginFormSchema.safeParse(values);
  const allErrors: FieldErrors<LoginField> = parsed.success
    ? {}
    : getZodFieldErrors<LoginField>(parsed.error);

  const getFieldError = (field: LoginField) =>
    submitted || touched[field] ? allErrors[field] : undefined;

  const handleChange = (field: LoginField, val: string) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);

    const result = loginFormSchema.safeParse(values);
    if (!result.success) return;

    loginMutation.mutate(result.data, {
      onSuccess: (res) => {
        toast.success(`Welcome back, ${res.data.user.full_name}!`);
        const role = res.data.user.role;
        const roleHome = getRoleHomePath(role);
        const next = searchParams.get("next");

        const canUseNext =
          next &&
          next.startsWith("/") &&
          !(role === "admin" && (next === "/user" || next.startsWith("/user/"))) &&
          !(
            role !== "admin" &&
            (next === "/admin" || next.startsWith("/admin/")) &&
            !(
              role === "employee" &&
              (next.startsWith("/admin/hrm") || next.startsWith("/admin/employees"))
            )
          );

        router.push(canUseNext ? next : roleHome);
      },
      onError: (error) => {
        const errPayload = getApiErrorResponse(error);
        if (errPayload?.data?.requiresVerification) {
          toast.info("Email not verified. OTP sent to your email.");
          grantOtpFlowCookie("registration");
          const params = new URLSearchParams({
            email: errPayload.data.email ?? result.data.email,
            reason: "registration",
            cooldown: String(errPayload.data.resendCooldownSeconds ?? 120),
          });
          router.push(`/verify-otp?${params.toString()}`);
          return;
        }
        toast.error(getApiErrorMessage(error, "Invalid email or password."));
      },
    });
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in with your email and password to continue."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-medium text-ink underline underline-offset-4">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className={authLabelClass}>
            Email Address
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(e) => handleChange("email", e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, email: true }))}
            placeholder="you@example.com"
            aria-invalid={Boolean(getFieldError("email"))}
            className={getAuthInputClass(getFieldError("email") ? "error" : undefined)}
          />
          {getFieldError("email") && (
            <p className={authFieldErrorClass}>{getFieldError("email")}</p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="text-xs font-medium tracking-[0.02em] text-ink">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs text-muted transition-colors hover:text-ink"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={values.password}
            onChange={(e) => handleChange("password", e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, password: true }))}
            placeholder="Enter your password"
            aria-invalid={Boolean(getFieldError("password"))}
            state={getFieldError("password") ? "error" : undefined}
          />
          {getFieldError("password") && (
            <p className={authFieldErrorClass}>{getFieldError("password")}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loginMutation.isPending || !parsed.success}
          className={authButtonClass}
        >
          {loginMutation.isPending ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
