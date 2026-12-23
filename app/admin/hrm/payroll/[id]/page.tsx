import PayrollRunClient from "./PayrollRunClient";

// Dynamic payroll run ids are unknown at build time, so route hooks like
// `usePathname()` in the layout chrome cannot resolve during prerender.
export const instant = false;

export default async function AdminHrmPayrollRunPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PayrollRunClient id={id} />;
}
