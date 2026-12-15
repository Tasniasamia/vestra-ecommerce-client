"use client";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ProfileViewEdit } from "@/components/dashboard/ProfileViewEdit";

export default function UserProfilePage() {
  return (
    <DashboardShell
      variant="user"
      title="Profile"
      subtitle="View or edit your personal information, avatar, and password."
    >
      <ProfileViewEdit />
    </DashboardShell>
  );
}
