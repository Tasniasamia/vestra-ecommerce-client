"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  KeyRound,
  Save,
  Search,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  useHrmEmployee,
  useHrmEmployees,
  useReplaceEmployeePermissions,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  ECOMMERCE_PERMISSION_MODULES,
  HRM_PERMISSION_MODULES,
  type HrmPermissionModuleDefinition,
} from "@/lib/hrm-permissions";
import { formatDate, humanize } from "@/lib/hrm-format";
import type { EmployeePermission, HrmModuleKey } from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  inputClass,
  selectClass,
  statusTone,
  tableCellClass,
  tableHeadClass,
} from "@/components/hrm/ui";

type PermDraft = Record<
  string,
  { module_key: HrmModuleKey; can_view: boolean; can_create: boolean; can_update: boolean; can_delete: boolean }
>;

const ALL_MODULES: HrmPermissionModuleDefinition[] = [
  ...HRM_PERMISSION_MODULES,
  ...ECOMMERCE_PERMISSION_MODULES,
];

function buildDraft(rows: EmployeePermission[]): PermDraft {
  const draft: PermDraft = {};
  for (const mod of ALL_MODULES) {
    const existing = rows.find((r) => r.module_key === mod.module_key);
    draft[mod.module_key] = {
      module_key: mod.module_key,
      can_view: existing?.can_view ?? false,
      can_create: existing?.can_create ?? false,
      can_update: existing?.can_update ?? false,
      can_delete: existing?.can_delete ?? false,
    };
  }
  return draft;
}

function RolesPermissionsContent() {
  const canUpdate = useHrmCan("hrm_employees", "update");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");

  const { data: listData, isLoading: listLoading, isError: listError, error: listErrorObj, refetch } =
    useHrmEmployees({ page: 1, limit: 100 });
  const employees = listData?.employees ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        e.full_name.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        (e.employee_code ?? "").toLowerCase().includes(q) ||
        (e.department ?? "").toLowerCase().includes(q),
    );
  }, [employees, search]);

  useEffect(() => {
    if (!selectedId && employees.length > 0) {
      setSelectedId(employees[0].id);
    }
  }, [employees, selectedId]);

  const {
    data: detailData,
    isLoading: detailLoading,
    isError: detailError,
    error: detailErrorObj,
  } = useHrmEmployee(selectedId || undefined);
  const replacePermissions = useReplaceEmployeePermissions(selectedId);

  const [draft, setDraft] = useState<PermDraft>({});
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!detailData) return;
    setDraft(buildDraft(detailData.permissions));
    setDirty(false);
  }, [detailData]);

  const selectedEmployee = detailData?.employee ?? employees.find((e) => e.id === selectedId);
  const grantedCount = Object.values(draft).filter(
    (p) => p.can_view || p.can_create || p.can_update || p.can_delete,
  ).length;

  const toggle = (
    moduleKey: HrmModuleKey,
    key: "can_view" | "can_create" | "can_update" | "can_delete",
  ) => {
    setDraft((prev) => {
      const row = prev[moduleKey] ?? {
        module_key: moduleKey,
        can_view: false,
        can_create: false,
        can_update: false,
        can_delete: false,
      };
      const next = { ...row, [key]: !row[key] };
      if (key === "can_view" && !next.can_view) {
        next.can_create = false;
        next.can_update = false;
        next.can_delete = false;
      }
      if (key !== "can_view" && next[key]) next.can_view = true;
      return { ...prev, [moduleKey]: next };
    });
    setDirty(true);
  };

  const toggleAll = (moduleKey: HrmModuleKey) => {
    setDraft((prev) => {
      const row = prev[moduleKey];
      const allOn = Boolean(
        row && row.can_view && row.can_create && row.can_update && row.can_delete,
      );
      return {
        ...prev,
        [moduleKey]: {
          module_key: moduleKey,
          can_view: !allOn,
          can_create: !allOn,
          can_update: !allOn,
          can_delete: !allOn,
        },
      };
    });
    setDirty(true);
  };

  const grantAll = (modules: HrmPermissionModuleDefinition[]) => {
    setDraft((prev) => {
      const next = { ...prev };
      for (const mod of modules) {
        next[mod.module_key] = {
          module_key: mod.module_key,
          can_view: true,
          can_create: true,
          can_update: true,
          can_delete: true,
        };
      }
      return next;
    });
    setDirty(true);
  };

  const clearAll = () => {
    setDraft(buildDraft([]));
    setDirty(true);
  };

  const save = () => {
    if (!selectedId) return;
    const payload = ALL_MODULES.map((m) => draft[m.module_key])
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .filter((p) => p.can_view || p.can_create || p.can_update || p.can_delete)
      .map((p) => ({
        module_key: p.module_key,
        can_view: p.can_view,
        can_create: p.can_create,
        can_update: p.can_update,
        can_delete: p.can_delete,
      }));
    replacePermissions.mutate(
      { permissions: payload },
      {
        onSuccess: () => {
          toast.success("Permissions updated. Changes apply to the employee's next requests.");
          setDirty(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roles & Permissions"
        description="The platform has three roles: Admin (full access), Employee (self-service plus explicitly granted staff modules) and User (customer storefront access). Staff module permissions are enforced on every backend request."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-ink/10 bg-ink p-5 text-white">
          <div className="flex items-center justify-between">
            <ShieldCheck className="size-5 text-white/80" />
            <Badge tone="dark">Role</Badge>
          </div>
          <h3 className="mt-3 text-base font-semibold">Admin</h3>
          <p className="mt-1 text-xs leading-relaxed text-white/65">
            Unrestricted access to e-commerce management and all HRM modules. Admin permissions
            cannot be reduced through the module matrix.
          </p>
        </div>
        <div className="rounded-xl border border-ink/10 bg-white p-5">
          <div className="flex items-center justify-between">
            <UserCog className="size-5 text-muted" />
            <Badge tone="info">Role</Badge>
          </div>
          <h3 className="mt-3 text-base font-semibold text-ink">Employee</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Always has the personal employee workspace (dashboard, attendance, schedule, leave,
            payslips, performance, activity, notifications). Staff HRM/storefront modules are
            granted per employee below.
          </p>
        </div>
        <div className="rounded-xl border border-ink/10 bg-white p-5">
          <div className="flex items-center justify-between">
            <Users className="size-5 text-muted" />
            <Badge tone="neutral">Role</Badge>
          </div>
          <h3 className="mt-3 text-base font-semibold text-ink">User</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Customer account with storefront shopping, orders and payment access. No admin or HRM
            workspace access.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card
          title="Employees"
          description="Select an employee to review or edit their module permissions."
          className="lg:col-span-1"
        >
          <div className="mb-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={`${inputClass} pl-9`}
                placeholder="Search name, email, code..."
              />
            </div>
          </div>
          {listError ? (
            <div className="space-y-3">
              <ErrorBanner message={getApiErrorMessage(listErrorObj, "Unable to load employees.")} />
              <button
                type="button"
                onClick={() => refetch()}
                className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
              >
                Retry
              </button>
            </div>
          ) : listLoading ? (
            <p className="py-8 text-center text-xs text-muted">Loading employees...</p>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No employees found"
              description="Create an employee first or adjust your search."
              icon={Users}
            />
          ) : (
            <ul className="max-h-[560px] space-y-1.5 overflow-y-auto pr-1">
              {filtered.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(e.id)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      selectedId === e.id
                        ? "border-ink bg-ink text-white"
                        : "border-ink/8 bg-white hover:bg-nav/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-xs font-medium ${
                          selectedId === e.id ? "text-white" : "text-ink"
                        }`}
                      >
                        {e.full_name}
                      </p>
                      <p
                        className={`truncate text-[11px] ${
                          selectedId === e.id ? "text-white/60" : "text-muted"
                        }`}
                      >
                        {e.designation ?? "—"}
                        {e.employee_code ? ` · ${e.employee_code}` : ""}
                      </p>
                    </div>
                    <Badge tone={selectedId === e.id ? "dark" : statusTone(e.status)}>
                      {humanize(e.status)}
                    </Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title={
            selectedEmployee
              ? `Permissions — ${selectedEmployee.full_name}`
              : "Module Permissions"
          }
          description={
            selectedEmployee
              ? `${selectedEmployee.email} · ${grantedCount} of ${ALL_MODULES.length} module(s) granted`
              : "Select an employee from the list."
          }
          className="lg:col-span-2"
          actions={
            selectedEmployee ? (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/admin/hrm/employees/${selectedEmployee.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-xs font-medium text-ink hover:bg-nav"
                >
                  Open profile <ArrowUpRight className="size-3.5" />
                </Link>
                {canUpdate ? (
                  <button
                    type="button"
                    onClick={save}
                    disabled={!dirty || replacePermissions.isPending}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-1.5 text-xs font-medium text-white hover:bg-ink/90 disabled:opacity-50"
                  >
                    <Save className="size-3.5" />
                    {replacePermissions.isPending ? "Saving..." : "Save Permissions"}
                  </button>
                ) : null}
              </div>
            ) : null
          }
        >
          {!selectedId ? (
            <EmptyState
              title="Select an employee"
              description="Choose an employee from the left to view their permissions."
              icon={KeyRound}
            />
          ) : detailError ? (
            <ErrorBanner
              message={getApiErrorMessage(detailErrorObj, "Unable to load permissions.")}
            />
          ) : detailLoading || !detailData ? (
            <p className="py-10 text-center text-xs text-muted">Loading permissions...</p>
          ) : (
            <div className="space-y-6">
              {!canUpdate ? (
                <p className="rounded-lg bg-nav/60 px-4 py-3 text-xs text-muted">
                  You have view-only access to permissions. Grant the Employees update permission
                  to make changes.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => grantAll(HRM_PERMISSION_MODULES)}
                    className="cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-[11px] font-medium text-ink hover:bg-nav"
                  >
                    Grant all HRM modules
                  </button>
                  <button
                    type="button"
                    onClick={() => grantAll(ECOMMERCE_PERMISSION_MODULES)}
                    className="cursor-pointer rounded-lg border border-ink/15 bg-white px-3 py-1.5 text-[11px] font-medium text-ink hover:bg-nav"
                  >
                    Grant all storefront modules
                  </button>
                  <button
                    type="button"
                    onClick={clearAll}
                    className="cursor-pointer rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] font-medium text-red-600 hover:bg-red-100"
                  >
                    Clear all
                  </button>
                </div>
              )}

              <PermissionGroup
                title="HRM Modules"
                modules={HRM_PERMISSION_MODULES}
                draft={draft}
                canEdit={canUpdate}
                onToggle={toggle}
                onToggleAll={toggleAll}
              />
              <PermissionGroup
                title="Storefront Modules"
                modules={ECOMMERCE_PERMISSION_MODULES}
                draft={draft}
                canEdit={canUpdate}
                onToggle={toggle}
                onToggleAll={toggleAll}
              />

              {detailData.permissions.length === 0 ? (
                <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                  <KeyRound className="mt-0.5 size-4 shrink-0" />
                  This employee has no staff module permissions. They still have full access to the
                  personal employee workspace.
                </p>
              ) : null}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function PermissionGroup({
  title,
  modules,
  draft,
  canEdit,
  onToggle,
  onToggleAll,
}: {
  title: string;
  modules: HrmPermissionModuleDefinition[];
  draft: PermDraft;
  canEdit: boolean;
  onToggle: (
    moduleKey: HrmModuleKey,
    key: "can_view" | "can_create" | "can_update" | "can_delete",
  ) => void;
  onToggleAll: (moduleKey: HrmModuleKey) => void;
}) {
  const actions = [
    { key: "can_view" as const, label: "View" },
    { key: "can_create" as const, label: "Create" },
    { key: "can_update" as const, label: "Update" },
    { key: "can_delete" as const, label: "Delete" },
  ];
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">{title}</h3>
      <div className="overflow-x-auto rounded-lg border border-ink/8">
        <table className="w-full text-left text-sm">
          <thead className={tableHeadClass()}>
            <tr>
              <th className={tableCellClass()}>Module</th>
              {actions.map((a) => (
                <th key={a.key} className={`${tableCellClass()} text-center`}>
                  {a.label}
                </th>
              ))}
              <th className={`${tableCellClass()} text-center`}>All</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {modules.map((mod) => {
              const row = draft[mod.module_key];
              const allOn = Boolean(
                row && row.can_view && row.can_create && row.can_update && row.can_delete,
              );
              return (
                <tr key={mod.module_key} className="hover:bg-nav/40">
                  <td className={tableCellClass()}>
                    <p className="text-xs font-medium text-ink">{mod.label}</p>
                    <p className="text-[11px] text-muted">{mod.description}</p>
                  </td>
                  {actions.map((a) => (
                    <td key={a.key} className={`${tableCellClass()} text-center`}>
                      <input
                        type="checkbox"
                        checked={Boolean(row?.[a.key])}
                        disabled={!canEdit}
                        onChange={() => onToggle(mod.module_key, a.key)}
                        aria-label={`${mod.label} ${a.label}`}
                        className="size-4 cursor-pointer accent-ink disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </td>
                  ))}
                  <td className={`${tableCellClass()} text-center`}>
                    <button
                      type="button"
                      disabled={!canEdit}
                      onClick={() => onToggleAll(mod.module_key)}
                      title={allOn ? "Clear all" : "Grant all"}
                      className="cursor-pointer rounded-md border border-ink/12 px-2 py-1 text-[10px] font-medium text-ink hover:bg-nav disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {allOn ? "Clear" : "All"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminHrmRolesPage() {
  return (
    <Suspense fallback={<div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">Loading...</div>}>
    <PermissionGate moduleKey="hrm_employees">
      <RolesPermissionsContent />
    </PermissionGate>
    </Suspense>
  );
}
