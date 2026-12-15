"use client";

import { Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useMe } from "@/hooks/api/use-auth";
import { useDeleteUser, useUpdateMember, useUsers } from "@/hooks/api/use-users";
import { SearchFilterBar } from "@/components/common/filters/search-filter-bar";
import { useUrlParams } from "@/components/common/filters/use-url-params";
import { getApiErrorMessage } from "@/lib/api/client";
import type { UserRole } from "@/lib/api/types";

export default function AdminUsersPage() {
  const { data: meData } = useMe();
  const currentAdminId = meData?.user?.id;

  const { update, listQuery, sp } = useUrlParams();
  const page = listQuery.page;
  const roleFilter = (sp.get("role") ?? "") as "" | UserRole;

  const { data, isLoading } = useUsers({
    page,
    limit: 10,
    ...(listQuery.search ? { search: listQuery.search } : {}),
    ...(roleFilter ? { role: roleFilter } : {}),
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
            <SearchFilterBar placeholder="Search users..." className="border-0 p-0 shadow-none" />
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
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-white">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-xs text-muted">
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-xs text-muted">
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

      {pagination && pagination.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs text-muted">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => update({ page: Math.max(1, page - 1) })}
              className="cursor-pointer rounded-md border border-ink/15 bg-white px-3 py-1.5 font-medium text-ink disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => update({ page: page + 1 })}
              className="cursor-pointer rounded-md border border-ink/15 bg-white px-3 py-1.5 font-medium text-ink disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
