"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AuthShell,
  authButtonClass,
  authFieldErrorClass,
  authLabelClass,
  getAuthInputClass,
} from "@/components/auth/AuthShell";
import { useForgotPassword } from "@/hooks/api/use-auth";
import { grantOtpFlowCookie } from "@/lib/api/auth-cookies";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  forgotPasswordFormSchema,
  getZodFieldErrors,
  type FieldErrors,
} from "@/lib/validations/auth.schema";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const forgotPasswordMutation = useForgotPassword();

  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const parsed = forgotPasswordFormSchema.safeParse({ email });
  const errors: FieldErrors<"email"> = parsed.success
    ? {}
    : getZodFieldErrors<"email">(parsed.error);
  const emailError = submitted || touched ? errors.email : undefined;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);

    const result = forgotPasswordFormSchema.safeParse({ email });
    if (!result.success) return;

    forgotPasswordMutation.mutate(
      { email: result.data.email },
      {
        onSuccess: (res) => {
          toast.success("Password reset OTP sent to your email.");
          grantOtpFlowCookie("reset_password");
          const params = new URLSearchParams({
            email: result.data.email,
            reason: "reset_password",
            cooldown: String(res.data?.resendCooldownSeconds ?? 120),
          });
          router.push(`/verify-otp?${params.toString()}`);
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Failed to send reset OTP."));
        },
      },
    );
  };

  return (
    <AuthShell
      eyebrow="PASSWORD RECOVERY"
      title="Forgot password?"
      subtitle="Enter your registered email address and we'll send a 6-digit OTP to reset your password."
      footer={
        <>
          Remember your password?{" "}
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
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setTouched(true);
            }}
            onBlur={() => setTouched(true)}
            placeholder="you@example.com"
            aria-invalid={Boolean(emailError)}
            className={getAuthInputClass(emailError ? "error" : undefined)}
          />
          {emailError && <p className={authFieldErrorClass}>{emailError}</p>}
        </div>

        <button
          type="submit"
          disabled={forgotPasswordMutation.isPending || !parsed.success}
          className={authButtonClass}
        >
          {forgotPasswordMutation.isPending ? "Sending OTP..." : "Send Reset OTP"}
        </button>
      </form>
    </AuthShell>
  );
}
