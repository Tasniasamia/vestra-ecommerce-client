import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { PermissionGate } from "@/components/hrm/PermissionGate";
import type { HrmModuleKey } from "@/lib/api/types";

// Dynamic fallback params are unknown at build time, so route hooks like
// `usePathname()` in the layout chrome cannot resolve during prerender.
export const instant = false;

const SECTION_MODULE_KEYS: Record<string, HrmModuleKey> = {
  categories: "categories",
  looks: "looks",
  products: "products",
  orders: "orders",
  payment: "orders",
  "payment-methods": "payment_methods",
  employees: "hrm_employees",
  pages: "pages",
  faqs: "faqs",
  contacts: "contacts",
  settings: "site_settings",
};

const MODULE_META: Record<string, { group: string; title: string; description: string }> = {
  categories: {
    group: "Product Management",
    title: "Category",
    description: "Create, organize, and reorder product categories with cover imagery.",
  },
  looks: {
    group: "Product Management",
    title: "Look",
    description: "Curate runway looks and link multiple VESTRA pieces to each look.",
  },
  products: {
    group: "Product Management",
    title: "Product",
    description: "Manage SKUs, pricing, sizes, stock levels, and multi-angle product galleries.",
  },
  orders: {
    group: "Sales",
    title: "Orders",
    description: "Track customer orders, fulfillment progress, and shipping statuses.",
  },
  payment: {
    group: "Sales",
    title: "Payments",
    description: "Monitor income, received payments and outstanding account receivables.",
  },
  "payment-methods": {
    group: "Sales",
    title: "Payment Methods",
    description: "Configure available payment gateways and cash-on-delivery rules.",
  },
  employees: {
    group: "User Management",
    title: "Employees & HRM",
    description: "Assign staff roles and granular module CRUD permissions.",
  },
  pages: {
    group: "Content Management",
    title: "Pages",
    description: "Edit About, editorial landing blocks, and policy pages.",
  },
  faqs: {
    group: "Content Management",
    title: "FAQs",
    description: "Manage customer support questions and answers.",
  },
  contacts: {
    group: "Content Management",
    title: "Contacts",
    description: "Review and respond to incoming customer inquiries.",
  },
  settings: {
    group: "System",
    title: "Site Settings",
    description: "Configure brand identity, currency, contact info, and SEO defaults.",
  },
};

export default async function AdminModulePage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const meta = MODULE_META[section] ?? {
    group: "Admin Module",
    title: section.replace(/-/g, " "),
    description: "This module workspace is ready to be connected to its backend API.",
  };
  const moduleKey = SECTION_MODULE_KEYS[section] ?? "site_settings";

  return (
    <PermissionGate moduleKey={moduleKey}>
    <div className="rounded-xl border border-ink/8 bg-white p-6 shadow-[0_6px_24px_rgba(24,34,45,0.04)] sm:p-8">
      <div className="border-b border-border pb-5">
        <p className="text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
          {meta.group}
        </p>
        <h1 className="mt-1.5 text-2xl font-medium capitalize text-ink">{meta.title}</h1>
        <p className="mt-1 text-sm text-muted">{meta.description}</p>
      </div>

      <div className="mt-8 flex flex-col items-center justify-center rounded-lg border border-dashed border-ink/15 bg-nav/40 px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-white text-ink shadow-xs">
          <Layers className="size-5" />
        </div>
        <h2 className="mt-4 text-base font-medium text-ink">
          {meta.title} Workspace Ready
        </h2>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-muted">
          The route, sidebar navigation, and TanStack Query architecture are wired. Add the backend{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-ink">/api/v1/{section}</code>{" "}
          endpoints whenever you&apos;re ready to populate this module.
        </p>
        <Link
          href="/admin"
          className="mt-5 inline-flex items-center gap-1.5 rounded-md bg-ink px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
        >
          <ArrowLeft className="size-3.5" />
          Back to Dashboard
        </Link>
      </div>
    </div>
    </PermissionGate>
  );
}
