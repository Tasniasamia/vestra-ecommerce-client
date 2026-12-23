"use client";

import { useMe } from "@/hooks/api/use-auth";
import { hasPermission } from "@/lib/hrm-permissions";
import type { HrmAction, HrmModuleKey } from "@/lib/api/types";

/** Check whether the signed-in user (admin or permitted employee staff) can perform an action. */
export function useHrmCan(moduleKey: HrmModuleKey, action: HrmAction = "view"): boolean {
  const { data } = useMe();
  return hasPermission(data?.user?.role, data?.permissions, moduleKey, action);
}

export function useHrmRole() {
  const { data } = useMe();
  return {
    role: data?.user?.role,
    permissions: data?.permissions,
    employee: data?.employee ?? null,
    user: data?.user ?? null,
  };
}
