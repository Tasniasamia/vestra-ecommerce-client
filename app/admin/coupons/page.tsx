"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";
import {
  useCoupons,
  useCreateCoupon,
  useDeleteCoupon,
  useUpdateCoupon,
} from "@/hooks/api/use-coupons";
import { getApiErrorMessage } from "@/lib/api/client";
import type { CouponDiscountType, CouponRecord } from "@/lib/api/types";

const empty = {
  code: "",
  name: "",
  discount_type: "percentage" as CouponDiscountType,
  discount_value: "10",
  min_order_amount: "0",
  max_discount: "",
  usage_limit: "",
  enable: true,
};

function AdminCouponsPageContent() {
  const { data: coupons = [], isLoading } = useCoupons(true);
  const createMut = useCreateCoupon();
  const updateMut = useUpdateCoupon();
  const deleteMut = useDeleteCoupon();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setEditingId(null);
    setForm(empty);
  };

  const onEdit = (c: CouponRecord) => {
    setEditingId(c.id);
    setForm({
      code: c.code,
      name: c.name,
      discount_type: c.discount_type,
      discount_value: String(c.discount_value),
      min_order_amount: String(c.min_order_amount ?? 0),
      max_discount: c.max_discount != null ? String(c.max_discount) : "",
      usage_limit: c.usage_limit != null ? String(c.usage_limit) : "",
      enable: c.enable,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) {
      toast.error("Coupon code is required.");
      return;
    }
    const discount_value = Number(form.discount_value);
    if (!Number.isFinite(discount_value) || discount_value <= 0) {
      toast.error("Enter a valid discount value.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        discount_type: form.discount_type,
        discount_value,
        min_order_amount: Number(form.min_order_amount) || 0,
        max_discount: form.max_discount.trim() === "" ? null : Number(form.max_discount),
        usage_limit: form.usage_limit.trim() === "" ? null : Number(form.usage_limit),
        enable: form.enable,
      };
      if (editingId) {
        await updateMut.mutateAsync({ id: editingId, payload });
        toast.success("Coupon updated.");
      } else {
        await createMut.mutateAsync(payload);
        toast.success("Coupon created.");
      }
      reset();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-ink">Coupons</h1>
            <p className="mt-1 text-sm text-muted">
              Create flat or percentage discounts for checkout.
            </p>
          </div>
          {editingId && (
            <button type="button" onClick={reset} className="text-sm text-muted underline">
              Cancel edit
            </button>
          )}
        </div>

        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={authLabelClass}>Code *</label>
            <input
              className={getAuthInputClass()}
              value={form.code}
              onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
              placeholder="SAVE10"
              required
            />
          </div>
          <div>
            <label className={authLabelClass}>Name</label>
            <input
              className={getAuthInputClass()}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Summer sale"
            />
          </div>
          <div>
            <label className={authLabelClass}>Type</label>
            <select
              className={getAuthInputClass()}
              value={form.discount_type}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  discount_type: e.target.value as CouponDiscountType,
                }))
              }
            >
              <option value="percentage">Percentage (%)</option>
              <option value="flat">Flat amount</option>
            </select>
          </div>
          <div>
            <label className={authLabelClass}>Discount value *</label>
            <input
              type="number"
              min="0"
              step="0.01"
              className={getAuthInputClass()}
              value={form.discount_value}
              onChange={(e) => setForm((p) => ({ ...p, discount_value: e.target.value }))}
              required
            />
          </div>
          <div>
            <label className={authLabelClass}>Min order amount</label>
            <input
              type="number"
              min="0"
              className={getAuthInputClass()}
              value={form.min_order_amount}
              onChange={(e) => setForm((p) => ({ ...p, min_order_amount: e.target.value }))}
            />
          </div>
          <div>
            <label className={authLabelClass}>Max discount (for %)</label>
            <input
              type="number"
              min="0"
              className={getAuthInputClass()}
              value={form.max_discount}
              onChange={(e) => setForm((p) => ({ ...p, max_discount: e.target.value }))}
              placeholder="Optional"
            />
          </div>
          <div>
            <label className={authLabelClass}>Usage limit</label>
            <input
              type="number"
              min="1"
              className={getAuthInputClass()}
              value={form.usage_limit}
              onChange={(e) => setForm((p) => ({ ...p, usage_limit: e.target.value }))}
              placeholder="Unlimited"
            />
          </div>
          <div className="flex items-end gap-2 pb-1">
            <label className="inline-flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={form.enable}
                onChange={(e) => setForm((p) => ({ ...p, enable: e.target.checked }))}
              />
              Enabled
            </label>
          </div>
          <div className="flex items-end sm:col-span-2 lg:col-span-1">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              <Plus className="size-4" />
              {editingId ? "Save coupon" : "Add coupon"}
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <h2 className="mb-4 text-base font-semibold text-ink">
          All coupons ({coupons.length})
        </h2>
        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Min order</th>
                <th className="px-4 py-3">Used</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted">
                    Loading...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted">
                    No coupons yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-nav/40">
                    <td className="px-4 py-3 font-medium text-ink">
                      {c.code}
                      {c.name ? (
                        <span className="mt-0.5 block text-[11px] font-normal text-muted">
                          {c.name}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      {c.discount_type === "percentage"
                        ? `${c.discount_value}%`
                        : c.discount_value}
                    </td>
                    <td className="px-4 py-3">{c.min_order_amount}</td>
                    <td className="px-4 py-3">
                      {c.used_count}
                      {c.usage_limit != null ? ` / ${c.usage_limit}` : ""}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          c.enable
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {c.enable ? "Enabled" : "Disabled"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(c)}
                          className="inline-flex size-8 items-center justify-center rounded-md border border-ink/15 bg-nav"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete coupon ${c.code}?`)) {
                              deleteMut.mutate(c.id, {
                                onSuccess: () => toast.success("Deleted."),
                                onError: (err) => toast.error(getApiErrorMessage(err)),
                              });
                            }
                          }}
                          className="inline-flex size-8 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function AdminCouponsPage() {
  return (
    <PermissionGate moduleKey="orders">
      <AdminCouponsPageContent />
    </PermissionGate>
  );
}
