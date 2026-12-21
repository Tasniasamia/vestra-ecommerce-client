import type { Metadata } from "next";
import DynamicProductDetail from "@/components/product/DynamicProductDetail";

// Product slugs are unknown at build time, so route hooks like `usePathname()`
// in the storefront chrome cannot resolve during prerender.
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const readable = slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");
  return {
    title: `${readable} — VESTRA`,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <DynamicProductDetail slug={slug} />;
}
