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
} from "@/components/auth/AuthShell";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { useMe, useUpdatePassword } from "@/hooks/api/use-auth";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  getPasswordChecks,
  getZodFieldErrors,
  updatePasswordFormSchema,
  type FieldErrors,
} from "@/lib/validations/auth.schema";

type UpdatePasswordField = "old_password" | "new_password" | "confirm_password";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const { data: meData, isLoading: isCheckingAuth } = useMe();
  const updatePasswordMutation = useUpdatePassword();

  const [values, setValues] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [touched, setTouched] = useState<Partial<Record<UpdatePasswordField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);

  const parsed = updatePasswordFormSchema.safeParse(values);
  const allErrors: FieldErrors<UpdatePasswordField> = parsed.success
    ? {}
    : getZodFieldErrors<UpdatePasswordField>(parsed.error);

  const getFieldError = (field: UpdatePasswordField) =>
    submitted || touched[field] ? allErrors[field] : undefined;

  const passwordChecks = getPasswordChecks(values.new_password);
  const passwordsMatch =
    values.confirm_password.length > 0 && values.new_password === values.confirm_password;

  const handleChange = (field: UpdatePasswordField, val: string) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);

    const result = updatePasswordFormSchema.safeParse(values);
    if (!result.success) return;

    updatePasswordMutation.mutate(
      {
        old_password: result.data.old_password,
        new_password: result.data.new_password,
      },
      {
        onSuccess: () => {
          router.push("/login?passwordUpdated=1");
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Failed to update password."));
        },
      },
    );
  };

  if (isCheckingAuth) {
    return (
      <AuthShell title="Update password" subtitle="Checking your active session...">
        <div className="h-32 animate-pulse rounded-md bg-nav" />
      </AuthShell>
    );
  }

  if (!meData?.user) {
    return (
      <AuthShell
        eyebrow="SECURITY"
        title="Sign in required"
        subtitle="You need to be signed in before you can update your password."
      >
        <Link href="/login?next=/update-password" className={authButtonClass}>
          Go to Sign In
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="SECURITY"
      title="Update password"
      subtitle={`Signed in as ${meData.user.email}. Updating your password will sign you out of all devices.`}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="old_password" className={authLabelClass}>
            Current Password
          </label>
          <PasswordInput
            id="old_password"
            autoComplete="current-password"
            value={values.old_password}
            onChange={(e) => handleChange("old_password", e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, old_password: true }))}
            placeholder="Enter current password"
            aria-invalid={Boolean(getFieldError("old_password"))}
            state={getFieldError("old_password") ? "error" : undefined}
          />
          {getFieldError("old_password") && (
            <p className={authFieldErrorClass}>{getFieldError("old_password")}</p>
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
            placeholder="Repeat new password"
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
          disabled={updatePasswordMutation.isPending || !parsed.success}
          className={authButtonClass}
        >
          {updatePasswordMutation.isPending ? "Updating password..." : "Update Password"}
        </button>
      </form>
    </AuthShell>
  );
}
