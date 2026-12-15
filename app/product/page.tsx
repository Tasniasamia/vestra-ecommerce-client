import { Suspense } from "react";
import type { Metadata } from "next";
import PageBanner from "@/components/ui/PageBanner";
import ProductCatalog from "@/components/product/ProductCatalog";
import { PRODUCTS } from "@/components/hero/data";

export const metadata: Metadata = {
  title: "All Pieces",
  description:
    "Browse the VESTRA menswear outerwear, knitwear, essentials, hoodies, and footwear catalog powered by live inventory.",
};

export default function ProductsPage() {
  return (
    <>
      <PageBanner
        eyebrow="Collections"
        title="Archive Catalog."
        subtitle="Filter VESTRA outerwear, heavyweight knitwear, hoodies, essentials, and footwear by category, price range, and rating."
        crumb="Products"
        image={PRODUCTS[0].image}
        isLook={false}
        tag="Catalog · 02"
      />
      <Suspense fallback={null}>
        <ProductCatalog />
      </Suspense>
    </>
  );
}
