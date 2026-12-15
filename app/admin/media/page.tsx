"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ImagePreviewButton } from "@/components/media/ImagePreviewModal";
import { ImageUploader } from "@/components/media/ImageUploader";
import { useDeleteMedia, useMediaList } from "@/hooks/api/use-media";
import { getApiErrorMessage } from "@/lib/api/client";
import type { MediaType } from "@/lib/api/types";

export default function AdminMediaPage() {
  const [typeFilter, setTypeFilter] = useState<MediaType | "">("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useMediaList({
    page,
    limit: 12,
    ...(typeFilter ? { type: typeFilter } : {}),
  });
  const deleteMediaMutation = useDeleteMedia();

  const mediaItems = data?.media ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      {/* Quick Upload Card */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <h1 className="text-xl font-semibold text-ink">Media Library</h1>
        <p className="mt-1 text-xs text-muted">
          Upload images directly to Cloudinary and manage all stored PostgreSQL media records.
        </p>

        <div className="mt-5 max-w-md">
          <ImageUploader
            modelName="product"
            folder="vestra/library"
            aspect="16/9"
            onUploadSuccess={() => toast.success("File uploaded to Cloudinary.")}
            onUploadError={(msg) => toast.error(msg)}
          />
        </div>
      </div>

      {/* Media Grid */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">
            Uploaded Assets ({pagination?.total ?? 0})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(["", "image", "video", "pdf", "file"] as const).map((t) => (
              <button
                key={t || "all"}
                type="button"
                onClick={() => {
                  setTypeFilter(t);
                  setPage(1);
                }}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  typeFilter === t ? "bg-ink text-white" : "bg-nav text-muted hover:text-ink"
                }`}
              >
                {t || "All"}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-lg bg-nav" />
            ))}
          </div>
        ) : mediaItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-ink/15 bg-nav/40 px-6 py-14 text-center text-xs text-muted">
            No media assets uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {mediaItems.map((m) => (
              <div
                key={m.id}
                className="group relative overflow-hidden rounded-lg border border-ink/10 bg-nav"
              >
                <div className="aspect-square overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={m.secure_url}
                    alt={m.original_name || m.model_name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="absolute top-2 right-2 flex gap-1">
                  <ImagePreviewButton
                    src={m.secure_url}
                    alt={m.original_name}
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-white/90 text-ink shadow-xs hover:bg-nav"
                  />
                  <button
                    type="button"
                    disabled={deleteMediaMutation.isPending}
                    onClick={() => {
                      if (window.confirm("Delete this file from Cloudinary and database?")) {
                        deleteMediaMutation.mutate(m.id, {
                          onSuccess: () => toast.success("Media deleted successfully."),
                          onError: (err) => toast.error(getApiErrorMessage(err)),
                        });
                      }
                    }}
                    title="Delete media"
                    className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-white/90 text-red-600 shadow-xs hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <div className="border-t border-border bg-white px-2.5 py-2">
                  <p className="truncate text-xs font-medium text-ink">
                    {m.original_name || m.image_id}
                  </p>
                  <p className="text-[11px] text-muted">
                    {m.model_name} · {(m.size / 1024).toFixed(0)} KB
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {pagination && pagination.totalPages > 1 && (
          <div className="mt-5 flex items-center justify-between text-xs text-muted">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} assets)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="cursor-pointer rounded-md border border-ink/15 bg-white px-3 py-1.5 font-medium text-ink disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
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
