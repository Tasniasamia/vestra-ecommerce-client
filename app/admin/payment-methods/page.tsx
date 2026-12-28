"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { useState, type FormEvent } from "react";
import { Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";
import { ImageUploader, type DeferredImageValue } from "@/components/media/ImageUploader";
import { deleteMediaFile, uploadMediaFile } from "@/hooks/api/use-media";
import { isPendingImage, revokePendingImage } from "@/lib/media/deferred";
import {
  useCreatePaymentMethod,
  useDeletePaymentMethod,
  usePaymentMethods,
  useUpdatePaymentMethod,
} from "@/hooks/api/use-payment-settings";
import { getApiErrorMessage } from "@/lib/api/client";
import type { PaymentMethodRecord } from "@/lib/api/types";

const CREDENTIAL_PRESETS: Record<string, string[]> = {
  stripe: ["publishable_key", "secret_key", "webhook_secret"],
  sslcommerz: ["store_id", "store_password", "mode"],
  razorpay: ["key_id", "key_secret"],
  cod: ["note"],
};

function AdminPaymentMethodsPageContent() {
  const { data: methods = [], isLoading } = usePaymentMethods(true);
  const createMutation = useCreatePaymentMethod();
  const updateMutation = useUpdatePaymentMethod();
  const deleteMutation = useDeletePaymentMethod();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("stripe");
  const [logoImage, setLogoImage] = useState<DeferredImageValue>(null);
  const [saving, setSaving] = useState(false);
  const [enable, setEnable] = useState(true);
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});

  const credentialKeys = CREDENTIAL_PRESETS[code] ?? ["api_key", "api_secret"];

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCode("stripe");
    revokePendingImage(logoImage);
    setLogoImage(null);
    setEnable(true);
    setCredentials({});
    setVisibleKeys({});
  };

  const handleEdit = (m: PaymentMethodRecord) => {
    setEditingId(m.id);
    setName(m.name);
    setCode(m.code);
    revokePendingImage(logoImage);
    setLogoImage(m.logo_url ? { id: m.logo_id ?? 0, url: m.logo_url } : null);
    setEnable(m.enable);
    setCredentials(m.credentials ?? {});
    setVisibleKeys({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) {
      toast.error("Payment method name and gateway code are required.");
      return;
    }

    setSaving(true);
    const uploadedIds: number[] = [];
    try {
      let logo_url = "";
      let logo_id: number | null = null;

      if (logoImage && isPendingImage(logoImage) && logoImage.file) {
        const uploaded = await uploadMediaFile({
          file: logoImage.file,
          modelName: "payment_method",
          folder: "vestra/payment-methods",
        });
        uploadedIds.push(uploaded.id);
        revokePendingImage(logoImage);
        logo_url = uploaded.secure_url;
        logo_id = uploaded.id;
        setLogoImage({ id: uploaded.id, url: uploaded.secure_url });
      } else if (logoImage?.url && !logoImage.url.startsWith("blob:")) {
        logo_url = logoImage.url;
        logo_id = logoImage.id > 0 ? logoImage.id : null;
      }

      const payload = {
        name: name.trim(),
        code: code.trim().toLowerCase(),
        logo_url,
        logo_id,
        enable,
        credentials,
      };

      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, payload });
        toast.success("Payment method updated.");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Payment method created.");
      }
      resetForm();
    } catch (err) {
      // Roll back media uploaded in this failed submit
      await Promise.allSettled(uploadedIds.map((id) => deleteMediaFile(id)));
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const busy = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-ink">
              {editingId ? "Edit Payment Method" : "Payment Methods"}
            </h1>
            <p className="mt-1 text-xs text-muted">
              Configure payment gateways (Stripe, SSLCommerz, Razorpay, COD). Credentials are
              encrypted at rest with AES-256-GCM.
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

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[150px_1fr]">
            <div>
              <p className={authLabelClass}>Gateway Logo</p>
              <ImageUploader
                deferred
                value={logoImage}
                onChange={(v) => setLogoImage(v as DeferredImageValue)}
                modelName="payment_method"
                folder="vestra/payment-methods"
                aspect="1/1"
                size="sm"
                onRemove={() => {
                  revokePendingImage(logoImage);
                  setLogoImage(null);
                }}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={authLabelClass}>Method Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Stripe Checkout"
                  className={getAuthInputClass()}
                />
              </div>

              <div>
                <label className={authLabelClass}>Gateway Code</label>
                <select
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setVisibleKeys({});
                  }}
                  className={getAuthInputClass()}
                >
                  <option value="stripe">Stripe</option>
                  <option value="sslcommerz">SSLCommerz</option>
                  <option value="razorpay">Razorpay</option>
                  <option value="cod">Cash on Delivery (COD)</option>
                </select>
              </div>

              {credentialKeys.map((k) => {
                const label = k.replace(/_/g, " ").toUpperCase();
                const isSecret = k.includes("secret") || k.includes("password");
                const revealed = Boolean(visibleKeys[k]);
                return (
                  <div key={k}>
                    <label className={authLabelClass}>{label}</label>
                    <div className="relative">
                      <input
                        type={isSecret && !revealed ? "password" : "text"}
                        value={credentials[k] ?? ""}
                        onChange={(e) =>
                          setCredentials((prev) => ({ ...prev, [k]: e.target.value }))
                        }
                        placeholder={`Enter ${k}`}
                        style={isSecret ? { paddingRight: "2.75rem" } : undefined}
                        className={getAuthInputClass()}
                      />
                      {isSecret && (
                        <button
                          type="button"
                          onClick={() =>
                            setVisibleKeys((prev) => ({ ...prev, [k]: !prev[k] }))
                          }
                          aria-label={revealed ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                          aria-pressed={revealed}
                          title={revealed ? "Hide" : "Show"}
                          className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center rounded-r-md text-muted transition-colors hover:text-ink focus-visible:text-ink focus-visible:outline-none"
                        >
                          {revealed ? (
                            <EyeOff className="size-4" aria-hidden="true" />
                          ) : (
                            <Eye className="size-4" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              <label className="flex h-[42px] cursor-pointer items-center gap-2 rounded-md border border-ink/15 bg-nav/60 px-3 text-xs font-medium text-ink sm:col-span-2">
                <input
                  type="checkbox"
                  checked={enable}
                  onChange={(e) => setEnable(e.target.checked)}
                  className="size-4 accent-ink"
                />
                Enable this payment method at checkout
              </label>
            </div>
          </div>

          <button
            type="submit"
              disabled={saving || createMutation.isPending || updateMutation.isPending || busy}
            // disabled={busy}
            className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            <Plus className="size-4" />
            {busy ? "Saving..." : editingId ? "Update Payment Method" : "Add Payment Method"}
          </button>
        </form>
      </div>

      {/* List Table */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <h2 className="mb-4 text-base font-semibold text-ink">
          Configured Gateways ({methods.length})
        </h2>

        <div className="overflow-x-auto rounded-lg border border-ink/8">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-nav/80 text-xs font-medium tracking-[0.04em] text-muted uppercase">
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-xs text-muted">
                    Loading payment methods...
                  </td>
                </tr>
              ) : methods.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-xs text-muted">
                    No payment methods configured yet.
                  </td>
                </tr>
              ) : (
                methods.map((m) => (
                  <tr key={m.id} className="hover:bg-nav/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {m.logo_url ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={m.logo_url}
                            alt={m.name}
                            className="size-9 rounded-md border border-ink/10 object-contain bg-nav p-1"
                          />
                        ) : (
                          <div className="flex size-9 items-center justify-center rounded-md bg-nav text-xs font-semibold text-ink uppercase">
                            {m.code.slice(0, 2)}
                          </div>
                        )}
                        <span className="font-medium text-ink">{m.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted uppercase">{m.code}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateMutation.mutate(
                            { id: m.id, payload: { enable: !m.enable } },
                            {
                              onSuccess: () =>
                                toast.success(`${m.name} ${!m.enable ? "enabled" : "disabled"}.`),
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            },
                          )
                        }
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                          m.enable ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
                        }`}
                      >
                        {m.enable ? "Enabled" : "Disabled"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEdit(m)}
                          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-ink/15 bg-nav text-ink hover:bg-bg"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete ${m.name}?`)) {
                              deleteMutation.mutate(m.id, {
                                onSuccess: () => toast.success(`${m.name} deleted.`),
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


export default function AdminPaymentMethodsPage() {
  return (
    <PermissionGate moduleKey="payment_methods">
      <AdminPaymentMethodsPageContent />
    </PermissionGate>
  );
}
