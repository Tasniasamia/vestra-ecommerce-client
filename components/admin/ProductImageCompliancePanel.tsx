"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wand2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  useApproveInspection,
  useInspectProductImage,
  useRejectInspection,
  useRequestImageCorrection,
} from "@/hooks/api/use-image-compliance";
import { getApiErrorMessage } from "@/lib/api/client";
import type { ImageInspectionRecord, InspectionStatus } from "@/lib/api/types";

interface ProductImageCompliancePanelProps {
  inspection: ImageInspectionRecord | null;
  analyzing?: boolean;
  imageUrl?: string;
  mediaId?: number | null;
  productType: string;
  categoryId?: number | null;
  productId?: number | null;
  imageRole?: "thumbnail" | "gallery";
  onInspectionChange: (next: ImageInspectionRecord) => void;
  onApplyApprovedImage: (mediaId: number | null, imageUrl: string) => void;
}

const STATUS_META: Record<
  InspectionStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "bg-slate-100 text-slate-700 border-slate-200" },
  analyzing: { label: "Analyzing", className: "bg-sky-50 text-sky-800 border-sky-200" },
  approved: { label: "Approved", className: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  rejected: { label: "Rejected", className: "bg-rose-50 text-rose-800 border-rose-200" },
  manual_review: {
    label: "Manual Review",
    className: "bg-amber-50 text-amber-900 border-amber-200",
  },
  correction_in_progress: {
    label: "Correction in Progress",
    className: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  corrected_awaiting_approval: {
    label: "Corrected, Awaiting Approval",
    className: "bg-violet-50 text-violet-900 border-violet-200",
  },
};

export function ProductImageCompliancePanel({
  inspection,
  analyzing = false,
  imageUrl,
  mediaId,
  productType,
  categoryId,
  productId,
  imageRole = "thumbnail",
  onInspectionChange,
  onApplyApprovedImage,
}: ProductImageCompliancePanelProps) {
  const [customNote, setCustomNote] = useState("");
  const inspectMutation = useInspectProductImage();
  const correctMutation = useRequestImageCorrection();
  const approveMutation = useApproveInspection();
  const rejectMutation = useRejectInspection();

  const isInspecting = analyzing || inspectMutation.isPending;
  const isCorrecting = correctMutation.isPending;
  const latestCorrection = inspection?.corrections?.[0] ?? null;

  const handleInspect = () => {
    if (!imageUrl && !mediaId) {
      toast.error("Upload an image first before running AI inspection.");
      return;
    }
    inspectMutation.mutate(
      {
        media_id: mediaId ?? null,
        image_url: imageUrl,
        product_type: productType,
        category_id: categoryId ?? null,
        product_id: productId ?? null,
        image_role: imageRole,
      },
      {
        onSuccess: (res) => {
          onInspectionChange(res);
          if (res.status === "approved") toast.success(res.message);
          else if (res.status === "manual_review") toast.info(res.message);
          else toast.warning(res.message);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleCorrect = () => {
    if (!inspection) return;
    correctMutation.mutate(
      { inspectionId: inspection.id, customNote: customNote.trim() || undefined },
      {
        onSuccess: ({ inspection: updated }) => {
          onInspectionChange(updated);
          toast.success("AI corrected image generated & re-inspected. Compare and approve below.");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleApproveCorrected = () => {
    if (!inspection || !latestCorrection || latestCorrection.status !== "completed") return;
    approveMutation.mutate(
      { inspectionId: inspection.id, correctionId: latestCorrection.id },
      {
        onSuccess: (updated) => {
          onInspectionChange(updated);
          onApplyApprovedImage(
            latestCorrection.corrected_media_id,
            latestCorrection.corrected_image_url,
          );
          toast.success("Corrected image approved and applied (original preserved in history).");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleOverrideOriginal = () => {
    if (!inspection) return;
    approveMutation.mutate(
      {
        inspectionId: inspection.id,
        override: true,
        note: "Approved by admin override.",
      },
      {
        onSuccess: (updated) => {
          onInspectionChange(updated);
          toast.success("Original image approved via Admin Override.");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  const handleReject = () => {
    if (!inspection) return;
    rejectMutation.mutate(
      { inspectionId: inspection.id, note: "Rejected by admin after review." },
      {
        onSuccess: (updated) => {
          onInspectionChange(updated);
          toast.info("Image marked as Rejected.");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  if (!imageUrl && !inspection) return null;

  const displayStatus: InspectionStatus = isInspecting
    ? "analyzing"
    : isCorrecting
      ? "correction_in_progress"
      : inspection?.status ?? "pending";
  const badge = STATUS_META[displayStatus];

  return (
    <div className="space-y-3 rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] p-3.5 text-xs">
      {/* Top Status Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
          >
            {isInspecting || isCorrecting ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : displayStatus === "approved" ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : displayStatus === "rejected" ? (
              <ShieldAlert className="h-3 w-3" />
            ) : (
              <AlertTriangle className="h-3 w-3" />
            )}
            {badge.label}
          </span>
          {inspection?.standard_name && (
            <span className="text-[11px] text-[#56616A]">
              {inspection.standard_name} (v{inspection.standard_version})
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleInspect}
          disabled={isInspecting || isCorrecting}
          className="inline-flex items-center gap-1 rounded-lg border border-[#DCE3E8] bg-white px-2.5 py-1 text-[11px] font-medium text-[#18222D] hover:bg-[#EEF2F5] disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 ${isInspecting ? "animate-spin" : ""}`} />
          {inspection ? "Re-Inspect" : "Run AI Inspection"}
        </button>
      </div>

      {/* Inspection Details */}
      {inspection && (
        <>
          <p className="text-[#18222D]">{inspection.message}</p>

          <div className="flex flex-wrap gap-2 text-[11px] text-[#56616A]">
            <span>Provider: {inspection.provider}</span>
            {inspection.model && inspection.model !== "none" && (
              <span>Model: {inspection.model}</span>
            )}
            <span>Detected: {inspection.detected_product_type}</span>
            <span>Confidence: {Math.round((inspection.confidence || 0) * 100)}%</span>
          </div>

          {/* Failed Rules */}
          {inspection.failed_rules.length > 0 && (
            <div className="space-y-1 rounded-lg border border-rose-200 bg-rose-50/70 p-2.5">
              <p className="font-semibold text-rose-900">Failed Requirements:</p>
              <ul className="list-disc space-y-0.5 pl-4 text-rose-800">
                {inspection.failed_rules.map((f, idx) => (
                  <li key={idx}>
                    <span className="font-medium uppercase">[{f.severity}]</span> {f.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Suggestions */}
          {inspection.suggestions.length > 0 && (
            <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
              <p className="font-semibold text-amber-900">Suggestions:</p>
              <ul className="list-disc space-y-0.5 pl-4 text-amber-900">
                {inspection.suggestions.map((s, idx) => (
                  <li key={idx}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {/* AI Correction Request & Admin Override Controls */}
          {inspection.status !== "approved" && (
            <div className="space-y-2 border-t border-[#E6ECF0] pt-2.5">
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Optional AI correction instruction (e.g., pure white studio background)..."
                className="w-full rounded-lg border border-[#DCE3E8] bg-white px-2.5 py-1.5 text-xs text-[#18222D]"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCorrect}
                  disabled={isCorrecting || isInspecting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#18222D] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#233142] disabled:opacity-50"
                >
                  {isCorrecting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5" />
                  )}
                  {latestCorrection ? "Regenerate AI Correction" : "Request AI Correction"}
                </button>

                <button
                  type="button"
                  onClick={handleOverrideOriginal}
                  disabled={approveMutation.isPending}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Override (Keep Original)
                </button>
              </div>
            </div>
          )}

          {/* Side-by-Side Comparison: Original vs AI Corrected */}
          {latestCorrection && latestCorrection.status === "completed" && latestCorrection.corrected_image_url && (
            <div className="space-y-2.5 rounded-xl border border-violet-200 bg-white p-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-violet-900">
                  <Sparkles className="h-3.5 w-3.5" />
                  Side-by-Side Comparison (Attempt #{latestCorrection.attempt_number})
                </span>
                {latestCorrection.reinspection_result && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      latestCorrection.reinspection_result.status === "approved"
                        ? "bg-emerald-100 text-emerald-800"
                        : latestCorrection.reinspection_result.status === "manual_review"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    2nd Check: {latestCorrection.reinspection_result.status.replace("_", " ")}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold tracking-wider text-[#56616A] uppercase">
                    Original (Preserved)
                  </p>
                  <div className="aspect-square overflow-hidden rounded-lg border border-[#DCE3E8] bg-[#F1F5F8]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={inspection.original_image_url}
                      alt="Original product upload"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-semibold tracking-wider text-violet-800 uppercase">
                    AI Corrected
                  </p>
                  <div className="aspect-square overflow-hidden rounded-lg border border-violet-300 bg-[#F8FAFB]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={latestCorrection.corrected_image_url}
                      alt="AI corrected product"
                      className="h-full w-full object-contain"
                    />
                  </div>
                </div>
              </div>

              {latestCorrection.reinspection_result && (
                <p className="text-[11px] text-[#56616A]">
                  <strong>2nd Inspection:</strong> {latestCorrection.reinspection_result.message}
                </p>
              )}

              {inspection.status === "corrected_awaiting_approval" && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleApproveCorrected}
                    disabled={approveMutation.isPending}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve & Use Corrected Image
                  </button>
                  <button
                    type="button"
                    onClick={handleReject}
                    disabled={rejectMutation.isPending}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
