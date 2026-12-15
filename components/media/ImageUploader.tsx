"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ImagePlus, Loader2, Replace, X } from "lucide-react";
import { useDeleteMedia, useUploadMedia } from "@/hooks/api/use-media";
import { getApiErrorMessage } from "@/lib/api/client";
import type { MediaModelName, MediaRecord } from "@/lib/api/types";
import {
  createPendingImage,
  isPendingImage,
  revokePendingImage,
  type ImageItem,
} from "@/lib/media/deferred";
import { cn } from "@/lib/utils";
import { ImagePreviewButton } from "./ImagePreviewModal";

const DEFAULT_MAX_MB = 5;

export type ImageUploaderValue = MediaRecord | null;
export type DeferredImageValue = ImageItem | null;

export interface ImageUploaderProps {
  value?: ImageUploaderValue | DeferredImageValue;
  onChange?: (value: ImageUploaderValue | DeferredImageValue) => void;
  deferred?: boolean;
  onBlur?: () => void;
  modelName?: MediaModelName;
  modelId?: string | number;
  folder?: string;
  upload?: (file: File) => Promise<MediaRecord>;
  defaultPreviewUrl?: string | null;
  accept?: string;
  maxSizeMB?: number;
  disabled?: boolean;
  aspect?: string;
  size?: "sm" | "md" | "lg" | "full";
  rounded?: "md" | "lg" | "xl" | "2xl" | "full";
  showActions?: boolean;
  enableDrop?: boolean;
  id?: string;
  name?: string;
  className?: string;
  boxClassName?: string;
  error?: string;
  emptyContent?: ReactNode;
  loadingContent?: ReactNode;
  onUploadStart?: (file: File) => void;
  onUploadSuccess?: (media: MediaRecord) => void;
  onUploadError?: (message: string) => void;
  onRemove?: () => void;
  validate?: (file: File) => string | null;
  mediaId?: number | null;
}

const sizeMap = {
  sm: "max-w-[160px]",
  md: "max-w-[240px]",
  lg: "max-w-[360px]",
  full: "w-full",
} as const;

const roundedMap = {
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  full: "rounded-full",
} as const;

export function ImageUploader({
  value,
  deferred = false,
  onChange,
  onBlur,
  modelName,
  modelId,
  folder,
  upload,
  defaultPreviewUrl = null,
  accept,
  maxSizeMB = DEFAULT_MAX_MB,
  disabled = false,
  aspect = "16/9",
  size = "full",
  rounded = "lg",
  showActions = true,
  enableDrop = true,
  id: idProp,
  name,
  className,
  boxClassName,
  error: externalError,
  emptyContent,
  loadingContent,
  onUploadStart,
  onUploadSuccess,
  onUploadError,
  onRemove,
  validate,
  mediaId,
}: ImageUploaderProps) {
  const autoId = useId();
  const inputId = idProp ?? autoId;
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadMutation = useUploadMedia();
  const deleteMutation = useDeleteMedia();

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const uploading = uploadMutation.isPending || deleteMutation.isPending;
  const deferredValue = deferred ? ((value as DeferredImageValue | undefined) ?? null) : null;
  const uploadedValue = !deferred ? ((value as ImageUploaderValue | undefined) ?? null) : null;

  const resolvedMediaId = mediaId ?? uploadedValue?.id ?? null;
  const displayUrl = deferred
    ? deferredValue?.url || null
    : previewUrl || uploadedValue?.secure_url || defaultPreviewUrl || null;
  const isPending = isPendingImage(deferredValue);
  const showError = localError || externalError || null;

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearPreview = useCallback(() => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const defaultValidate = useCallback(
    (file: File): string | null => {
      if (!file.type.startsWith("image/")) return "Only image files are allowed";
      if (file.size > maxSizeMB * 1024 * 1024) {
        return `Image must be smaller than ${maxSizeMB} MB`;
      }
      return null;
    },
    [maxSizeMB],
  );

  const handleFile = async (file: File) => {
    setLocalError(null);
    const validationError = (validate ?? defaultValidate)(file);
    if (validationError) {
      setLocalError(validationError);
      onUploadError?.(validationError);
      return;
    }

    if (deferred) {
      revokePendingImage(deferredValue);
      onChange?.(createPendingImage(file));
      onBlur?.();
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (!upload && !modelName) {
      const msg = "modelName or custom upload function is required";
      setLocalError(msg);
      onUploadError?.(msg);
      return;
    }

    clearPreview();
    setPreviewUrl(URL.createObjectURL(file));
    onUploadStart?.(file);

    try {
      const media = upload
        ? await upload(file)
        : await uploadMutation.mutateAsync({
            file,
            modelName: modelName!,
            modelId,
            folder,
          });
      onChange?.(media);
      onUploadSuccess?.(media);
      clearPreview();
    } catch (err) {
      clearPreview();
      const msg = getApiErrorMessage(err, "Failed to upload image.");
      setLocalError(msg);
      onUploadError?.(msg);
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const remove = async () => {
    if (deferred) {
      revokePendingImage(deferredValue);
      setLocalError(null);
      onChange?.(null);
      onRemove?.();
      onBlur?.();
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setLocalError(null);
    try {
      if (resolvedMediaId) {
        await deleteMutation.mutateAsync(resolvedMediaId);
      }
      clearPreview();
      onChange?.(null);
      onRemove?.();
      onBlur?.();
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      setLocalError(getApiErrorMessage(err, "Failed to remove image."));
    }
  };

  const openPicker = () => {
    if (!disabled && !uploading) inputRef.current?.click();
  };

  const roundedCls = roundedMap[rounded];
  const sizeCls = sizeMap[size];

  return (
    <div className={cn(sizeCls, className)}>
      <input
        ref={inputRef}
        id={inputId}
        name={name}
        type="file"
        accept={accept ?? "image/*"}
        className="sr-only"
        disabled={disabled || uploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
        onBlur={onBlur}
        aria-invalid={Boolean(showError)}
      />

      {displayUrl ? (
        <div
          className={cn(
            "relative overflow-hidden border border-ink/15 bg-nav",
            roundedCls,
            boxClassName,
          )}
          style={{ aspectRatio: aspect }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayUrl}
            alt="Preview"
            className={cn("h-full w-full object-cover", rounded === "full" && "rounded-full")}
          />

          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-xs">
              {loadingContent ?? <Loader2 className="size-7 animate-spin text-ink" />}
            </div>
          )}

          {deferred && isPending && (
            <span className="absolute bottom-2 left-2 rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-medium text-muted shadow-xs">
              Uploads when you save
            </span>
          )}

          {showActions && !uploading && !disabled && (
            <div className="absolute top-2 right-2 flex gap-1.5">
              <ImagePreviewButton
                src={displayUrl}
                alt="Image preview"
                title="View image"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-white/90 text-ink shadow-xs transition-colors hover:bg-nav"
              />
              <button
                type="button"
                onClick={openPicker}
                title="Replace image"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-white/90 text-ink shadow-xs transition-colors hover:bg-nav"
              >
                <Replace className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void remove()}
                title="Remove image"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-red-200 bg-white/90 text-red-600 shadow-xs transition-colors hover:bg-red-50"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled || uploading}
          onClick={openPicker}
          onDragOver={(e) => {
            if (!enableDrop) return;
            e.preventDefault();
            if (!disabled && !uploading) setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (!enableDrop || disabled || uploading) return;
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          className={cn(
            "flex w-full cursor-pointer flex-col items-center justify-center gap-2.5 border-2 border-dashed border-ink/15 bg-nav/60 px-4 text-center transition-colors outline-none hover:border-ink/40 hover:bg-nav disabled:pointer-events-none disabled:opacity-50",
            roundedCls,
            dragOver && "border-ink bg-white",
            showError && "border-red-500 bg-red-50/40",
            boxClassName,
          )}
          style={{ aspectRatio: aspect }}
        >
          {uploading
            ? (loadingContent ?? (
                <>
                  <Loader2 className="size-7 animate-spin text-ink" />
                  <p className="text-xs font-medium text-muted">Uploading...</p>
                </>
              ))
            : (emptyContent ?? (
                <>
                  <div className="flex size-11 items-center justify-center rounded-full bg-ink/8 text-ink">
                    <ImagePlus className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {enableDrop ? "Click to upload or drag & drop" : "Click to upload"}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      PNG, JPG, WEBP or GIF (max {maxSizeMB} MB)
                    </p>
                  </div>
                </>
              ))}
        </button>
      )}

      {showError && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {showError}
        </p>
      )}
    </div>
  );
}
