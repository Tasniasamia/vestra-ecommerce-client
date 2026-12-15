"use client";

import { useRef, useState, type ReactNode } from "react";
import { ImagePlus, Loader2, Replace, X } from "lucide-react";
import { useDeleteMedia, useUploadMedia } from "@/hooks/api/use-media";
import { getApiErrorMessage } from "@/lib/api/client";
import type { MediaModelName } from "@/lib/api/types";
import {
  createPendingImage,
  revokePendingImage,
  type ImageItem,
} from "@/lib/media/deferred";
import { cn } from "@/lib/utils";
import { ImagePreviewButton } from "./ImagePreviewModal";

export type GalleryImage = ImageItem;

type PendingPreview = { key: string; url: string };

export interface MultiImageUploaderProps {
  value: GalleryImage[];
  onChange: (value: GalleryImage[]) => void;
  deferred?: boolean;
  modelName?: MediaModelName;
  modelId?: string | number;
  folder?: string;
  upload?: (file: File) => Promise<GalleryImage>;
  remove?: (image: GalleryImage) => Promise<boolean>;
  deleteOnRemove?: boolean;
  maxFiles?: number;
  maxSizeMB?: number;
  accept?: string;
  disabled?: boolean;
  columns?: 2 | 3 | 4 | 5 | 6;
  aspect?: string;
  rounded?: "md" | "lg" | "xl" | "2xl";
  addLabel?: string;
  emptyIcon?: ReactNode;
  hideCounter?: boolean;
  className?: string;
  onUploaded?: (images: GalleryImage[]) => void;
  onRemoved?: (image: GalleryImage) => void;
  onReplaced?: (oldImage: GalleryImage, newImage: GalleryImage) => void;
  error?: string;
}

const colsMap = {
  2: "grid-cols-2",
  3: "grid-cols-2 sm:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 md:grid-cols-5",
  6: "grid-cols-3 sm:grid-cols-4 md:grid-cols-6",
} as const;

const roundedMap = {
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
} as const;

export function MultiImageUploader({
  value,
  onChange,
  deferred = false,
  modelName,
  modelId,
  folder,
  upload,
  remove,
  deleteOnRemove = true,
  maxFiles = 10,
  maxSizeMB = 5,
  accept,
  disabled = false,
  columns = 4,
  aspect = "1/1",
  rounded = "lg",
  addLabel = "Add images",
  emptyIcon,
  hideCounter = false,
  className,
  onUploaded,
  onRemoved,
  onReplaced,
  error: externalError,
}: MultiImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetIdRef = useRef<number | null>(null);

  const uploadMutation = useUploadMedia();
  const deleteMutation = useDeleteMedia();

  const [uploading, setUploading] = useState<PendingPreview[]>([]);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [replacingId, setReplacingId] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const uploadingCount = uploading.length;
  const busy = uploadingCount > 0 || removingId !== null || replacingId !== null;
  const roundedCls = roundedMap[rounded];
  const showError = localError || externalError || null;

  const defaultUpload = async (file: File): Promise<GalleryImage> => {
    if (!modelName) throw new Error("modelName or custom upload is required");
    const media = await uploadMutation.mutateAsync({
      file,
      modelName,
      modelId,
      folder,
    });
    return { id: media.id, url: media.secure_url };
  };

  const defaultRemove = async (img: GalleryImage): Promise<boolean> => {
    await deleteMutation.mutateAsync(img.id);
    return true;
  };

  const validateFile = (file: File): string | null => {
    if (!file.type.startsWith("image/")) return `${file.name}: only image files are allowed`;
    if (file.size > maxSizeMB * 1024 * 1024) {
      return `${file.name}: larger than ${maxSizeMB} MB`;
    }
    return null;
  };

  const uploadOne = async (file: File): Promise<GalleryImage | null> => {
    try {
      return await (upload ?? defaultUpload)(file);
    } catch (err) {
      setLocalError(`${file.name}: ${getApiErrorMessage(err, "Upload failed")}`);
      return null;
    }
  };

  const handleFiles = async (fileList: FileList) => {
    setLocalError(null);
    const slotsLeft = maxFiles - value.length;
    if (slotsLeft <= 0) {
      setLocalError(`You can upload at most ${maxFiles} images.`);
      return;
    }

    const files = Array.from(fileList).slice(0, slotsLeft);
    const valid: File[] = [];
    for (const file of files) {
      const err = validateFile(file);
      if (err) {
        setLocalError(err);
      } else {
        valid.push(file);
      }
    }
    if (valid.length === 0) return;

    if (deferred) {
      onChange([...value, ...valid.map(createPendingImage)]);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    const pending: PendingPreview[] = valid.map((f, i) => ({
      key: `${Date.now()}-${i}`,
      url: URL.createObjectURL(f),
    }));
    setUploading(pending);

    try {
      const results = await Promise.all(valid.map(uploadOne));
      const uploaded = results.filter((r): r is GalleryImage => r !== null);
      if (uploaded.length > 0) {
        onChange([...value, ...uploaded]);
        onUploaded?.(uploaded);
      }
    } finally {
      pending.forEach((p) => URL.revokeObjectURL(p.url));
      setUploading([]);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const removeOne = async (img: GalleryImage) => {
    setLocalError(null);
    if (deferred) {
      revokePendingImage(img);
      onChange(value.filter((v) => v.id !== img.id));
      onRemoved?.(img);
      return;
    }

    setRemovingId(img.id);
    try {
      if (deleteOnRemove && img.id > 0) {
        const ok = await (remove ?? defaultRemove)(img);
        if (!ok) return;
      }
      onChange(value.filter((v) => v.id !== img.id));
      onRemoved?.(img);
    } catch (err) {
      setLocalError(getApiErrorMessage(err, "Failed to remove image."));
    } finally {
      setRemovingId(null);
    }
  };

  const replaceOne = async (oldImg: GalleryImage, file: File) => {
    setLocalError(null);
    const validationErr = validateFile(file);
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }

    if (deferred) {
      const next = createPendingImage(file);
      onChange(value.map((v) => (v.id === oldImg.id ? next : v)));
      revokePendingImage(oldImg);
      onReplaced?.(oldImg, next);
      onRemoved?.(oldImg);
      replaceTargetIdRef.current = null;
      if (replaceInputRef.current) replaceInputRef.current.value = "";
      return;
    }

    setReplacingId(oldImg.id);
    try {
      const uploaded = await uploadOne(file);
      if (!uploaded) return;

      onChange(value.map((v) => (v.id === oldImg.id ? uploaded : v)));
      onReplaced?.(oldImg, uploaded);

      if (deleteOnRemove && oldImg.id > 0) {
        await (remove ?? defaultRemove)(oldImg).catch(() => {});
      }
      onRemoved?.(oldImg);
    } finally {
      setReplacingId(null);
      replaceTargetIdRef.current = null;
      if (replaceInputRef.current) replaceInputRef.current.value = "";
    }
  };

  const openReplacePicker = (img: GalleryImage) => {
    if (disabled || busy) return;
    replaceTargetIdRef.current = img.id;
    replaceInputRef.current?.click();
  };

  const canAdd = !disabled && !busy && value.length < maxFiles;
  const tileCls = cn("relative overflow-hidden border border-ink/15 bg-nav", roundedCls);

  return (
    <div className={className}>
      <input
        ref={inputRef}
        type="file"
        multiple={maxFiles > 1}
        accept={accept ?? "image/*"}
        className="sr-only"
        disabled={!canAdd}
        onChange={(e) => {
          if (e.target.files?.length) void handleFiles(e.target.files);
        }}
      />

      <input
        ref={replaceInputRef}
        type="file"
        accept={accept ?? "image/*"}
        className="sr-only"
        disabled={disabled || busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          const targetId = replaceTargetIdRef.current;
          if (!file || targetId == null) return;
          const old = value.find((v) => v.id === targetId);
          if (old) void replaceOne(old, file);
        }}
      />

      <div className={cn("grid gap-3", colsMap[columns])}>
        {value.map((img) => (
          <div key={img.id} className={tileCls} style={{ aspectRatio: aspect }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt="" className="h-full w-full object-cover" />

            {deferred && img.file && (
              <span className="absolute bottom-1.5 left-1.5 rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-muted shadow-xs">
                New
              </span>
            )}

            {removingId === img.id || replacingId === img.id ? (
              <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                <Loader2 className="size-6 animate-spin text-ink" />
              </div>
            ) : (
              <div className="absolute top-1.5 right-1.5 flex gap-1">
                <ImagePreviewButton
                  src={img.url}
                  alt="Image preview"
                  title="View image"
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-white/90 text-ink shadow-xs hover:bg-nav"
                />
                {!disabled && (
                  <>
                    <button
                      type="button"
                      onClick={() => openReplacePicker(img)}
                      disabled={busy}
                      title="Replace image"
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-white/90 text-ink shadow-xs hover:bg-nav disabled:opacity-50"
                    >
                      <Replace className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeOne(img)}
                      disabled={busy}
                      title="Remove image"
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-white/90 text-red-600 shadow-xs hover:bg-red-50 disabled:opacity-50"
                    >
                      <X className="size-3.5" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        ))}

        {uploading.map((p) => (
          <div key={p.key} className={tileCls} style={{ aspectRatio: aspect }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-[1px]">
              <Loader2 className="size-6 animate-spin text-ink" />
            </div>
          </div>
        ))}

        {value.length + uploadingCount < maxFiles && (
          <button
            type="button"
            disabled={!canAdd}
            onClick={() => inputRef.current?.click()}
            style={{ aspectRatio: aspect }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-1.5 border-2 border-dashed border-ink/15 bg-nav/60 text-center text-xs font-medium text-muted transition-colors hover:border-ink/40 hover:bg-nav hover:text-ink disabled:pointer-events-none disabled:opacity-50",
              roundedCls,
              showError && "border-red-500 bg-red-50/40",
            )}
          >
            {emptyIcon ?? <ImagePlus className="size-5 text-ink" />}
            {addLabel}
          </button>
        )}
      </div>

      {!hideCounter && (
        <p className="mt-2 text-xs text-muted">
          {value.length}/{maxFiles} images · max {maxSizeMB} MB each
        </p>
      )}

      {showError && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {showError}
        </p>
      )}
    </div>
  );
}
