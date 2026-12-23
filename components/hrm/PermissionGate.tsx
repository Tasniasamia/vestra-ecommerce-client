"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { useMe } from "@/hooks/api/use-auth";
import { hasPermission } from "@/lib/hrm-permissions";
import type { HrmModuleKey } from "@/lib/api/types";
import { PageLoader } from "@/components/hrm/ui";

/**
 * Client-side navigation guard mirroring the API permission checks. The API remains
 * authoritative; this simply avoids firing unauthorized requests and explains access.
 */
export function PermissionGate({
  moduleKey,
  children,
}: {
  moduleKey: HrmModuleKey;
  children: ReactNode;
}) {
  const { data, isPending } = useMe();

  if (isPending) return <PageLoader label="Checking access..." />;

  const role = data?.user?.role;
  const allowed = hasPermission(role, data?.permissions, moduleKey, "view");

  if (!allowed) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-ink/8 bg-white p-8 text-center shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <span className="mx-auto mb-4 inline-flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <ShieldAlert className="size-6" />
        </span>
        <h1 className="text-lg font-semibold text-ink">Access restricted</h1>
        <p className="mt-2 text-sm text-muted">
          Your employee account does not have permission to open this HRM section. Ask an
          administrator to grant the required module permission.
        </p>
        <Link
          href={role === "employee" ? "/employee" : "/admin"}
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-ink/90"
        >
          {role === "employee" ? "Back to employee dashboard" : "Back to admin dashboard"}
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
