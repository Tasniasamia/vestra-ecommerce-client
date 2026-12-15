"use client";

import { ProfileViewEdit } from "@/components/dashboard/ProfileViewEdit";

export default function AdminProfilePage() {
  return (
    <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)] sm:p-8">
      <div className="mb-6 border-b border-border pb-5">
        <p className="text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
          ADMIN ACCOUNT
        </p>
        <h1 className="mt-1.5 text-2xl font-medium tracking-[-0.025em] text-ink">Profile</h1>
        <p className="mt-1 text-sm text-muted">
          Manage your admin profile details, Cloudinary avatar, and password.
        </p>
      </div>
      <ProfileViewEdit />
    </div>
  );
}
