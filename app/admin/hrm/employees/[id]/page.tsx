import EmployeeDetailClient from "./EmployeeDetailClient";

// Dynamic employee ids are unknown at build time, so route hooks like
// `usePathname()` in the layout chrome cannot resolve during prerender.
export const instant = false;

export default async function AdminHrmEmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EmployeeDetailClient id={id} />;
}
