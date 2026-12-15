"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AuthShell,
  authButtonClass,
  authFieldErrorClass,
  authFieldSuccessClass,
  authLabelClass,
  getAuthInputClass,
} from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { useResetPassword } from "@/hooks/api/use-auth";
import { clearResetFlowCookie } from "@/lib/api/auth-cookies";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  getPasswordChecks,
  getZodFieldErrors,
  resetPasswordFormSchema,
  type FieldErrors,
} from "@/lib/validations/auth.schema";

type ResetField = "email" | "otp" | "new_password" | "confirm_password";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resetPasswordMutation = useResetPassword();

  const [values, setValues] = useState({
    email: searchParams.get("email") ?? "",
    otp: searchParams.get("otp") ?? "",
    new_password: "",
    confirm_password: "",
  });
  const [touched, setTouched] = useState<Partial<Record<ResetField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const parsed = resetPasswordFormSchema.safeParse(values);
  const allErrors: FieldErrors<ResetField> = parsed.success
    ? {}
    : getZodFieldErrors<ResetField>(parsed.error);

  const getFieldError = (field: ResetField) =>
    submitted || touched[field] ? allErrors[field] : undefined;

  const passwordChecks = getPasswordChecks(values.new_password);
  const passwordsMatch =
    values.confirm_password.length > 0 && values.new_password === values.confirm_password;

  const handleChange = (field: ResetField, val: string) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);

    const result = resetPasswordFormSchema.safeParse(values);
    if (!result.success) return;

    resetPasswordMutation.mutate(
      {
        email: result.data.email,
        otp: result.data.otp,
        new_password: result.data.new_password,
      },
      {
        onSuccess: () => {
          clearResetFlowCookie();
          const params = new URLSearchParams({
            reset: "1",
            email: result.data.email,
          });
          router.push(`/login?${params.toString()}`);
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Failed to reset password."));
        },
      },
    );
  };

  return (
    <AuthShell
      eyebrow="PASSWORD RECOVERY"
      title="Set a new password"
      subtitle="Enter your verified 6-digit OTP and choose a strong new password."
      footer={
        <>
          Back to{" "}
          <Link href="/login" className="font-medium text-ink underline underline-offset-4">
            Sign in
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
          <label htmlFor="otp" className={authLabelClass}>
            6-Digit OTP
          </label>
          <input
            id="otp"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={values.otp}
            onChange={(e) => handleChange("otp", e.target.value.replace(/\D/g, "").slice(0, 6))}
            onBlur={() => setTouched((p) => ({ ...p, otp: true }))}
            placeholder="000000"
            aria-invalid={Boolean(getFieldError("otp"))}
            className={`${getAuthInputClass(getFieldError("otp") ? "error" : undefined)} font-mono tracking-[0.25em]`}
          />
          {getFieldError("otp") && (
            <p className={authFieldErrorClass}>{getFieldError("otp")}</p>
          )}
        </div>

        <div>
          <label htmlFor="new_password" className={authLabelClass}>
            New Password
          </label>
          <PasswordInput
            id="new_password"
            autoComplete="new-password"
            value={values.new_password}
            onChange={(e) => handleChange("new_password", e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, new_password: true }))}
            placeholder="At least 8 characters"
            aria-invalid={Boolean(getFieldError("new_password"))}
            state={getFieldError("new_password") ? "error" : undefined}
          />
          {(touched.new_password || submitted) && (
            <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
              <li className={passwordChecks.minLength ? "font-medium text-emerald-600" : "text-red-600"}>
                {passwordChecks.minLength ? "✓" : "✕"} 8+ characters
              </li>
              <li className={passwordChecks.hasUpper ? "font-medium text-emerald-600" : "text-red-600"}>
                {passwordChecks.hasUpper ? "✓" : "✕"} 1 uppercase (A-Z)
              </li>
              <li className={passwordChecks.hasLower ? "font-medium text-emerald-600" : "text-red-600"}>
                {passwordChecks.hasLower ? "✓" : "✕"} 1 lowercase (a-z)
              </li>
              <li className={passwordChecks.hasNumber ? "font-medium text-emerald-600" : "text-red-600"}>
                {passwordChecks.hasNumber ? "✓" : "✕"} 1 number (0-9)
              </li>
            </ul>
          )}
          {getFieldError("new_password") && (
            <p className={authFieldErrorClass}>{getFieldError("new_password")}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirm_password" className={authLabelClass}>
            Confirm New Password
          </label>
          <PasswordInput
            id="confirm_password"
            autoComplete="new-password"
            value={values.confirm_password}
            onChange={(e) => handleChange("confirm_password", e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, confirm_password: true }))}
            placeholder="Repeat your new password"
            aria-invalid={Boolean(getFieldError("confirm_password"))}
            state={
              getFieldError("confirm_password") ? "error" : passwordsMatch ? "success" : undefined
            }
          />
          {getFieldError("confirm_password") ? (
            <p className={authFieldErrorClass}>{getFieldError("confirm_password")}</p>
          ) : (
            passwordsMatch && (
              <p className={authFieldSuccessClass}>✓ Passwords match</p>
            )
          )}
        </div>

        <button
          type="submit"
          disabled={resetPasswordMutation.isPending || !parsed.success}
          className={authButtonClass}
        >
          {resetPasswordMutation.isPending ? "Resetting password..." : "Reset Password"}
        </button>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
