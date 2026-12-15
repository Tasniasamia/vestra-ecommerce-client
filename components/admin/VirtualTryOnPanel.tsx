"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  User,
  Wand2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  useApproveTryOnGeneration,
  useGenerateTryOn,
  useInspectGeneratedTryOn,
  useRejectTryOnGeneration,
  useRetryTryOnGeneration,
} from "@/hooks/api/use-virtual-tryon";
import { getApiErrorMessage } from "@/lib/api/client";
import type { TryOnModelPreference, VirtualTryOnRecord } from "@/lib/api/types";

interface VirtualTryOnPanelProps {
  productId?: number | null;
  sourceMediaId?: number | null;
  sourceImageUrl: string;
  productType: string;
  categoryId?: number | null;
  currentThumbnailUrl?: string;
  onApplyGeneratedThumbnail: (mediaId: number | null, imageUrl: string) => void;
}

export function VirtualTryOnPanel({
  productId,
  sourceMediaId,
  sourceImageUrl,
  productType,
  categoryId,
  currentThumbnailUrl,
  onApplyGeneratedThumbnail,
}: VirtualTryOnPanelProps) {
  const [modelPreference, setModelPreference] = useState<TryOnModelPreference>("any");
  const [latestGeneration, setLatestGeneration] = useState<VirtualTryOnRecord | null>(null);

  const generateMutation = useGenerateTryOn();
  const inspectMutation = useInspectGeneratedTryOn();
  const approveMutation = useApproveTryOnGeneration();
  const rejectMutation = useRejectTryOnGeneration();
  const retryMutation = useRetryTryOnGeneration();

  const isGenerating = generateMutation.isPending || retryMutation.isPending;
  const isInspecting = inspectMutation.isPending;

  const handleGenerate = () => {
    if (!sourceImageUrl) {
      toast.error("Upload a product source image first before generating virtual try-on.");
      return;
    }

    generateMutation.mutate(
      {
        product_id: productId ?? null,
        source_media_id: sourceMediaId ?? null,
        source_image_url: sourceImageUrl,
        product_type: productType,
        category_id: categoryId ?? null,
        model_preference: modelPreference,
      },
      {
        onSuccess: (res) => {
          setLatestGeneration(res.generation);
          toast.success("AI model image generated successfully. Running compliance inspection...");
          // Automatically run inspection on generated image
          inspectMutation.mutate(res.generation.id, {
            onSuccess: (inspected) => {
              setLatestGeneration(inspected);
              toast.success("Generated model image inspected. Review and approve below.");
            },
            onError: (err) => toast.error(getApiErrorMessage(err)),
          });
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleInspect = () => {
    if (!latestGeneration) return;
    inspectMutation.mutate(latestGeneration.id, {
      onSuccess: (res) => {
        setLatestGeneration(res);
        toast.success("Inspection re-run complete.");
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  const handleApprove = () => {
    if (!latestGeneration || !latestGeneration.generated_image_url) return;
    approveMutation.mutate(
      { generationId: latestGeneration.id, note: "Approved by admin for product thumbnail." },
      {
        onSuccess: (res) => {
          setLatestGeneration(res);
          onApplyGeneratedThumbnail(
            res.generated_media_id,
            res.generated_image_url,
          );
          toast.success("AI generated model image approved and set as product thumbnail!");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleReject = () => {
    if (!latestGeneration) return;
    rejectMutation.mutate(
      { generationId: latestGeneration.id, note: "Rejected by admin. Original preserved." },
      {
        onSuccess: (res) => {
          setLatestGeneration(res);
          toast.info("Generated image rejected. Original product image remains unchanged.");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleRetry = () => {
    if (!latestGeneration) return;
    retryMutation.mutate(latestGeneration.id, {
      onSuccess: (res) => {
        setLatestGeneration(res.generation);
        toast.success("Retrying virtual try-on generation...");
        inspectMutation.mutate(res.generation.id, {
          onSuccess: (inspected) => setLatestGeneration(inspected),
          onError: () => {},
        });
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  if (!sourceImageUrl) {
    return (
      <div className="rounded-xl border border-dashed border-[#DCE3E8] bg-[#F8FAFB] p-4 text-center text-xs text-[#56616A]">
        <Sparkles className="mx-auto mb-1.5 h-5 w-5 text-[#9AA6B0]" />
        Upload a product thumbnail above to enable AI Virtual Try-On generation.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-[#DCE3E8] bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF1F4] pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#18222D]">AI Virtual Try-On</h3>
            <p className="text-[11px] text-[#56616A]">
              Generate a realistic human model wearing or using this {productType}.
            </p>
          </div>
        </div>

        {/* Model Preference Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#56616A]">Model:</span>
          <select
            value={modelPreference}
            onChange={(e) => setModelPreference(e.target.value as TryOnModelPreference)}
            disabled={isGenerating || isInspecting}
            className="rounded-lg border border-[#DCE3E8] bg-[#F8FAFB] px-2.5 py-1 text-xs text-[#18222D] outline-none focus:border-[#18222D]"
          >
            <option value="any">Any Model</option>
            <option value="female">Female Model</option>
            <option value="male">Male Model</option>
          </select>
        </div>
      </div>

      {/* Action / Generate Button */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={isGenerating || isInspecting}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
        >
          {isGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Wand2 className="h-4 w-4" />
          )}
          {latestGeneration ? "Generate New Variation" : "Generate Model Image"}
        </button>

        {latestGeneration && (
          <button
            type="button"
            onClick={handleInspect}
            disabled={isGenerating || isInspecting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE3E8] bg-white px-3 py-2 text-xs font-medium text-[#18222D] hover:bg-[#F8FAFB]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isInspecting ? "animate-spin" : ""}`} />
            Re-Inspect
          </button>
        )}
      </div>

      {/* Side-by-Side Comparison Preview */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Original Product Image */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold tracking-wider text-[#56616A] uppercase">
              Original Product (Preserved)
            </span>
            <span className="text-emerald-700 font-medium">Safe & Unchanged</span>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-[#DCE3E8] bg-[#F8FAFB]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={sourceImageUrl}
              alt="Original product upload"
              className="h-full w-full object-contain p-2"
            />
          </div>
        </div>

        {/* Generated Model Image */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold tracking-wider text-indigo-800 uppercase">
              Generated Model Result
            </span>
            {latestGeneration && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                  latestGeneration.status === "approved"
                    ? "bg-emerald-100 text-emerald-800"
                    : latestGeneration.status === "rejected"
                      ? "bg-rose-100 text-rose-800"
                      : latestGeneration.status === "awaiting_admin_approval"
                        ? "bg-violet-100 text-violet-800"
                        : "bg-amber-100 text-amber-800"
                }`}
              >
                {latestGeneration.status.replace(/_/g, " ")}
              </span>
            )}
          </div>

          <div className="relative aspect-[4/5] overflow-hidden rounded-xl border border-indigo-200 bg-[#F8FAFB]">
            {isGenerating ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-xs text-[#56616A]">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                <p className="font-medium text-indigo-900">Generating AI Virtual Try-On...</p>
                <p className="text-[11px] text-[#7A8792]">
                  Applying {productType} to a realistic human model using Gemini vision & image generation.
                </p>
              </div>
            ) : latestGeneration?.generated_image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={latestGeneration.generated_image_url}
                alt="AI Virtual Try-On generated model"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-xs text-[#7A8792]">
                <User className="mb-2 h-8 w-8 text-[#A8B4BD]" />
                <p>Click &quot;Generate Model Image&quot; to create the AI virtual try-on.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Generation Metadata & Approval Actions */}
      {latestGeneration && (
        <div className="space-y-3 rounded-xl border border-[#E6ECF0] bg-[#F8FAFB] p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[#56616A]">
            <span>Provider: {latestGeneration.provider}</span>
            <span>Model: {latestGeneration.model}</span>
            <span>Preference: {latestGeneration.model_preference}</span>
          </div>

          {latestGeneration.error_message && (
            <p className="rounded-lg bg-rose-50 p-2 text-rose-700">
              Error: {latestGeneration.error_message}
            </p>
          )}

          {latestGeneration.status === "awaiting_admin_approval" && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#DCE3E8]">
              <button
                type="button"
                onClick={handleApprove}
                disabled={approveMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve & Set as Thumbnail
              </button>

              <button
                type="button"
                onClick={handleRetry}
                disabled={retryMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE3E8] bg-white px-3 py-1.5 text-xs font-medium text-[#18222D] hover:bg-[#F1F5F8]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Variation
              </button>

              <button
                type="button"
                onClick={handleReject}
                disabled={rejectMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>
            </div>
          )}

          {latestGeneration.status === "approved" && (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-2.5 text-emerald-800">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                This generated model image is approved and currently active as the product thumbnail. Original product image remains safely stored in media history.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}