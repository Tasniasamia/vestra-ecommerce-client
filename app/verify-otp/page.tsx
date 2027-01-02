"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AuthShell,
  authButtonClass,
  authFieldErrorClass,
  authLabelClass,
  getAuthInputClass,
} from "@/components/auth/AuthShell";
import { useResendOtp, useVerifyOtp } from "@/hooks/api/use-auth";
import { clearOtpFlowCookie, getRoleHomePath, grantResetFlowCookie } from "@/lib/api/auth-cookies";
import { getApiErrorMessage, getApiErrorResponse } from "@/lib/api/client";
import type { OtpReason } from "@/lib/api/types";
import {
  emailSchema,
  getZodFieldErrors,
  verifyOtpFormSchema,
  type FieldErrors,
} from "@/lib/validations/auth.schema";

type VerifyOtpField = "email" | "otp";

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function VerifyOtpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const verifyOtpMutation = useVerifyOtp();
  const resendOtpMutation = useResendOtp();

  const initialEmail = searchParams.get("email") ?? "";
  const rawReason = searchParams.get("reason");
  const initialReason: OtpReason =
    rawReason === "reset_password" ? "reset_password" : "registration";
  const initialCooldown = Math.max(0, Number(searchParams.get("cooldown") ?? 120) || 0);

  const [values, setValues] = useState({ email: initialEmail, otp: "" });
  const [reason] = useState<OtpReason>(initialReason);
  const [touched, setTouched] = useState<Partial<Record<VerifyOtpField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [cooldown, setCooldown] = useState(initialEmail ? initialCooldown : 0);

  const parsed = verifyOtpFormSchema.safeParse(values);
  const allErrors: FieldErrors<VerifyOtpField> = parsed.success
    ? {}
    : getZodFieldErrors<VerifyOtpField>(parsed.error);

  const getFieldError = (field: VerifyOtpField) =>
    submitted || touched[field] ? allErrors[field] : undefined;

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  const handleChange = (field: VerifyOtpField, val: string) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);

    const result = verifyOtpFormSchema.safeParse(values);
    if (!result.success) return;

    verifyOtpMutation.mutate(
      {
        email: result.data.email,
        otp: result.data.otp,
        reason,
      },
      {
        onSuccess: (res) => {
          clearOtpFlowCookie();
          if (reason === "reset_password") {
            toast.success("OTP verified. Set your new password.");
            grantResetFlowCookie();
            const params = new URLSearchParams({
              email: result.data.email,
              otp: result.data.otp,
            });
            router.push(`/reset-password?${params.toString()}`);
          } else if (res.data.accessToken && res.data.user) {
            // First login via verification: session is already active.
            toast.success(`Welcome, ${res.data.user.full_name}!`);
            router.push(getRoleHomePath(res.data.user.role));
          } else {
            const params = new URLSearchParams({
              verified: "1",
              email: result.data.email,
            });
            router.push(`/login?${params.toString()}`);
          }
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "OTP verification failed."));
        },
      },
    );
  };

  const handleResend = () => {
    const validEmail = emailSchema.safeParse(values.email);
    if (!validEmail.success || cooldown > 0 || resendOtpMutation.isPending) {
      setTouched((p) => ({ ...p, email: true }));
      return;
    }

    resendOtpMutation.mutate(
      { email: validEmail.data, reason },
      {
        onSuccess: (res) => {
          setCooldown(res.data.resendCooldownSeconds ?? 120);
          toast.success(res.message ?? "A new 6-digit OTP has been sent to your email.");
        },
        onError: (error) => {
          const errPayload = getApiErrorResponse(error);
          if (errPayload?.details?.retryAfterSeconds) {
            setCooldown(errPayload.details.retryAfterSeconds);
          }
          toast.error(getApiErrorMessage(error, "Failed to resend OTP."));
        },
      },
    );
  };

  return (
    <AuthShell
      eyebrow={reason === "reset_password" ? "PASSWORD RECOVERY" : "EMAIL VERIFICATION"}
      title="Verify your OTP"
      subtitle={
        reason === "reset_password"
          ? "Enter the 6-digit code sent to your email to proceed with resetting your password."
          : "Enter the 6-digit verification code sent to your email. Once verified, you can sign in."
      }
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
            6-Digit Verification Code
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
            className={`${getAuthInputClass(getFieldError("otp") ? "error" : undefined)} text-center font-mono text-lg tracking-[0.35em]`}
          />
          {getFieldError("otp") && (
            <p className={authFieldErrorClass}>{getFieldError("otp")}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={verifyOtpMutation.isPending || !parsed.success}
          className={authButtonClass}
        >
          {verifyOtpMutation.isPending ? "Verifying..." : "Verify OTP"}
        </button>

        <div className="flex items-center justify-between pt-1 text-xs text-muted">
          <span>Didn&apos;t receive the code?</span>
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || resendOtpMutation.isPending || !emailSchema.safeParse(values.email).success}
            className="cursor-pointer font-medium text-ink underline underline-offset-4 disabled:cursor-not-allowed disabled:text-muted disabled:no-underline"
          >
            {resendOtpMutation.isPending
              ? "Sending..."
              : cooldown > 0
                ? `Resend in ${formatTimer(cooldown)}`
                : "Resend OTP"}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={null}>
      <VerifyOtpForm />
    </Suspense>
  );
}
