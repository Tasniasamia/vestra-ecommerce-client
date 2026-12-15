"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface AuthShellProps {
  eyebrow?: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ eyebrow = "VESTRA ACCOUNT", title, subtitle, children, footer }: AuthShellProps) {
  return (
    <section className="flex flex-1 items-center justify-center px-4 py-14 md:py-20">
      <div className="w-full max-w-[440px]">
        <div className="rounded-lg border border-border bg-white p-7 shadow-[0_12px_40px_rgba(24,34,45,0.06)] sm:p-9">
          <div className="mb-7">
            <p className="mb-2 text-[0.7rem] font-medium tracking-[0.16em] text-muted uppercase">
              {eyebrow}
            </p>
            <h1 className="text-[1.75rem] font-medium tracking-[-0.025em] text-ink">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
          </div>

          {children}

          {footer && <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted">{footer}</div>}
        </div>

        <p className="mt-5 text-center text-xs text-muted">
          <Link href="/" className="transition-colors hover:text-ink">
            ← Back to VESTRA
          </Link>
        </p>
      </div>
    </section>
  );
}

export const authInputClass =
  "w-full rounded-md border border-ink/15 bg-nav/60 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-ink focus:bg-white focus:outline-none";

export function getAuthInputClass(state?: "error" | "success") {
  if (state === "error") {
    return "w-full rounded-md border border-red-500 bg-red-50/40 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-red-600 focus:bg-white focus:outline-none";
  }
  if (state === "success") {
    return "w-full rounded-md border border-emerald-500 bg-emerald-50/30 px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-emerald-600 focus:bg-white focus:outline-none";
  }
  return authInputClass;
}

export const authLabelClass = "mb-1.5 block text-xs font-medium tracking-[0.02em] text-ink";

export const authFieldErrorClass = "mt-1 text-xs font-medium text-red-600";

export const authFieldSuccessClass = "mt-1 text-xs font-medium text-emerald-600";

export const authErrorAlertClass =
  "rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700";

export const authSuccessAlertClass =
  "rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700";

export const authButtonClass =
  "btn-primary flex w-full cursor-pointer items-center justify-center rounded-md bg-ink px-4 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60";
