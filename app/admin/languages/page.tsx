"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";
import {
  useCreateLanguage,
  useDeleteLanguage,
  useLanguages,
  useSetDefaultLanguage,
  useUpdateLanguage,
} from "@/hooks/api/use-i18n";
import { getApiErrorMessage } from "@/lib/api/client";

function AdminLanguagesPageContent() {
  const { data: languages = [], isLoading } = useLanguages(false);

  const createLang = useCreateLanguage();
  const updateLang = useUpdateLanguage();
  const setDefaultLang = useSetDefaultLanguage();
  const deleteLang = useDeleteLanguage();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [flag, setFlag] = useState("");
  const [rtl, setRtl] = useState(false);

  const handleCreateLanguage = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      toast.error("Language name and code are required.");
      return;
    }

    createLang.mutate(
      {
        name: name.trim(),
        code: code.trim().toLowerCase(),
        flag: flag.trim().toUpperCase(),
        rtl,
        is_active: true,
      },
      {
        onSuccess: () => {
          toast.success(`Language '${name.trim()}' added.`);
          setName("");
          setCode("");
          setFlag("");
          setRtl(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  return (
    <div className="space-y-6">
      {/* Add Language Card */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold text-ink">Languages</h1>
            <p className="mt-1 text-xs text-muted">
              Add or manage active languages. Every active language automatically appears in
              localized forms (FAQs, products) and the storefront language switcher.
            </p>
          </div>
          <Link
            href="/admin/translations"
            className="inline-flex items-center gap-1.5 rounded-md border border-ink/15 bg-nav px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-bg"
          >
            Manage UI Translations <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <form
          onSubmit={handleCreateLanguage}
          className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
        >
          <div>
            <label className={authLabelClass}>Language Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Arabic / العربية"
              className={getAuthInputClass()}
            />
          </div>
          <div>
            <label className={authLabelClass}>Code</label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="ar"
              className={getAuthInputClass()}
            />
          </div>
          <div>
            <label className={authLabelClass}>Flag Code (Optional)</label>
            <input
              type="text"
              value={flag}
              onChange={(e) => setFlag(e.target.value)}
              placeholder="SA"
              className={getAuthInputClass()}
            />
          </div>
          <label className="flex h-[42px] cursor-pointer items-center gap-2 rounded-md border border-ink/15 bg-nav/60 px-3 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={rtl}
              onChange={(e) => setRtl(e.target.checked)}
              className="size-4 accent-ink"
            />
            Right-to-Left (RTL)
          </label>
          <button
            type="submit"
            disabled={createLang.isPending}
            className="btn-primary inline-flex h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-md bg-ink px-4 text-sm font-medium text-white disabled:opacity-60"
          >
            <Plus className="size-4" />
            {createLang.isPending ? "Adding..." : "Add Language"}
          </button>
        </form>
      </div>

      {/* Languages Table */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <h2 className="mb-4 text-base font-semibold text-ink">
          Configured Languages ({languages.length})
        </h2>

        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Language</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Direction</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Default</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs text-muted">
                    Loading languages...
                  </td>
                </tr>
              ) : (
                languages.map((lang) => (
                  <tr key={lang.id} className="hover:bg-nav/40">
                    <td className="px-4 py-3 font-medium text-ink">{lang.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-muted uppercase">{lang.code}</td>
                    <td className="px-4 py-3 text-xs text-muted">{lang.rtl ? "RTL" : "LTR"}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={lang.is_default || updateLang.isPending}
                        onClick={() =>
                          updateLang.mutate(
                            { id: lang.id, payload: { is_active: !lang.is_active } },
                            {
                              onSuccess: () => toast.success(`Updated ${lang.name} status.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium disabled:cursor-not-allowed disabled:opacity-60 ${
                          lang.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {lang.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {lang.is_default ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-medium text-white">
                          <Check className="size-3" /> Default
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={setDefaultLang.isPending}
                          onClick={() =>
                            setDefaultLang.mutate(lang.id, {
                              onSuccess: () => toast.success(`${lang.name} is now default.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            })
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-ink/15 bg-nav px-2.5 py-0.5 text-[11px] font-medium text-ink hover:bg-bg"
                        >
                          <Star className="size-3" /> Set Default
                        </button>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={lang.is_default || deleteLang.isPending}
                        onClick={() => {
                          if (window.confirm(`Delete language ${lang.name}?`)) {
                            deleteLang.mutate(lang.id, {
                              onSuccess: () => toast.success(`${lang.name} deleted.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            });
                          }
                        }}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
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


export default function AdminLanguagesPage() {
  return (
    <PermissionGate moduleKey="site_settings">
      <AdminLanguagesPageContent />
    </PermissionGate>
  );
}
