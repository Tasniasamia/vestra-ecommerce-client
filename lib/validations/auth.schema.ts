import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

export const nameSchema = z
  .string()
  .trim()
  .min(1, "Full name is required")
  .max(160, "Full name cannot exceed 160 characters");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email address is required")
  .email("Please enter a valid email address")
  .max(255, "Email address is too long");

export const phoneSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      return isValidPhoneNumber(val);
    },
    { message: "Please enter a valid phone number for the selected country" },
  );

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password cannot exceed 128 characters")
  .regex(/[a-z]/, "Include at least one lowercase letter")
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/\d/, "Include at least one number");

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "OTP must be a 6-digit numeric code");

export const registerFormSchema = z
  .object({
    full_name: nameSchema,
    email: emailSchema,
    phone: phoneSchema,
    password: strongPasswordSchema,
    confirm_password: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export const loginFormSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const verifyOtpFormSchema = z.object({
  email: emailSchema,
  otp: otpSchema,
});

export const forgotPasswordFormSchema = z.object({
  email: emailSchema,
});

export const resetPasswordFormSchema = z
  .object({
    email: emailSchema,
    otp: otpSchema,
    new_password: strongPasswordSchema,
    confirm_password: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

export const updatePasswordFormSchema = z
  .object({
    old_password: z.string().min(1, "Current password is required"),
    new_password: strongPasswordSchema,
    confirm_password: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.old_password !== data.new_password, {
    message: "New password must be different from your current password",
    path: ["new_password"],
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: "New passwords do not match",
    path: ["confirm_password"],
  });

export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

/**
 * Convert a ZodError into a flat map of `{ [fieldName]: firstErrorMessage }`.
 */
export function getZodFieldErrors<T extends string>(error: z.ZodError): FieldErrors<T> {
  const result: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as T | undefined;
    if (key && !result[key]) {
      result[key] = issue.message;
    }
  }
  return result;
}

/** Password rule checklist helper for live visual feedback while typing. */
export function getPasswordChecks(password: string) {
  return {
    minLength: password.length >= 8,
    hasLower: /[a-z]/.test(password),
    hasUpper: /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
  };
}
