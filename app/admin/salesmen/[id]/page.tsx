import SalesmanDetailClient from "./SalesmanDetailClient";

// Salesman ids are unknown at build time, so route hooks like `usePathname()`
// in the layout chrome cannot resolve during prerender.
export const instant = false;

export default async function AdminSalesmanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SalesmanDetailClient id={id} />;
}
