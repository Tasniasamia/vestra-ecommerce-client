"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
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
import { PhoneNumberInput } from "@/components/auth/PhoneNumberInput";
import { useRegister } from "@/hooks/api/use-auth";
import { grantOtpFlowCookie } from "@/lib/api/auth-cookies";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  getPasswordChecks,
  getZodFieldErrors,
  registerFormSchema,
  type FieldErrors,
} from "@/lib/validations/auth.schema";

type RegisterField = "full_name" | "email" | "phone" | "password" | "confirm_password";

export default function RegisterPage() {
  const router = useRouter();
  const registerMutation = useRegister();

  const [values, setValues] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirm_password: "",
  });
  const [touched, setTouched] = useState<Partial<Record<RegisterField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const parsed = registerFormSchema.safeParse(values);
  const allErrors: FieldErrors<RegisterField> = parsed.success
    ? {}
    : getZodFieldErrors<RegisterField>(parsed.error);

  const getFieldError = (field: RegisterField) =>
    submitted || touched[field] ? allErrors[field] : undefined;

  const passwordChecks = getPasswordChecks(values.password);
  const passwordsMatch =
    values.confirm_password.length > 0 && values.password === values.confirm_password;

  const handleChange = (field: RegisterField, val: string) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);

    const result = registerFormSchema.safeParse(values);
    if (!result.success) return;

    registerMutation.mutate(
      {
        full_name: result.data.full_name,
        email: result.data.email,
        password: result.data.password,
        ...(result.data.phone ? { phone: result.data.phone } : {}),
      },
      {
        onSuccess: (res) => {
          toast.success("Account created! Enter the 6-digit OTP sent to your email.");
          grantOtpFlowCookie("registration");
          const params = new URLSearchParams({
            email: res.data.email,
            reason: "registration",
            cooldown: String(res.data.resendCooldownSeconds ?? 120),
          });
          router.push(`/verify-otp?${params.toString()}`);
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Registration failed."));
        },
      },
    );
  };

  return (
    <AuthShell
      title="Create an account"
      subtitle="Join VESTRA to track orders, save looks, and access private releases."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-ink underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="full_name" className={authLabelClass}>
            Full Name
          </label>
          <input
            id="full_name"
            type="text"
            autoComplete="name"
            value={values.full_name}
            onChange={(e) => handleChange("full_name", e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, full_name: true }))}
            placeholder="Aarav Rahman"
            aria-invalid={Boolean(getFieldError("full_name"))}
            className={getAuthInputClass(getFieldError("full_name") ? "error" : undefined)}
          />
          {getFieldError("full_name") && (
            <p className={authFieldErrorClass}>{getFieldError("full_name")}</p>
          )}
        </div>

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
          <label htmlFor="phone" className={authLabelClass}>
            Phone <span className="font-normal text-muted">(Optional)</span>
          </label>
          <PhoneNumberInput
            id="phone"
            value={values.phone}
            onChange={(val) => handleChange("phone", val)}
            onBlur={() => setTouched((p) => ({ ...p, phone: true }))}
            placeholder="Enter phone number"
            state={getFieldError("phone") ? "error" : undefined}
          />
          {getFieldError("phone") && (
            <p className={authFieldErrorClass}>{getFieldError("phone")}</p>
          )}
        </div>

        <div>
          <label htmlFor="password" className={authLabelClass}>
            Password
          </label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            value={values.password}
            onChange={(e) => handleChange("password", e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, password: true }))}
            placeholder="At least 8 characters"
            aria-invalid={Boolean(getFieldError("password"))}
            state={getFieldError("password") ? "error" : undefined}
          />
          {(touched.password || submitted) && (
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
          {getFieldError("password") && (
            <p className={authFieldErrorClass}>{getFieldError("password")}</p>
          )}
        </div>

        <div>
          <label htmlFor="confirm_password" className={authLabelClass}>
            Confirm Password
          </label>
          <PasswordInput
            id="confirm_password"
            autoComplete="new-password"
            value={values.confirm_password}
            onChange={(e) => handleChange("confirm_password", e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, confirm_password: true }))}
            placeholder="Repeat your password"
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
          disabled={registerMutation.isPending || !parsed.success}
          className={authButtonClass}
        >
          {registerMutation.isPending ? "Creating account..." : "Create Account"}
        </button>
      </form>
    </AuthShell>
  );
}
