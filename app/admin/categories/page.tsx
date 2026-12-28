"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { Suspense, useState, type FormEvent } from "react";
import { Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";
import { LocalizedInput } from "@/components/form/LocalizedInput";
import { ImageUploader, type DeferredImageValue } from "@/components/media/ImageUploader";
import { deleteMediaFile, uploadMediaFile } from "@/hooks/api/use-media";
import { isPendingImage, revokePendingImage } from "@/lib/media/deferred";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useToggleCategoryStatus,
  useUpdateCategory,
} from "@/hooks/api/use-catalog";
import { useLanguages } from "@/hooks/api/use-i18n";
import { getApiErrorMessage } from "@/lib/api/client";
import { SearchFilterBar } from "@/components/common/filters/search-filter-bar";
import { useUrlParams } from "@/components/common/filters/use-url-params";
import type { CategoryRecord, EntityStatus, LocalizedString } from "@/lib/api/types";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function AdminCategoriesContent() {
  const { localize } = usePreferences();
  const { data: activeLanguages = [] } = useLanguages(true);
  const { listQuery } = useUrlParams();
  const { data: categories = [], isLoading } = useCategories(true, listQuery.search ?? "");

  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const toggleStatus = useToggleCategoryStatus();
  const deleteCategory = useDeleteCategory();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [slug, setSlug] = useState("");
  const [name, setName] = useState<LocalizedString>({});
  const [title, setTitle] = useState<LocalizedString>({});
  const [description, setDescription] = useState<LocalizedString>({});
  const [imageItem, setImageItem] = useState<DeferredImageValue>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<EntityStatus>("enable");
  const [sortOrder, setSortOrder] = useState("0");

  const resetForm = () => {
    setEditingId(null);
    setSlug("");
    setName({});
    setTitle({});
    setDescription({});
    revokePendingImage(imageItem);
    setImageItem(null);
    setStatus("enable");
    setSortOrder("0");
  };

  const handleEdit = (cat: CategoryRecord) => {
    setEditingId(cat.id);
    setSlug(cat.slug);
    setName(cat.name ?? {});
    setTitle(cat.title ?? {});
    setDescription(cat.description ?? {});
    revokePendingImage(imageItem);
    setImageItem(cat.image_url ? { id: cat.image_id ?? 0, url: cat.image_url } : null);
    setStatus(cat.status);
    setSortOrder(String(cat.sort_order ?? 0));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const resolvedSlug = slug.trim() || slugify(name.en ?? Object.values(name)[0] ?? "");
    if (!resolvedSlug || !Object.values(name).some((v) => v.trim())) {
      toast.error("Category name and slug are required.");
      return;
    }

    setSaving(true);
    const uploadedIds: number[] = [];
    try {
      let image_url = "";
      let image_id: number | null = null;

      if (imageItem && isPendingImage(imageItem) && imageItem.file) {
        const uploaded = await uploadMediaFile({
          file: imageItem.file,
          modelName: "category",
          folder: "vestra/categories",
        });
        uploadedIds.push(uploaded.id);
        revokePendingImage(imageItem);
        image_url = uploaded.secure_url;
        image_id = uploaded.id;
        setImageItem({ id: uploaded.id, url: uploaded.secure_url });
      } else if (imageItem?.url && !imageItem.url.startsWith("blob:")) {
        image_url = imageItem.url;
        image_id = imageItem.id > 0 ? imageItem.id : null;
      }

      const payload = {
        slug: resolvedSlug,
        name,
        title,
        description,
        image_url,
        image_id,
        status,
        sort_order: Number(sortOrder) || 0,
      };

      if (editingId) {
        await updateCategory.mutateAsync({ id: editingId, payload });
        toast.success("Category updated.");
      } else {
        await createCategory.mutateAsync(payload);
        toast.success("Category created.");
      }
      resetForm();
    } catch (err) {
      await Promise.allSettled(uploadedIds.map((id) => deleteMediaFile(id)));
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const busy = createCategory.isPending || updateCategory.isPending || saving;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-ink">
              {editingId ? "Edit Category" : "Category Management"}
            </h1>
            <p className="mt-1 text-xs text-muted">
              Enabled categories appear dynamically in &ldquo;Shop by Category&rdquo; with live
              product counts calculated from PostgreSQL.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-nav px-3 py-1.5 text-xs font-medium text-ink"
            >
              <X className="size-3.5" /> Cancel
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[160px_1fr]">
            <div>
              <p className={authLabelClass}>Category Image</p>
              <ImageUploader
                deferred
                value={imageItem}
                onChange={(v) => setImageItem(v as DeferredImageValue)}
                modelName="category"
                folder="vestra/categories"
                aspect="1/1"
                size="sm"
                onRemove={() => {
                  revokePendingImage(imageItem);
                  setImageItem(null);
                }}
              />
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className={authLabelClass}>Slug</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    placeholder="hoodies"
                    className={getAuthInputClass()}
                  />
                </div>
                <div>
                  <label className={authLabelClass}>Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EntityStatus)}
                    className={getAuthInputClass()}
                  >
                    <option value="enable">Enable</option>
                    <option value="disable">Disable</option>
                  </select>
                </div>
                <div>
                  <label className={authLabelClass}>Sort Order</label>
                  <input
                    type="number"
                    min={0}
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value)}
                    className={getAuthInputClass()}
                  />
                </div>
              </div>

              <LocalizedInput
                label="Category Name"
                languages={activeLanguages}
                value={name}
                onChange={(next) => {
                  setName(next);
                  if (!editingId && !slug && next.en) setSlug(slugify(next.en));
                }}
                placeholder="Hoodies"
              />

              <LocalizedInput
                label="Category Title"
                languages={activeLanguages}
                value={title}
                onChange={setTitle}
                placeholder="Heavyweight Cotton Fleece"
              />

              <LocalizedInput
                label="Description"
                languages={activeLanguages}
                value={description}
                onChange={setDescription}
                multiline
                rows={2}
                placeholder="460 gsm combed organic cotton fleece..."
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            <Plus className="size-4" />
            {busy ? "Saving..." : editingId ? "Update Category" : "Create Category"}
          </button>
        </form>
      </div>

      {/* Categories Table */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">All Categories ({categories.length})</h2>
          <div className="min-w-[260px] flex-1">
            <SearchFilterBar placeholder="Search categories..." className="border-0 p-0 shadow-none" />
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Live Products</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted">
                    Loading categories...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted">
                    No categories yet.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-nav/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {cat.image_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={cat.image_url}
                            alt={localize(cat.name)}
                            className="size-10 rounded-md border border-ink/10 object-cover bg-nav"
                          />
                        ) : (
                          <div className="flex size-10 items-center justify-center rounded-md bg-nav text-xs font-semibold text-ink uppercase">
                            {cat.slug.slice(0, 2)}
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-ink">{localize(cat.name)}</p>
                          <p className="text-xs text-muted">{localize(cat.title) || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted">{cat.slug}</td>
                    <td className="px-4 py-3 text-xs font-medium text-ink tabular-nums">
                      {cat.product_count} enabled
                      {cat.total_product_count !== undefined &&
                        cat.total_product_count !== cat.product_count && (
                          <span className="text-muted"> / {cat.total_product_count} total</span>
                        )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          toggleStatus.mutate(
                            { id: cat.id, status: cat.status === "enable" ? "disable" : "enable" },
                            {
                              onSuccess: () => toast.success("Category status updated."),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                          cat.status === "enable"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {cat.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(cat)}
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-nav text-ink hover:bg-bg"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete category ${localize(cat.name)}?`)) {
                              deleteCategory.mutate(cat.id, {
                                onSuccess: () => toast.success("Category deleted."),
                                onError: (err) => toast.error(getApiErrorMessage(err)),
                              });
                            }
                          }}
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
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

function AdminCategoriesFallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Loader2 className="size-5 animate-spin text-muted" />
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <PermissionGate moduleKey="categories">
      <Suspense fallback={<AdminCategoriesFallback />}>
        <AdminCategoriesContent />
      </Suspense>
    </PermissionGate>
  );
}
