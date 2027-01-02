"use client";

import { Suspense } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/hooks/api/use-auth";
import { useDeleteUser, useUpdateMember, useUsers } from "@/hooks/api/use-users";
import { Pagination } from "@/components/common/Pagination";
import { SearchFilterBar } from "@/components/common/filters/search-filter-bar";
import { useUrlParams } from "@/components/common/filters/use-url-params";
import { getApiErrorMessage } from "@/lib/api/client";
import type { UserRole } from "@/lib/api/types";
import { formatDateTime } from "@/lib/hrm-format";

function AdminUsersContent() {
  const { data: meData } = useMe();
  const currentAdminId = meData?.user?.id;

  const { update, listQuery, sp, getNumber } = useUrlParams();
  const page = listQuery.page;
  const limit = Math.min(100, Math.max(1, getNumber("limit", 10)));
  const roleFilter = (sp.get("role") ?? "") as "" | UserRole;
  const verifiedRaw = sp.get("is_verified");
  const activeRaw = sp.get("is_active");
  const verifiedFilter =
    verifiedRaw === "true" ? true : verifiedRaw === "false" ? false : undefined;
  const activeFilter =
    activeRaw === "true" ? true : activeRaw === "false" ? false : undefined;

  const { data, isLoading } = useUsers({
    page,
    limit,
    ...(listQuery.search ? { search: listQuery.search } : {}),
    ...(roleFilter ? { role: roleFilter } : {}),
    ...(verifiedFilter !== undefined ? { is_verified: verifiedFilter } : {}),
    ...(activeFilter !== undefined ? { is_active: activeFilter } : {}),
    ...(listQuery.sort_by ? { sort_by: listQuery.sort_by } : {}),
    ...(listQuery.sort_dir ? { sort_dir: listQuery.sort_dir } : {}),
  });

  const updateMemberMutation = useUpdateMember();
  const deleteUserMutation = useDeleteUser();

  const users = data?.users ?? [];
  const pagination = data?.pagination;

  return (
    <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-xl font-semibold text-ink">All Users</h1>
          <p className="mt-1 text-xs text-muted">
            Search accounts, assign roles, activate/deactivate access, or remove users.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-[260px] flex-1">
            <SearchFilterBar
              placeholder="Search name, email or phone..."
              className="border-0 p-0 shadow-none"
              filters={[
                {
                  key: "is_verified",
                  label: "Verification",
                  options: [
                    { value: "true", label: "Verified" },
                    { value: "false", label: "Unverified" },
                  ],
                },
                {
                  key: "is_active",
                  label: "Account status",
                  options: [
                    { value: "true", label: "Active" },
                    { value: "false", label: "Inactive" },
                  ],
                },
              ]}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["", "customer", "employee", "admin"] as const).map((r) => (
              <button
                key={r || "all"}
                type="button"
                onClick={() => update({ role: r || undefined })}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  roleFilter === r ? "bg-ink text-white" : "bg-nav text-muted hover:text-ink"
                }`}
              >
                {r || "All"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-ink/8">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Verification</th>
              <th className="px-4 py-3">Account Status</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-4 py-3">Created At</th>
              <th className="px-4 py-3">Updated At</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-xs text-muted">
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-xs text-muted">
                  No matching users found.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = u.id === currentAdminId;
                return (
                  <tr key={u.id} className="transition-colors hover:bg-nav/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {u.avatar_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={u.avatar_url}
                            alt={u.full_name}
                            className="size-8 rounded-full border border-ink/10 object-cover"
                          />
                        ) : (
                          <div className="flex size-8 items-center justify-center rounded-full bg-nav text-xs font-semibold text-ink">
                            {u.full_name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">
                            {u.full_name} {isSelf && <span className="text-xs text-muted">(You)</span>}
                          </p>
                          <p className="truncate text-xs text-muted">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{u.phone || "—"}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Role for ${u.full_name}`}
                        value={u.role}
                        disabled={isSelf || updateMemberMutation.isPending}
                        onChange={(e) =>
                          updateMemberMutation.mutate(
                            { id: u.id, payload: { role: e.target.value as UserRole } },
                            {
                              onSuccess: () => toast.success(`Updated ${u.full_name}'s role.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                        className="rounded-md border border-ink/15 bg-nav/60 px-2.5 py-1 text-xs font-medium text-ink focus:border-ink focus:outline-none disabled:opacity-60"
                      >
                        <option value="customer">customer</option>
                        <option value="employee">employee</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isSelf || updateMemberMutation.isPending}
                        title={isSelf ? "Cannot change own verification" : "Toggle verification"}
                        onClick={() =>
                          updateMemberMutation.mutate(
                            { id: u.id, payload: { is_verified: !u.is_verified } },
                            {
                              onSuccess: () =>
                                toast.success(
                                  `${u.full_name} marked ${!u.is_verified ? "verified" : "unverified"}.`,
                                ),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                          u.is_verified
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                        }`}
                      >
                        {u.is_verified ? "Verified" : "Unverified"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={isSelf || updateMemberMutation.isPending}
                        onClick={() =>
                          updateMemberMutation.mutate(
                            { id: u.id, payload: { is_active: !u.is_active } },
                            {
                              onSuccess: () =>
                                toast.success(
                                  `${u.full_name} marked ${!u.is_active ? "active" : "inactive"}.`,
                                ),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                          u.is_active
                            ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "bg-red-50 text-red-700 hover:bg-red-100"
                        }`}
                      >
                        {u.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted tabular-nums">
                      {u.last_login_at ? formatDateTime(u.last_login_at) : "Never logged in"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted tabular-nums">
                      {formatDateTime(u.created_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted tabular-nums">
                      {u.updated_at ? formatDateTime(u.updated_at) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isSelf || deleteUserMutation.isPending}
                        onClick={() => {
                          if (window.confirm(`Delete ${u.full_name}?`)) {
                            deleteUserMutation.mutate(u.id, {
                              onSuccess: () => toast.success(`${u.full_name} deleted.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            });
                          }
                        }}
                        title={isSelf ? "Cannot delete own account" : "Delete user"}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pagination && (
        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={limit}
          onPageChange={(nextPage) => update({ page: nextPage })}
          onLimitChange={(nextLimit) => update({ limit: nextLimit })}
          limitOptions={[10, 20, 50]}
          itemLabel="users"
        />
      )}
    </div>
  );
}

function AdminUsersFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Loader2 className="size-5 animate-spin text-muted" />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<AdminUsersFallback />}>
      <AdminUsersContent />
    </Suspense>
  );
}
