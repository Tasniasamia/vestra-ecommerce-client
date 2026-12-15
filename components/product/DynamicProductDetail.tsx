"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Loader2, Package } from "lucide-react";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useLooks, useProductDetail } from "@/hooks/api/use-catalog";
import type { Look } from "@/components/hero/data";
import type { ProductDetail } from "@/lib/product-details";
import SpinProductDetail from "./SpinProductDetail";
import ProductLikesAndComments from "./ProductLikesAndComments";

interface DynamicProductDetailProps {
  slug: string;
}

export default function DynamicProductDetail({ slug }: DynamicProductDetailProps) {
  const { localize } = usePreferences();
  const { data: product, isLoading, isError } = useProductDetail(slug);
  const { data: looks = [] } = useLooks(false);

  const detail: ProductDetail | null = useMemo(() => {
    if (!product) return null;

    const localizedName = localize(product.name) || product.slug;
    const localizedDesc = localize(product.description) || localize(product.title);
    const effectivePrice = product.discount_price ?? product.price;
    const thumbUrl = product.thumbnail_url;

    const matchingLook = looks.find((l) => l.products.some((p) => p.id === product.id));
    const secondaryImage =
      matchingLook?.image_url ||
      product.images?.find((img) => img.url && img.url !== thumbUrl)?.url ||
      thumbUrl;

    const mappedProduct: ProductDetail["product"] = {
      id: product.slug,
      name: localizedName,
      vendor: "VESTRA",
      type: product.subcategory || product.product_type || "Collection",
      price: effectivePrice,
      legend: product.product_type === "Shoes" ? "Shoe size" : "Size",
      image: thumbUrl,
      h400: 520,
      h160: 208,
      url: `/product/${product.slug}`,
      variants: (product.variants?.length
        ? product.variants
        : [{ id: "m", size: "M", stock: 10, available: true }]
      ).map((v, idx) => ({
        id: product.id * 100 + idx,
        a: v.available,
        o: [v.size] as [string],
      })),
    };

    const mappedLook: Look = {
      key: matchingLook ? `look-${matchingLook.id}` : `prod-${product.id}`,
      name: matchingLook ? localize(matchingLook.name) : localizedName,
      description: matchingLook ? localize(matchingLook.title) : localizedDesc,
      src640: secondaryImage,
      src1080: secondaryImage,
      pieces: [],
    };

    const dbAccordion = product.detailed_info?.accordion ?? [];
    const attrEntries = Object.entries(product.attributes ?? {});
    const accordion = [
      ...(dbAccordion.length > 0
        ? dbAccordion
        : [
            {
              title: "Description",
              body: localizedDesc || `${localizedName} from the VESTRA collection.`,
            },
          ]),
      ...(attrEntries.length > 0
        ? [
            {
              title: "Specifications",
              body: attrEntries.map(([k, v]) => `${k}: ${v}`).join(" · "),
            },
          ]
        : []),
    ];

    const dbHotspots = product.detailed_info?.hotspots ?? [];
    const hotspots = dbHotspots.map((h) => ({
      x: h.left > 1 ? h.left / 100 : h.left,
      y: h.top > 1 ? h.top / 100 : h.top,
      title: h.label,
      body: h.copy,
    }));

    const categoryLabel =
      (product.category_name ? localize(product.category_name) : "") ||
      product.product_type ||
      "COLLECTION";

    return {
      product: mappedProduct,
      looks: [mappedLook],
      categoryLabel: categoryLabel.toUpperCase(),
      badge: product.detailed_info?.badge || "NEW SEASON",
      fitNote: product.detailed_info?.fit_note || "Relaxed architectural fit. True to size.",
      accordion,
      hotspots,
    };
  }, [product, looks, localize]);

  if (isLoading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-bg pt-24 text-sm text-muted">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading product...
      </div>
    );
  }

  if (isError || !product || !detail) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-bg px-6 pt-24 text-center">
        <Package className="h-12 w-12 text-muted" />
        <h1 className="mt-4 text-2xl font-medium text-ink">Product Not Found</h1>
        <p className="mt-2 max-w-md text-sm text-muted">
          This piece may have been disabled or removed from our catalog.
        </p>
        <Link
          href="/product"
          className="mt-6 rounded-full bg-ink px-6 py-2.5 text-xs font-medium tracking-wider text-white uppercase"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  return (
    <>
      <SpinProductDetail detail={detail} />

      <div className="w-full bg-bg pb-24 text-ink">
        <div className="container-vestra">
          <ProductLikesAndComments
            productIdOrSlug={product.id}
            initialLikesCount={product.likes_count}
          />
        </div>
      </div>
    </>
  );
}
