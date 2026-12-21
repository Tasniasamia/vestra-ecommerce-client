"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Pencil, ShieldCheck, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import {
  authButtonClass,
  authFieldErrorClass,
  authFieldSuccessClass,
  authLabelClass,
  getAuthInputClass,
} from "@/components/auth/AuthShell";
import { CountryFlag, CountrySelect, findCountryByName } from "@/components/auth/CountrySelect";
import { PasswordInput } from "@/components/auth/PasswordInput";
import { PhoneNumberInput } from "@/components/auth/PhoneNumberInput";
import { ImageUploader, type DeferredImageValue } from "@/components/media/ImageUploader";
import { useMe, useUpdateMe, useUpdatePassword } from "@/hooks/api/use-auth";
import { deleteMediaFile, uploadMediaFile } from "@/hooks/api/use-media";
import { getApiErrorMessage } from "@/lib/api/client";
import type { SafeUser } from "@/lib/api/types";
import { isPendingImage, revokePendingImage } from "@/lib/media/deferred";
import {
  getPasswordChecks,
  getZodFieldErrors,
  nameSchema,
  phoneSchema,
  updatePasswordFormSchema,
  type FieldErrors,
} from "@/lib/validations/auth.schema";
import { z } from "zod";

const profileEditSchema = z.object({
  full_name: nameSchema,
  phone: phoneSchema,
  address: z.string().trim().max(300, "Address is too long"),
  city: z.string().trim().max(120, "City is too long"),
  state: z.string().trim().max(120, "State is too long"),
  zip_code: z.string().trim().max(32, "Zip code is too long"),
  country: z.string().trim().max(120, "Country is too long"),
});

type ProfileField = "full_name" | "phone" | "address" | "city" | "state" | "zip_code" | "country";
type PasswordField = "old_password" | "new_password" | "confirm_password";

const EMPTY_PROFILE_FORM = {
  full_name: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  zip_code: "",
  country: "",
};

function profileFormFromUser(user: SafeUser) {
  return {
    full_name: user.full_name ?? "",
    phone: user.phone ?? "",
    address: user.address ?? "",
    city: user.city ?? "",
    state: user.state ?? "",
    zip_code: user.zip_code ?? "",
    country: user.country ?? "",
  };
}

function avatarFromUser(user: SafeUser): DeferredImageValue {
  return user.avatar_url ? { id: 0, url: user.avatar_url } : null;
}

function ReadOnlyField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className={authLabelClass}>{label}</p>
      <div className="min-h-[42px] rounded-md border border-ink/10 bg-nav/60 px-3.5 py-2.5 text-sm text-ink">
        {value && value.trim() ? value : <span className="text-muted/70">—</span>}
      </div>
    </div>
  );
}

export function ProfileViewEdit() {
  const router = useRouter();
  const { data, isLoading } = useMe();
  const updateMeMutation = useUpdateMe();
  const updatePasswordMutation = useUpdatePassword();

  const user = data?.user;

  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");
  const [isEditing, setIsEditing] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [formValues, setFormValues] = useState(EMPTY_PROFILE_FORM);
  const [deferredAvatar, setDeferredAvatar] = useState<DeferredImageValue>(null);
  const [profileTouched, setProfileTouched] = useState<Partial<Record<ProfileField, boolean>>>({});
  const [profileSubmitted, setProfileSubmitted] = useState(false);

  // Password tab state
  const [pwdValues, setPwdValues] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [pwdTouched, setPwdTouched] = useState<Partial<Record<PasswordField, boolean>>>({});
  const [pwdSubmitted, setPwdSubmitted] = useState(false);

  const parsedProfile = profileEditSchema.safeParse(formValues);
  const profileErrors: FieldErrors<ProfileField> = parsedProfile.success
    ? {}
    : getZodFieldErrors<ProfileField>(parsedProfile.error);
  const getProfileError = (field: ProfileField) =>
    profileSubmitted || profileTouched[field] ? profileErrors[field] : undefined;

  const parsedPwd = updatePasswordFormSchema.safeParse(pwdValues);
  const pwdErrors: FieldErrors<PasswordField> = parsedPwd.success
    ? {}
    : getZodFieldErrors<PasswordField>(parsedPwd.error);
  const getPwdError = (field: PasswordField) =>
    pwdSubmitted || pwdTouched[field] ? pwdErrors[field] : undefined;

  const passwordChecks = getPasswordChecks(pwdValues.new_password);
  const passwordsMatch =
    pwdValues.confirm_password.length > 0 &&
    pwdValues.new_password === pwdValues.confirm_password;

  const handleStartEdit = () => {
    // Seed the edit form from the latest server user each time editing starts.
    if (user) {
      setFormValues(profileFormFromUser(user));
      setDeferredAvatar(avatarFromUser(user));
    }
    setProfileSubmitted(false);
    setProfileTouched({});
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    revokePendingImage(deferredAvatar);
    setFormValues(user ? profileFormFromUser(user) : EMPTY_PROFILE_FORM);
    setDeferredAvatar(user ? avatarFromUser(user) : null);
    setProfileSubmitted(false);
    setProfileTouched({});
    setIsEditing(false);
  };

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setProfileSubmitted(true);

    const validated = profileEditSchema.safeParse(formValues);
    if (!validated.success || !user) return;

    setSavingProfile(true);
    const uploadedIds: number[] = [];
    try {
      let nextAvatarUrl: string | null | undefined = user.avatar_url;

      // Upload new avatar to Cloudinary + PostgreSQL media table on Save
      if (deferredAvatar && isPendingImage(deferredAvatar) && deferredAvatar.file) {
        const uploaded = await uploadMediaFile({
          file: deferredAvatar.file,
          modelName: "user",
          modelId: user.id,
          folder: "users/avatars",
        });
        uploadedIds.push(uploaded.id);
        revokePendingImage(deferredAvatar);
        nextAvatarUrl = uploaded.secure_url;
      } else if (!deferredAvatar) {
        nextAvatarUrl = null;
      }

      await updateMeMutation.mutateAsync({
        full_name: validated.data.full_name,
        phone: validated.data.phone || null,
        avatar_url: nextAvatarUrl,
        address: validated.data.address || null,
        city: validated.data.city || null,
        state: validated.data.state || null,
        zip_code: validated.data.zip_code || null,
        country: validated.data.country || null,
      });

      toast.success("Profile updated successfully.");
      setIsEditing(false);
    } catch (err) {
      await Promise.allSettled(uploadedIds.map((id) => deleteMediaFile(id)));
      toast.error(getApiErrorMessage(err, "Failed to save profile changes."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPwdSubmitted(true);

    const validated = updatePasswordFormSchema.safeParse(pwdValues);
    if (!validated.success) return;

    updatePasswordMutation.mutate(
      {
        old_password: validated.data.old_password,
        new_password: validated.data.new_password,
      },
      {
        onSuccess: () => {
          toast.success("Password updated successfully. Please sign in again.");
          router.push("/login?passwordUpdated=1");
        },
        onError: (err) => {
          toast.error(getApiErrorMessage(err, "Failed to update password."));
        },
      },
    );
  };

  if (isLoading || !user) {
    return <div className="h-64 animate-pulse rounded-lg bg-nav" />;
  }

  return (
    <div>
      {/* Tabs: Profile | Password */}
      <div className="mb-7 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("profile")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "profile"
              ? "bg-ink text-white shadow-xs"
              : "bg-nav text-muted hover:text-ink"
          }`}
        >
          <UserIcon className="size-4" />
          Profile
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("password")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "password"
              ? "bg-ink text-white shadow-xs"
              : "bg-nav text-muted hover:text-ink"
          }`}
        >
          <ShieldCheck className="size-4" />
          Password
        </button>
      </div>

      {/* PROFILE TAB */}
      {activeTab === "profile" && (
        <div>
          {!isEditing ? (
            /* VIEW MODE (matches reference Image 3) */
            <div className="grid grid-cols-1 gap-8 md:grid-cols-[150px_1fr]">
              <div className="flex flex-col items-center md:items-start">
                <div className="relative">
                  {user.avatar_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={user.avatar_url}
                      alt={user.full_name}
                      className="size-28 rounded-full border border-ink/15 object-cover shadow-xs"
                    />
                  ) : (
                    <div className="flex size-28 items-center justify-center rounded-full border border-ink/15 bg-nav text-2xl font-semibold text-ink">
                      {user.full_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleStartEdit}
                    title="Edit profile"
                    aria-label="Edit profile"
                    className="absolute right-0 bottom-0 inline-flex size-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-ink text-white shadow-md transition-transform hover:scale-105"
                  >
                    <Pencil className="size-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="mt-3 cursor-pointer text-xs font-medium text-ink underline underline-offset-4 hover:text-muted"
                >
                  Edit Profile
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <ReadOnlyField label="Full Name" value={user.full_name} />
                <ReadOnlyField label="Email Address" value={user.email} />
                <ReadOnlyField label="Role" value={user.role} />
                <ReadOnlyField label="Phone Number" value={user.phone} />
                <ReadOnlyField label="Address" value={user.address} />
                <ReadOnlyField label="City" value={user.city} />
                <ReadOnlyField label="State" value={user.state} />
                <ReadOnlyField label="Zip Code" value={user.zip_code} />
                <div>
                  <p className={authLabelClass}>Country</p>
                  <div className="flex min-h-[42px] items-center gap-2.5 rounded-md border border-ink/10 bg-nav/60 px-3.5 py-2.5 text-sm text-ink">
                    {user.country ? (
                      <>
                        <CountryFlag code={findCountryByName(user.country)?.code} />
                        <span>{user.country}</span>
                      </>
                    ) : (
                      <span className="text-muted/70">—</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* EDIT MODE (matches reference Image 4 with ImageUploader + Cancel/Save) */
            <form onSubmit={handleSaveProfile} noValidate>
              <div className="grid grid-cols-1 gap-8 md:grid-cols-[160px_1fr]">
                <div>
                  <p className={authLabelClass}>Profile Photo</p>
                  <ImageUploader
                    deferred
                    value={deferredAvatar}
                    onChange={(val) => setDeferredAvatar(val as DeferredImageValue)}
                    modelName="user"
                    modelId={user.id}
                    folder="users/avatars"
                    aspect="1/1"
                    size="sm"
                    rounded="xl"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile_full_name" className={authLabelClass}>
                      Full Name
                    </label>
                    <input
                      id="profile_full_name"
                      type="text"
                      value={formValues.full_name}
                      onChange={(e) => {
                        setFormValues((p) => ({ ...p, full_name: e.target.value }));
                        setProfileTouched((p) => ({ ...p, full_name: true }));
                      }}
                      className={getAuthInputClass(getProfileError("full_name") ? "error" : undefined)}
                    />
                    {getProfileError("full_name") && (
                      <p className={authFieldErrorClass}>{getProfileError("full_name")}</p>
                    )}
                  </div>

                  <ReadOnlyField label="Email Address" value={user.email} />
                  <ReadOnlyField label="Role" value={user.role} />

                  <div>
                    <label htmlFor="profile_phone" className={authLabelClass}>
                      Phone Number
                    </label>
                    <PhoneNumberInput
                      id="profile_phone"
                      value={formValues.phone}
                      onChange={(val) => {
                        setFormValues((p) => ({ ...p, phone: val }));
                        setProfileTouched((p) => ({ ...p, phone: true }));
                      }}
                      onBlur={() => setProfileTouched((p) => ({ ...p, phone: true }))}
                      state={getProfileError("phone") ? "error" : undefined}
                    />
                    {getProfileError("phone") && (
                      <p className={authFieldErrorClass}>{getProfileError("phone")}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="profile_address" className={authLabelClass}>
                      Address
                    </label>
                    <input
                      id="profile_address"
                      type="text"
                      value={formValues.address}
                      onChange={(e) => setFormValues((p) => ({ ...p, address: e.target.value }))}
                      placeholder="Street, Area"
                      className={getAuthInputClass()}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile_city" className={authLabelClass}>
                      City
                    </label>
                    <input
                      id="profile_city"
                      type="text"
                      value={formValues.city}
                      onChange={(e) => setFormValues((p) => ({ ...p, city: e.target.value }))}
                      placeholder="Dhaka"
                      className={getAuthInputClass()}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile_state" className={authLabelClass}>
                      State
                    </label>
                    <input
                      id="profile_state"
                      type="text"
                      value={formValues.state}
                      onChange={(e) => setFormValues((p) => ({ ...p, state: e.target.value }))}
                      placeholder="Dhaka Division"
                      className={getAuthInputClass()}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile_zip_code" className={authLabelClass}>
                      Zip Code
                    </label>
                    <input
                      id="profile_zip_code"
                      type="text"
                      value={formValues.zip_code}
                      onChange={(e) => setFormValues((p) => ({ ...p, zip_code: e.target.value }))}
                      placeholder="1207"
                      className={getAuthInputClass()}
                    />
                  </div>

                  <div>
                    <label htmlFor="profile_country" className={authLabelClass}>
                      Country
                    </label>
                    <CountrySelect
                      id="profile_country"
                      value={formValues.country}
                      onChange={(countryName) =>
                        setFormValues((p) => ({ ...p, country: countryName }))
                      }
                      placeholder="Select country"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-7 flex items-center justify-end gap-3 border-t border-border pt-5">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={savingProfile}
                  className="cursor-pointer rounded-md border border-ink/15 bg-nav px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-bg disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile || !parsedProfile.success}
                  className="btn-primary cursor-pointer rounded-md bg-ink px-6 py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingProfile ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* PASSWORD TAB */}
      {activeTab === "password" && (
        <form onSubmit={handlePasswordSubmit} noValidate className="max-w-md space-y-4">
          <div>
            <label htmlFor="tab_old_password" className={authLabelClass}>
              Current Password
            </label>
            <PasswordInput
              id="tab_old_password"
              autoComplete="current-password"
              value={pwdValues.old_password}
              onChange={(e) => {
                setPwdValues((p) => ({ ...p, old_password: e.target.value }));
                setPwdTouched((p) => ({ ...p, old_password: true }));
              }}
              placeholder="Enter current password"
              state={getPwdError("old_password") ? "error" : undefined}
            />
            {getPwdError("old_password") && (
              <p className={authFieldErrorClass}>{getPwdError("old_password")}</p>
            )}
          </div>

          <div>
            <label htmlFor="tab_new_password" className={authLabelClass}>
              New Password
            </label>
            <PasswordInput
              id="tab_new_password"
              autoComplete="new-password"
              value={pwdValues.new_password}
              onChange={(e) => {
                setPwdValues((p) => ({ ...p, new_password: e.target.value }));
                setPwdTouched((p) => ({ ...p, new_password: true }));
              }}
              placeholder="At least 8 characters"
              state={getPwdError("new_password") ? "error" : undefined}
            />
            {(pwdTouched.new_password || pwdSubmitted) && (
              <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                <li className={passwordChecks.minLength ? "font-medium text-emerald-600" : "text-red-600"}>
                  {passwordChecks.minLength ? "✓" : "✕"} 8+ characters
                </li>
                <li className={passwordChecks.hasUpper ? "font-medium text-emerald-600" : "text-red-600"}>
                  {passwordChecks.hasUpper ? "✓" : "✕"} 1 uppercase (A-Z)
                </li>
                <li className={passwordChecks.hasLower ? "font-medium text-emerald-600" : "text-red-600"}>
                  {passwordChecks.hasLower ? "✓" : "✕"} 1 lowercase (a-z)
                </li>
                <li className={passwordChecks.hasNumber ? "font-medium text-emerald-600" : "text-red-600"}>
                  {passwordChecks.hasNumber ? "✓" : "✕"} 1 number (0-9)
                </li>
              </ul>
            )}
            {getPwdError("new_password") && (
              <p className={authFieldErrorClass}>{getPwdError("new_password")}</p>
            )}
          </div>

          <div>
            <label htmlFor="tab_confirm_password" className={authLabelClass}>
              Confirm New Password
            </label>
            <PasswordInput
              id="tab_confirm_password"
              autoComplete="new-password"
              value={pwdValues.confirm_password}
              onChange={(e) => {
                setPwdValues((p) => ({ ...p, confirm_password: e.target.value }));
                setPwdTouched((p) => ({ ...p, confirm_password: true }));
              }}
              placeholder="Repeat new password"
              state={
                getPwdError("confirm_password")
                  ? "error"
                  : passwordsMatch
                    ? "success"
                    : undefined
              }
            />
            {getPwdError("confirm_password") ? (
              <p className={authFieldErrorClass}>{getPwdError("confirm_password")}</p>
            ) : (
              passwordsMatch && <p className={authFieldSuccessClass}>✓ Passwords match</p>
            )}
          </div>

          <button
            type="submit"
            disabled={updatePasswordMutation.isPending || !parsedPwd.success}
            className={authButtonClass}
          >
            {updatePasswordMutation.isPending ? "Updating password..." : "Update Password"}
          </button>
        </form>
      )}
    </div>
  );
}
