"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";
import { LocalizedInput } from "@/components/form/LocalizedInput";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import {
  useCreateFaq,
  useDeleteFaq,
  useFaqs,
  useLanguages,
  useUpdateFaq,
} from "@/hooks/api/use-i18n";
import { getApiErrorMessage } from "@/lib/api/client";
import { SearchFilterBar } from "@/components/common/filters/search-filter-bar";
import { useUrlParams } from "@/components/common/filters/use-url-params";
import type { FaqRecord, LocalizedString } from "@/lib/api/types";

export default function AdminFaqsPage() {
  const { localize } = usePreferences();
  const { data: activeLanguages = [] } = useLanguages(true);

  const { update, listQuery } = useUrlParams();
  const page = listQuery.page;

  const { data, isLoading } = useFaqs({
    page,
    limit: 10,
    ...(listQuery.search ? { search: listQuery.search } : {}),
  });

  const createFaq = useCreateFaq();
  const updateFaq = useUpdateFaq();
  const deleteFaq = useDeleteFaq();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [question, setQuestion] = useState<LocalizedString>({});
  const [answer, setAnswer] = useState<LocalizedString>({});
  const [category, setCategory] = useState("general");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const faqs = data?.faqs ?? [];
  const pagination = data?.pagination;

  const resetForm = () => {
    setEditingId(null);
    setQuestion({});
    setAnswer({});
    setCategory("general");
    setSortOrder("0");
    setIsActive(true);
  };

  const handleEdit = (faq: FaqRecord) => {
    setEditingId(faq.id);
    setQuestion(faq.question ?? {});
    setAnswer(faq.answer ?? {});
    setCategory(faq.category || "general");
    setSortOrder(String(faq.sort_order ?? 0));
    setIsActive(faq.is_active);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const hasQuestion = Object.values(question).some((v) => v.trim().length > 0);
    const hasAnswer = Object.values(answer).some((v) => v.trim().length > 0);

    if (!hasQuestion || !hasAnswer) {
      toast.error("Please enter both Question and Answer in at least one language.");
      return;
    }

    const payload = {
      question,
      answer,
      category: category.trim() || "general",
      sort_order: Number(sortOrder) || 0,
      is_active: isActive,
    };

    if (editingId) {
      updateFaq.mutate(
        { id: editingId, payload },
        {
          onSuccess: () => {
            toast.success("FAQ updated successfully.");
            resetForm();
          },
          onError: (err) => toast.error(getApiErrorMessage(err)),
        },
      );
    } else {
      createFaq.mutate(payload, {
        onSuccess: () => {
          toast.success("FAQ created successfully.");
          resetForm();
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      });
    }
  };

  const busy = createFaq.isPending || updateFaq.isPending;

  return (
    <div className="space-y-6">
      {/* Create / Edit Localized FAQ Form */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-ink">
              {editingId ? "Edit Localized FAQ" : "Add Localized FAQ"}
            </h1>
            <p className="mt-1 text-xs text-muted">
              Enter questions &amp; answers in each active language. The storefront automatically
              displays the version matching the visitor&apos;s selected language.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-nav px-3 py-1.5 text-xs font-medium text-ink hover:bg-bg"
            >
              <X className="size-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <LocalizedInput
            label="Question"
            languages={activeLanguages}
            value={question}
            onChange={setQuestion}
            placeholder="How fast is shipping and dispatch?"
          />

          <LocalizedInput
            label="Answer"
            languages={activeLanguages}
            value={answer}
            onChange={setAnswer}
            multiline
            rows={3}
            placeholder="In-stock orders dispatch within 24 hours..."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={authLabelClass}>Category / Tag</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Sizing, Delivery, Returns..."
                className={getAuthInputClass()}
              />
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

            <div className="flex items-end">
              <label className="flex h-[42px] w-full cursor-pointer items-center gap-2 rounded-md border border-ink/15 bg-nav/60 px-3 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="size-4 accent-ink"
                />
                Visible on storefront
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            <Plus className="size-4" />
            {busy ? "Saving..." : editingId ? "Update FAQ" : "Create FAQ"}
          </button>
        </form>
      </div>

      {/* FAQs Table */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">
            All FAQs ({pagination?.total ?? 0})
          </h2>
          <div className="min-w-[260px] flex-1">
            <SearchFilterBar placeholder="Search FAQs..." className="border-0 p-0 shadow-none" />
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Question (Active Lang)</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Languages</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted">
                    Loading FAQs...
                  </td>
                </tr>
              ) : faqs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-muted">
                    No FAQs created yet. Add one above to replace the storefront defaults.
                  </td>
                </tr>
              ) : (
                faqs.map((faq) => (
                  <tr key={faq.id} className="hover:bg-nav/40">
                    <td className="max-w-md px-4 py-3">
                      <p className="font-medium text-ink">{localize(faq.question)}</p>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                        {localize(faq.answer)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-nav px-2.5 py-0.5 text-[11px] font-medium text-ink capitalize">
                        {faq.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted uppercase">
                      {Object.keys(faq.question).filter((k) => faq.question[k]?.trim()).join(", ")}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateFaq.mutate(
                            { id: faq.id, payload: { is_active: !faq.is_active } },
                            {
                              onSuccess: () => toast.success("FAQ status updated."),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          faq.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {faq.is_active ? "Active" : "Hidden"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(faq)}
                          title="Edit FAQ"
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-nav text-ink hover:bg-bg"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={deleteFaq.isPending}
                          onClick={() => {
                            if (window.confirm("Delete this FAQ?")) {
                              deleteFaq.mutate(faq.id, {
                                onSuccess: () => toast.success("FAQ deleted."),
                                onError: (err) => toast.error(getApiErrorMessage(err)),
                              });
                            }
                          }}
                          title="Delete FAQ"
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50"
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

        {pagination && pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between text-xs text-muted">
            <span>
              Page {pagination.page} of {pagination.totalPages}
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
    </div>
  );
}
