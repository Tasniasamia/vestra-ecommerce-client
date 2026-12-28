"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { useState, type FormEvent } from "react";
import { Search, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";
import { LocalizedInput } from "@/components/form/LocalizedInput";
import {
  useDeleteTranslation,
  useLanguages,
  useTranslationsList,
  useUpsertTranslation,
} from "@/hooks/api/use-i18n";
import { getApiErrorMessage } from "@/lib/api/client";
import type { LocalizedString } from "@/lib/api/types";

function AdminTranslationsPageContent() {
  const { data: activeLanguages = [] } = useLanguages(true);
  const { data: translations = [], isLoading } = useTranslationsList();
  const upsertTranslation = useUpsertTranslation();
  const deleteTranslation = useDeleteTranslation();

  const [search, setSearch] = useState("");
  const [transKey, setTransKey] = useState("");
  const [transValues, setTransValues] = useState<LocalizedString>({});
  const [isEditingKey, setIsEditingKey] = useState(false);

  const filtered = translations.filter((tr) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    if (tr.key.toLowerCase().includes(q)) return true;
    return Object.values(tr.values).some((v) => v.toLowerCase().includes(q));
  });

  const resetForm = () => {
    setTransKey("");
    setTransValues({});
    setIsEditingKey(false);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!transKey.trim()) {
      toast.error("Translation key is required.");
      return;
    }

    upsertTranslation.mutate(
      { key: transKey.trim(), values: transValues },
      {
        onSuccess: () => {
          toast.success(`Translation '${transKey.trim()}' saved.`);
          resetForm();
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <div className="space-y-6">
      {/* Add / Edit Translation Card */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-ink">
              {isEditingKey ? `Edit Translation: ${transKey}` : "UI Translations"}
            </h1>
            <p className="mt-1 text-xs text-muted">
              Manage storefront UI text translations across all active languages. Used live via{" "}
              <code className="rounded bg-nav px-1.5 py-0.5 text-ink">useT()</code>.
            </p>
          </div>
          {isEditingKey && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-nav px-3 py-1.5 text-xs font-medium text-ink hover:bg-bg"
            >
              <X className="size-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="max-w-sm">
            <label className={authLabelClass}>Translation Key (English label)</label>
            <input
              type="text"
              value={transKey}
              disabled={isEditingKey}
              onChange={(e) => setTransKey(e.target.value)}
              placeholder="e.g. Collections"
              className={getAuthInputClass()}
            />
          </div>

          <LocalizedInput
            label="Translated Value"
            languages={activeLanguages}
            value={transValues}
            onChange={setTransValues}
            placeholder="Collections"
          />

          <button
            type="submit"
            disabled={upsertTranslation.isPending}
            className="btn-primary cursor-pointer rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {upsertTranslation.isPending ? "Saving..." : "Save Translation"}
          </button>
        </form>
      </div>

      {/* Translations Table */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">
            All Translations ({filtered.length})
          </h2>
          <div className="relative min-w-[220px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search keys or values..."
              className="w-full rounded-md border border-ink/15 bg-nav/60 py-2 pr-3 pl-9 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Key</th>
                {activeLanguages.map((l) => (
                  <th key={l.code} className="px-4 py-3">
                    {l.name} ({l.code})
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={activeLanguages.length + 2}
                    className="px-4 py-8 text-center text-xs text-muted"
                  >
                    Loading translations...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeLanguages.length + 2}
                    className="px-4 py-8 text-center text-xs text-muted"
                  >
                    No translations found.
                  </td>
                </tr>
              ) : (
                filtered.map((tr) => (
                  <tr key={tr.id} className="hover:bg-nav/40">
                    <td className="px-4 py-2.5 font-medium text-ink">{tr.key}</td>
                    {activeLanguages.map((l) => (
                      <td key={l.code} className="px-4 py-2.5 text-xs text-muted">
                        {tr.values[l.code] || "—"}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setTransKey(tr.key);
                            setTransValues(tr.values);
                            setIsEditingKey(true);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="cursor-pointer rounded-md border border-ink/15 bg-nav px-2.5 py-1 text-xs font-medium text-ink hover:bg-bg"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete translation '${tr.key}'?`)) {
                              deleteTranslation.mutate(tr.key, {
                                onSuccess: () => toast.success(`Deleted '${tr.key}'.`),
                                onError: (err) => toast.error(getApiErrorMessage(err)),
                              });
                            }
                          }}
                          className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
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


export default function AdminTranslationsPage() {
  return (
    <PermissionGate moduleKey="site_settings">
      <AdminTranslationsPageContent />
    </PermissionGate>
  );
}
