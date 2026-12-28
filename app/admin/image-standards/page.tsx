"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { MultiImageUploader, type GalleryImage } from "@/components/media/MultiImageUploader";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useCategories } from "@/hooks/api/use-catalog";
import {
  useCreateImageStandard,
  useDeleteImageStandard,
  useImageStandards,
  useToggleImageStandard,
  useUpdateImageStandard,
} from "@/hooks/api/use-image-compliance";
import { getApiErrorMessage } from "@/lib/api/client";
import type {
  BackgroundRequirement,
  ImageStandardRecord,
  UpsertImageStandardPayload,
} from "@/lib/api/types";

const ANGLE_OPTIONS = ["front", "back", "side", "angled", "top"] as const;
const MANDATORY_RULE_OPTIONS = [
  { key: "correct_product", label: "Correct Product Type" },
  { key: "product_count", label: "Exact Product Count" },
  { key: "full_visibility", label: "Full Visibility" },
  { key: "viewing_angle", label: "Allowed Viewing Angle" },
  { key: "human_model", label: "Human Model Policy" },
  { key: "background", label: "Background Standard" },
  { key: "no_unrelated_objects", label: "No Unrelated Objects" },
  { key: "aspect_ratio", label: "Aspect Ratio" },
  { key: "resolution", label: "Minimum Resolution" },
] as const;

interface StandardFormState {
  id?: number;
  name: string;
  description: string;
  category_id: string;
  product_type: string;
  is_active: boolean;
  required_product_count: string;
  allowed_angles: string[];
  allow_human_model: boolean;
  background_requirement: BackgroundRequirement;
  require_full_visibility: boolean;
  aspect_ratio: string;
  min_width: string;
  min_height: string;
  min_confidence: string;
  allowed_objects_text: string;
  forbidden_objects_text: string;
  custom_rules_text: string;
  mandatory_rules: string[];
  reference_images: GalleryImage[];
}

const DEFAULT_FORM: StandardFormState = {
  name: "",
  description: "",
  category_id: "",
  product_type: "Shoes",
  is_active: true,
  required_product_count: "1",
  allowed_angles: ["front", "side"],
  allow_human_model: false,
  background_requirement: "clean_neutral",
  require_full_visibility: true,
  aspect_ratio: "1:1",
  min_width: "400",
  min_height: "400",
  min_confidence: "0.7",
  allowed_objects_text: "",
  forbidden_objects_text: "hanger, watermark, cluttered background, unrelated items",
  custom_rules_text: "Professional e-commerce product photography with balanced lighting.",
  mandatory_rules: [
    "correct_product",
    "product_count",
    "full_visibility",
    "human_model",
    "background",
    "no_unrelated_objects",
  ],
  reference_images: [],
};

function splitLinesOrCommas(text: string): string[] {
  return text
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function AdminImageStandardsPageContent() {
  const { localize } = usePreferences();
  const { data: standards = [], isLoading } = useImageStandards();
  const { data: categories = [] } = useCategories(true);

  const createMutation = useCreateImageStandard();
  const updateMutation = useUpdateImageStandard();
  const toggleMutation = useToggleImageStandard();
  const deleteMutation = useDeleteImageStandard();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<StandardFormState>(DEFAULT_FORM);

  const openCreate = () => {
    setForm(DEFAULT_FORM);
    setShowForm(true);
  };

  const openEdit = (s: ImageStandardRecord) => {
    setForm({
      id: s.id,
      name: s.name,
      description: s.description || "",
      category_id: s.category_id ? String(s.category_id) : "",
      product_type: s.product_type,
      is_active: s.is_active,
      required_product_count: String(s.required_product_count),
      allowed_angles: s.allowed_angles ?? ["front"],
      allow_human_model: s.allow_human_model,
      background_requirement: s.background_requirement,
      require_full_visibility: s.require_full_visibility,
      aspect_ratio: s.aspect_ratio || "1:1",
      min_width: String(s.min_width ?? 400),
      min_height: String(s.min_height ?? 400),
      min_confidence: String(s.min_confidence ?? 0.7),
      allowed_objects_text: (s.allowed_objects ?? []).join(", "),
      forbidden_objects_text: (s.forbidden_objects ?? []).join(", "),
      custom_rules_text: (s.custom_rules ?? []).join("\n"),
      mandatory_rules: s.mandatory_rules ?? [],
      reference_images: (s.reference_images ?? []).map((img, idx) => ({
        id: img.media_id || -(idx + 1),
        url: img.url,
      })),
    });
    setShowForm(true);
  };

  const toggleArrayItem = (field: "allowed_angles" | "mandatory_rules", item: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(item);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== item) : [...prev[field], item],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.product_type.trim()) {
      toast.error("Standard name and Product Type are required.");
      return;
    }

    const payload: UpsertImageStandardPayload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category_id: form.category_id ? Number(form.category_id) : null,
      product_type: form.product_type.trim(),
      is_active: form.is_active,
      required_product_count: Math.max(1, Number(form.required_product_count) || 1),
      allowed_angles: form.allowed_angles.length > 0 ? form.allowed_angles : ["front"],
      allow_human_model: form.allow_human_model,
      background_requirement: form.background_requirement,
      require_full_visibility: form.require_full_visibility,
      aspect_ratio: form.aspect_ratio.trim() || "any",
      min_width: Math.max(100, Number(form.min_width) || 400),
      min_height: Math.max(100, Number(form.min_height) || 400),
      min_confidence: Math.min(1, Math.max(0.1, Number(form.min_confidence) || 0.7)),
      allowed_objects: splitLinesOrCommas(form.allowed_objects_text),
      forbidden_objects: splitLinesOrCommas(form.forbidden_objects_text),
      custom_rules: form.custom_rules_text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      mandatory_rules: form.mandatory_rules,
      reference_images: form.reference_images
        .filter((img) => img.url && !img.url.startsWith("blob:"))
        .map((img) => ({
          media_id: img.id > 0 ? img.id : null,
          url: img.url,
        })),
    };

    if (form.id) {
      updateMutation.mutate(
        { id: form.id, payload },
        {
          onSuccess: (res) => {
            toast.success(res.message || "Standard updated.");
            setShowForm(false);
          },
          onError: (err) => toast.error(getApiErrorMessage(err)),
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: (res) => {
          toast.success(res.message || "Standard created.");
          setShowForm(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      });
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DCE3E8] bg-white p-6 shadow-xs">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#56616A] uppercase">
            AI Compliance Engine
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#18222D]">
            Image Standards
          </h1>
          <p className="mt-1 text-sm text-[#56616A]">
            Configure reusable, versioned visual compliance standards for any product type (Hoodie,
            Shoes, T-Shirt, Jeans, Watches, etc.) without changing AI code.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#18222D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#233142]"
        >
          <Plus className="h-4 w-4" />
          New Image Standard
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-[#DCE3E8] bg-white p-6 shadow-sm"
        >
          <div className="flex items-center justify-between border-b border-[#EDF1F4] pb-4">
            <h2 className="text-lg font-semibold text-[#18222D]">
              {form.id ? "Edit Image Standard (increments version)" : "Create Image Standard"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1.5 text-[#56616A] hover:bg-[#F1F5F8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold tracking-wider text-[#56616A] uppercase">
                Standard Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Shoes Studio Standard"
                className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] px-3.5 py-2.5 text-sm text-[#18222D]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold tracking-wider text-[#56616A] uppercase">
                Product Type *
              </label>
              <input
                type="text"
                required
                value={form.product_type}
                onChange={(e) => setForm((p) => ({ ...p, product_type: e.target.value }))}
                placeholder="Hoodie, Shoes, T-Shirt, Jeans, Watch..."
                className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] px-3.5 py-2.5 text-sm text-[#18222D]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold tracking-wider text-[#56616A] uppercase">
                Scope Category (Optional)
              </label>
              <select
                value={form.category_id}
                onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
                className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] px-3.5 py-2.5 text-sm text-[#18222D]"
              >
                <option value="">Global (All Categories for this Type)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {localize(c.name)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold tracking-wider text-[#56616A] uppercase">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Summarize what makes an image compliant for this product type..."
              className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] px-3.5 py-2 text-sm text-[#18222D]"
            />
          </div>

          {/* Core Visual Rules */}
          <div className="grid gap-4 rounded-xl border border-[#E6ECF0] bg-[#F8FAFB] p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">
                Required Product Count
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.required_product_count}
                onChange={(e) => setForm((p) => ({ ...p, required_product_count: e.target.value }))}
                className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">
                Background Requirement
              </label>
              <select
                value={form.background_requirement}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    background_requirement: e.target.value as BackgroundRequirement,
                  }))
                }
                className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2 text-sm"
              >
                <option value="clean_neutral">Clean White / Neutral</option>
                <option value="white">Pure White</option>
                <option value="studio">Studio Background</option>
                <option value="any">Any Background</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">
                Aspect Ratio
              </label>
              <select
                value={form.aspect_ratio}
                onChange={(e) => setForm((p) => ({ ...p, aspect_ratio: e.target.value }))}
                className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2 text-sm"
              >
                <option value="1:1">1:1 (Square)</option>
                <option value="4:5">4:5 (Portrait)</option>
                <option value="3:4">3:4 (Editorial)</option>
                <option value="any">Any Ratio</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">
                Min Confidence (0.1–1.0)
              </label>
              <input
                type="number"
                step="0.05"
                min="0.1"
                max="1"
                value={form.min_confidence}
                onChange={(e) => setForm((p) => ({ ...p, min_confidence: e.target.value }))}
                className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">Min Width (px)</label>
              <input
                type="number"
                min={100}
                value={form.min_width}
                onChange={(e) => setForm((p) => ({ ...p, min_width: e.target.value }))}
                className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">
                Min Height (px)
              </label>
              <input
                type="number"
                min={100}
                value={form.min_height}
                onChange={(e) => setForm((p) => ({ ...p, min_height: e.target.value }))}
                className="w-full rounded-lg border border-[#DCE3E8] bg-white px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 pt-5 text-xs font-medium text-[#18222D]">
              <input
                type="checkbox"
                checked={form.allow_human_model}
                onChange={(e) => setForm((p) => ({ ...p, allow_human_model: e.target.checked }))}
              />
              Allow Human Model
            </label>

            <label className="flex items-center gap-2 pt-5 text-xs font-medium text-[#18222D]">
              <input
                type="checkbox"
                checked={form.require_full_visibility}
                onChange={(e) =>
                  setForm((p) => ({ ...p, require_full_visibility: e.target.checked }))
                }
              />
              Require Full Visibility
            </label>
          </div>

          {/* Angles & Mandatory Rules */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-[#E6ECF0] p-4">
              <p className="mb-2.5 text-xs font-semibold tracking-wider text-[#18222D] uppercase">
                Allowed Viewing Angles
              </p>
              <div className="flex flex-wrap gap-2">
                {ANGLE_OPTIONS.map((angle) => {
                  const selected = form.allowed_angles.includes(angle);
                  return (
                    <button
                      key={angle}
                      type="button"
                      onClick={() => toggleArrayItem("allowed_angles", angle)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition ${
                        selected
                          ? "border-[#18222D] bg-[#18222D] text-white"
                          : "border-[#DCE3E8] bg-white text-[#56616A]"
                      }`}
                    >
                      {angle}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[#E6ECF0] p-4">
              <p className="mb-2.5 text-xs font-semibold tracking-wider text-[#18222D] uppercase">
                Mandatory Rules (Auto-Reject on Failure)
              </p>
              <div className="flex flex-wrap gap-2">
                {MANDATORY_RULE_OPTIONS.map((rule) => {
                  const selected = form.mandatory_rules.includes(rule.key);
                  return (
                    <button
                      key={rule.key}
                      type="button"
                      onClick={() => toggleArrayItem("mandatory_rules", rule.key)}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                        selected
                          ? "border-[#18222D] bg-[#18222D] text-white"
                          : "border-[#DCE3E8] bg-white text-[#56616A]"
                      }`}
                    >
                      {rule.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Objects & Custom Rules */}
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">
                Allowed Objects (comma-separated)
              </label>
              <textarea
                rows={3}
                value={form.allowed_objects_text}
                onChange={(e) => setForm((p) => ({ ...p, allowed_objects_text: e.target.value }))}
                placeholder="hoodie, drawstrings, zipper"
                className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] p-3 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">
                Forbidden Objects (comma-separated)
              </label>
              <textarea
                rows={3}
                value={form.forbidden_objects_text}
                onChange={(e) => setForm((p) => ({ ...p, forbidden_objects_text: e.target.value }))}
                placeholder="hanger, multiple garments, watermark"
                className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] p-3 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#56616A]">
                Custom Rules (one per line)
              </label>
              <textarea
                rows={3}
                value={form.custom_rules_text}
                onChange={(e) => setForm((p) => ({ ...p, custom_rules_text: e.target.value }))}
                placeholder="Professional studio lighting..."
                className="w-full rounded-xl border border-[#DCE3E8] bg-[#F8FAFB] p-3 text-xs"
              />
            </div>
          </div>

          {/* Optional Reference Images */}
          <div>
            <label className="mb-2 block text-xs font-semibold tracking-wider text-[#56616A] uppercase">
              Reference Example Images (Optional — sent to Vision AI for comparison)
            </label>
            <MultiImageUploader
              value={form.reference_images}
              onChange={(next) => setForm((p) => ({ ...p, reference_images: next }))}
              modelName="product"
              folder="vestra/image-standards"
              deleteOnRemove={false}
              maxFiles={4}
              columns={4}
              aspect="1/1"
              addLabel="Add reference photo"
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-[#EDF1F4] pt-4">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-xl border border-[#DCE3E8] px-4 py-2 text-sm text-[#56616A]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#18222D] px-5 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {form.id ? "Save New Version" : "Create Standard"}
            </button>
          </div>
        </form>
      )}

      {/* Standards List */}
      <div className="overflow-hidden rounded-2xl border border-[#DCE3E8] bg-white shadow-xs">
        {isLoading ? (
          <div className="flex items-center justify-center py-14 text-sm text-[#56616A]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading standards...
          </div>
        ) : standards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <ShieldCheck className="h-10 w-10 text-[#9AA6B0]" />
            <p className="mt-3 text-sm font-medium text-[#18222D]">No Image Standards configured</p>
          </div>
        ) : (
          <div className="divide-y divide-[#EDF1F4]">
            {standards.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-start justify-between gap-4 p-5 hover:bg-[#FAFCFD]"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-[#18222D]">{s.name}</h3>
                    <span className="rounded-full bg-[#18222D] px-2.5 py-0.5 text-[11px] font-medium text-white">
                      {s.product_type}
                    </span>
                    <span className="rounded-full border border-[#DCE3E8] bg-[#F8FAFB] px-2 py-0.5 text-[11px] text-[#56616A]">
                      v{s.version}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        toggleMutation.mutate(
                          { id: s.id, is_active: !s.is_active },
                          {
                            onSuccess: () =>
                              toast.success(`Standard ${s.is_active ? "disabled" : "enabled"}.`),
                            onError: (err) => toast.error(getApiErrorMessage(err)),
                          },
                        )
                      }
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        s.is_active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {s.is_active ? "Active" : "Disabled"}
                    </button>
                  </div>
                  {s.description && <p className="text-xs text-[#56616A]">{s.description}</p>}
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#56616A]">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F8] px-2 py-0.5">
                      <CheckCircle2 className="h-3 w-3 text-[#18222D]" />
                      Count: {s.required_product_count}
                    </span>
                    <span className="rounded-md bg-[#F1F5F8] px-2 py-0.5">
                      Angles: {s.allowed_angles.join(", ")}
                    </span>
                    <span className="rounded-md bg-[#F1F5F8] px-2 py-0.5">
                      Model: {s.allow_human_model ? "Allowed" : "No Model"}
                    </span>
                    <span className="rounded-md bg-[#F1F5F8] px-2 py-0.5">
                      Bg: {s.background_requirement.replace("_", " ")}
                    </span>
                    <span className="rounded-md bg-[#F1F5F8] px-2 py-0.5">
                      Ratio: {s.aspect_ratio} ({s.min_width}×{s.min_height}+)
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="rounded-lg p-2 text-[#56616A] hover:bg-[#F1F5F8] hover:text-[#18222D]"
                    title="Edit standard"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete standard "${s.name}"?`)) return;
                      deleteMutation.mutate(s.id, {
                        onSuccess: () => toast.success("Standard deleted."),
                        onError: (err) => toast.error(getApiErrorMessage(err)),
                      });
                    }}
                    className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    title="Delete standard"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


export default function AdminImageStandardsPage() {
  return (
    <PermissionGate moduleKey="products">
      <AdminImageStandardsPageContent />
    </PermissionGate>
  );
}
