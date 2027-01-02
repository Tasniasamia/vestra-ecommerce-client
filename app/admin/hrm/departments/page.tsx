"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import {
  useCreateDepartment,
  useDeleteDepartment,
  useHrmDepartments,
  useUpdateDepartment,
} from "@/hooks/api/use-hrm";
import { useHrmCan } from "@/hooks/use-hrm-can";
import { getApiErrorMessage } from "@/lib/api/client";
import { formatDateTime } from "@/lib/hrm-format";
import type { HrmDepartment } from "@/lib/api/types";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Field,
  Modal,
  PageHeader,
  inputClass,
  selectClass,
} from "@/components/hrm/ui";

interface DepartmentFormState {
  name: string;
  description: string;
  is_active: boolean;
}

const emptyForm: DepartmentFormState = {
  name: "",
  description: "",
  is_active: true,
};

function DepartmentsContent() {
  const canCreate = useHrmCan("hrm_employees", "create");
  const canUpdate = useHrmCan("hrm_employees", "update");
  const canDelete = useHrmCan("hrm_employees", "delete");

  const [includeInactive, setIncludeInactive] = useState(true);
  const { data, isLoading, isError, error, refetch } = useHrmDepartments(includeInactive);
  const departments = useMemo(() => data?.departments ?? [], [data]);

  const createDepartment = useCreateDepartment();
  const updateDepartment = useUpdateDepartment();
  const deleteDepartment = useDeleteDepartment();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HrmDepartment | null>(null);
  const [form, setForm] = useState<DepartmentFormState>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<HrmDepartment | null>(null);

  const activeCount = departments.filter((d) => d.is_active).length;

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (department: HrmDepartment) => {
    setEditing(department);
    setForm({
      name: department.name,
      description: department.description ?? "",
      is_active: department.is_active,
    });
    setModalOpen(true);
  };

  const saveDepartment = () => {
    const name = form.name.trim();
    if (!name) {
      toast.error("Department name is required.");
      return;
    }
    const payload = {
      name,
      description: form.description.trim() || null,
      is_active: form.is_active,
    };
    if (editing) {
      updateDepartment.mutate(
        { id: editing.id, payload },
        {
          onSuccess: (result) => {
            toast.success(
              `Department updated${Number(result.department.employee_count ?? 0) > 0 ? " — employee records with the old name were updated" : ""}.`,
            );
            setModalOpen(false);
            setEditing(null);
          },
          onError: (err) => toast.error(getApiErrorMessage(err)),
        },
      );
    } else {
      createDepartment.mutate(payload, {
        onSuccess: () => {
          toast.success("Department created.");
          setModalOpen(false);
          setForm(emptyForm);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      });
    }
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteDepartment.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success("Department deleted.");
        setDeleteTarget(null);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const saving = createDepartment.isPending || updateDepartment.isPending;

  return (
    <div className="space-y-5">
      <Link
        href="/admin/hrm/employees"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" /> Back to employees
      </Link>

      <PageHeader
        title="Departments"
        description="Maintain the department list used across employee profiles. Renaming a department updates employees with the old name; departments with assigned employees cannot be deleted."
        actions={
          canCreate ? (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              <Plus className="size-4" /> Add Department
            </button>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-muted">
          <Badge tone="success">{activeCount} active</Badge>
          <Badge tone="neutral">{departments.length} total</Badge>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
            className="size-3.5 cursor-pointer accent-ink"
          />
          Show inactive departments
        </label>
      </div>

      {isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ErrorBanner message={getApiErrorMessage(error, "Unable to load departments.")} />
          <button
            type="button"
            onClick={() => refetch()}
            className="cursor-pointer rounded-lg border border-ink/15 px-3 py-1.5 text-xs font-medium text-ink"
          >
            Retry
          </button>
        </div>
      ) : null}

      <Card title="All Departments" description="Sorted alphabetically">
        {isLoading ? (
          <p className="py-12 text-center text-xs text-muted">Loading departments...</p>
        ) : departments.length === 0 ? (
          <EmptyState
            title="No departments yet"
            description="Create your first department, or start typing a new department name on an employee profile."
            icon={Building2}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/8">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-nav/80 text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5">Department</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Employees</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Created At</th>
                  <th className="px-4 py-2.5">Updated At</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {departments.map((dept) => (
                  <tr key={dept.id} className="hover:bg-nav/40">
                    <td className="px-4 py-3 text-xs font-medium text-ink">{dept.name}</td>
                    <td className="max-w-[360px] px-4 py-3 text-xs text-muted">
                      <span className="line-clamp-2">{dept.description || "—"}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-3.5" />
                        {Number(dept.employee_count ?? 0)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={dept.is_active ? "success" : "neutral"}>
                        {dept.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                      {formatDateTime(dept.created_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                      {formatDateTime(dept.updated_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {canUpdate ? (
                          <button
                            type="button"
                            onClick={() => openEdit(dept)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-ink/12 px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-nav"
                          >
                            <Pencil className="size-3" /> Edit
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(dept)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="size-3" /> Delete
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Create / edit modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit Department" : "Add Department"}
        description={
          editing
            ? "Renaming updates employees whose department matches the old name."
            : "New departments become available immediately on employee forms."
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setEditing(null);
              }}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveDepartment}
              disabled={saving}
              className="cursor-pointer rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-60"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Create Department"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Department name" required>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
              placeholder="e.g. Operations"
              maxLength={120}
            />
          </Field>
          <Field label="Description">
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputClass}
              placeholder="Optional description of the department"
              maxLength={500}
            />
          </Field>
          <Field label="Status">
            <select
              value={form.is_active ? "active" : "inactive"}
              onChange={(e) => setForm({ ...form, is_active: e.target.value === "active" })}
              className={selectClass}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
        </div>
      </Modal>

      {/* Delete confirmation modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Department"
        description={deleteTarget ? `Delete "${deleteTarget.name}"?` : undefined}
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="cursor-pointer rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-nav"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={deleteDepartment.isPending}
              className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {deleteDepartment.isPending ? "Deleting..." : "Delete Department"}
            </button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-muted">
          Deletion is only allowed when no employee profile uses this department. If employees
          are assigned, mark the department inactive instead so existing records stay valid.
        </p>
      </Modal>
    </div>
  );
}

export default function AdminHrmDepartmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center text-xs text-muted">
          Loading...
        </div>
      }
    >
      <PermissionGate moduleKey="hrm_employees">
        <DepartmentsContent />
      </PermissionGate>
    </Suspense>
  );
}
