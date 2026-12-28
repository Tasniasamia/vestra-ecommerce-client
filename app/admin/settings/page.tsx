"use client";

import { PermissionGate } from "@/components/hrm/PermissionGate";

import { useMemo, useState, type FormEvent } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { authLabelClass, getAuthInputClass } from "@/components/auth/AuthShell";
import { ImageUploader } from "@/components/media/ImageUploader";
import { useSiteSettings, useUpdateSiteSettings } from "@/hooks/api/use-payment-settings";
import { getApiErrorMessage } from "@/lib/api/client";
import type { MediaRecord, SiteSettingsRecord, SocialMediaLink } from "@/lib/api/types";

const EMPTY_FORM = {
  site_name: "",
  site_email: "",
  site_phone: "",
  site_logo: "",
  site_address: "",
  site_description: "",
  site_footer: "",
  client_side_url: "",
  server_side_url: "",
  sslCommerze_store_id: "",
  sslCommerze_store_password: "",
  sslCommerze_success_url: "",
  sslCommerze_failed_url: "",
  sslCommerze_cancel_url: "",
  stripe_publishable_key: "",
  stripe_secret_key: "",
  stripe_success_url: "",
  stripe_failed_url: "",
  stripe_cancel_url: "",
  stripe_webhook_secret: "",
};

type SettingsForm = typeof EMPTY_FORM;

function settingsToForm(settings?: SiteSettingsRecord | null): SettingsForm {
  if (!settings) return EMPTY_FORM;
  return {
    site_name: settings.site_name ?? "",
    site_email: settings.site_email ?? "",
    site_phone: settings.site_phone ?? "",
    site_logo: settings.site_logo ?? "",
    site_address: settings.site_address ?? "",
    site_description: settings.site_description ?? "",
    site_footer: settings.site_footer ?? "",
    client_side_url: settings.client_side_url ?? "",
    server_side_url: settings.server_side_url ?? "",
    sslCommerze_store_id: settings.sslCommerze_store_id ?? "",
    sslCommerze_store_password: settings.sslCommerze_store_password ?? "",
    sslCommerze_success_url: settings.sslCommerze_success_url ?? "",
    sslCommerze_failed_url: settings.sslCommerze_failed_url ?? "",
    sslCommerze_cancel_url: settings.sslCommerze_cancel_url ?? "",
    stripe_publishable_key: settings.stripe_publishable_key ?? "",
    stripe_secret_key: settings.stripe_secret_key ?? "",
    stripe_success_url: settings.stripe_success_url ?? "",
    stripe_failed_url: settings.stripe_failed_url ?? "",
    stripe_cancel_url: settings.stripe_cancel_url ?? "",
    stripe_webhook_secret: settings.stripe_webhook_secret ?? "",
  };
}

function AdminSiteSettingsPageContent() {
  const { data: settings, isLoading } = useSiteSettings(true);
  const updateSettings = useUpdateSiteSettings();

  const [logoMedia, setLogoMedia] = useState<MediaRecord | null>(null);
  // Edits are stored as overrides on top of the loaded settings so the form fills in
  // as soon as the request resolves without syncing state inside an effect.
  const [draft, setDraft] = useState<Partial<SettingsForm>>({});
  const [socialsDraft, setSocialsDraft] = useState<SocialMediaLink[] | null>(null);

  const serverForm = useMemo(() => settingsToForm(settings), [settings]);
  const form: SettingsForm = { ...serverForm, ...draft };
  const socials = socialsDraft ?? settings?.social_media_link ?? [];

  const updateField = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const setSocials = (updater: (prev: SocialMediaLink[]) => SocialMediaLink[]) => {
    setSocialsDraft((prev) => updater(prev ?? settings?.social_media_link ?? []));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanedSocials = socials.filter((s) => s.name.trim() && s.link.trim());

    updateSettings.mutate(
      {
        ...form,
        site_logo: logoMedia?.secure_url ?? form.site_logo,
        social_media_link: cleanedSocials,
      },
      {
        onSuccess: () => {
          setDraft({});
          setSocialsDraft(null);
          toast.success("Site settings saved successfully.");
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  };

  if (isLoading) {
    return <div className="h-96 animate-pulse rounded-xl bg-white" />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* General Brand Settings */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h1 className="text-xl font-semibold text-ink">Site Settings</h1>
            <p className="mt-1 text-xs text-muted">
              Manage store identity, contact info, social links, and payment gateway callback URLs.
            </p>
          </div>
          <button
            type="submit"
            disabled={updateSettings.isPending}
            className="btn-primary inline-flex cursor-pointer items-center gap-2 rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            <Save className="size-4" />
            {updateSettings.isPending ? "Saving..." : "Save Settings"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-[150px_1fr]">
          <div>
            <p className={authLabelClass}>Site Logo</p>
            <ImageUploader
              value={logoMedia}
              defaultPreviewUrl={form.site_logo || null}
              modelName="site_settings"
              folder="vestra/branding"
              aspect="1/1"
              size="sm"
              onUploadSuccess={(m) => {
                setLogoMedia(m);
                updateField("site_logo", m.secure_url);
                toast.success("Site logo uploaded.");
              }}
              onRemove={() => {
                setLogoMedia(null);
                updateField("site_logo", "");
              }}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={authLabelClass}>Site Name</label>
              <input
                type="text"
                value={form.site_name}
                onChange={(e) => updateField("site_name", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Support Email</label>
              <input
                type="email"
                value={form.site_email}
                onChange={(e) => updateField("site_email", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Support Phone</label>
              <input
                type="text"
                value={form.site_phone}
                onChange={(e) => updateField("site_phone", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Address</label>
              <input
                type="text"
                value={form.site_address}
                onChange={(e) => updateField("site_address", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Client URL</label>
              <input
                type="url"
                value={form.client_side_url}
                onChange={(e) => updateField("client_side_url", e.target.value)}
                placeholder="http://localhost:3000"
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Server URL</label>
              <input
                type="url"
                value={form.server_side_url}
                onChange={(e) => updateField("server_side_url", e.target.value)}
                placeholder="http://localhost:5000"
                className={getAuthInputClass()}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={authLabelClass}>Site Description</label>
              <textarea
                rows={2}
                value={form.site_description}
                onChange={(e) => updateField("site_description", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={authLabelClass}>Footer Text</label>
              <input
                type="text"
                value={form.site_footer}
                onChange={(e) => updateField("site_footer", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Social Media Links */}
      <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Social Media Links</h2>
          <button
            type="button"
            onClick={() => setSocials((p) => [...p, { name: "", link: "" }])}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-ink/15 bg-nav px-3 py-1.5 text-xs font-medium text-ink hover:bg-bg"
          >
            <Plus className="size-3.5" /> Add Link
          </button>
        </div>

        <div className="space-y-3">
          {socials.length === 0 && (
            <p className="text-xs text-muted">No social links configured yet.</p>
          )}
          {socials.map((s, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-3 sm:grid-cols-[180px_1fr_auto]">
              <input
                type="text"
                value={s.name}
                onChange={(e) =>
                  setSocials((p) =>
                    p.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                  )
                }
                placeholder="Instagram"
                className={getAuthInputClass()}
              />
              <input
                type="url"
                value={s.link}
                onChange={(e) =>
                  setSocials((p) =>
                    p.map((item, i) => (i === idx ? { ...item, link: e.target.value } : item)),
                  )
                }
                placeholder="https://instagram.com/vestra"
                className={getAuthInputClass()}
              />
              <button
                type="button"
                aria-label="Remove social link"
                onClick={() => setSocials((p) => p.filter((_, i) => i !== idx))}
                className="inline-flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Gateway Configuration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
          <h2 className="mb-4 text-base font-semibold text-ink">SSLCommerz Config</h2>
          <div className="space-y-3">
            <div>
              <label className={authLabelClass}>Store ID</label>
              <input
                type="text"
                value={form.sslCommerze_store_id}
                onChange={(e) => updateField("sslCommerze_store_id", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Store Password</label>
              <input
                type="password"
                value={form.sslCommerze_store_password}
                onChange={(e) => updateField("sslCommerze_store_password", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Success URL</label>
              <input
                type="url"
                value={form.sslCommerze_success_url}
                onChange={(e) => updateField("sslCommerze_success_url", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Failed URL</label>
              <input
                type="url"
                value={form.sslCommerze_failed_url}
                onChange={(e) => updateField("sslCommerze_failed_url", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Cancel URL</label>
              <input
                type="url"
                value={form.sslCommerze_cancel_url}
                onChange={(e) => updateField("sslCommerze_cancel_url", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)]">
          <h2 className="mb-4 text-base font-semibold text-ink">Stripe Config</h2>
          <div className="space-y-3">
            <div>
              <label className={authLabelClass}>Publishable Key</label>
              <input
                type="text"
                value={form.stripe_publishable_key}
                onChange={(e) => updateField("stripe_publishable_key", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Secret Key</label>
              <input
                type="password"
                value={form.stripe_secret_key}
                onChange={(e) => updateField("stripe_secret_key", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Webhook Secret</label>
              <input
                type="password"
                value={form.stripe_webhook_secret}
                onChange={(e) => updateField("stripe_webhook_secret", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Success URL</label>
              <input
                type="url"
                value={form.stripe_success_url}
                onChange={(e) => updateField("stripe_success_url", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Failed URL</label>
              <input
                type="url"
                value={form.stripe_failed_url}
                onChange={(e) => updateField("stripe_failed_url", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
            <div>
              <label className={authLabelClass}>Cancel URL</label>
              <input
                type="url"
                value={form.stripe_cancel_url}
                onChange={(e) => updateField("stripe_cancel_url", e.target.value)}
                className={getAuthInputClass()}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}


export default function AdminSiteSettingsPage() {
  return (
    <PermissionGate moduleKey="site_settings">
      <AdminSiteSettingsPageContent />
    </PermissionGate>
  );
}
