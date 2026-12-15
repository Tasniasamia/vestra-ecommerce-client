import { PRODUCTS } from "@/components/hero/data";
import type { FeaturedProductItem } from "@/components/ProductCard";

export interface CatalogItem extends FeaturedProductItem {
  rating: number; // 1..5
  reviews: number;
  isBestSeller?: boolean;
  isNew?: boolean;
}

export const CATALOG_CATEGORIES = ["Outerwear", "Knitwear", "Footwear", "Essentials"] as const;
export type CatalogCategory = (typeof CATALOG_CATEGORIES)[number];

export const CATALOG_ITEMS: CatalogItem[] = [
  {
    product: PRODUCTS[0],
    category_name: "Footwear",
    short_description: "Low-top architectural runner in ice-grey nubuck with sculpted dark-espresso trim.",
    stock_quantity: 14,
    rating: 4.9,
    reviews: 42,
    isBestSeller: true,
  },
  {
    product: PRODUCTS[4],
    category_name: "Outerwear",
    short_description: "Heavyweight 460 gsm loopback hoodie with structured drop shoulders and matte finish.",
    stock_quantity: 9,
    rating: 5.0,
    reviews: 56,
    isBestSeller: true,
    isNew: true,
  },
  {
    product: PRODUCTS[5],
    category_name: "Knitwear",
    short_description: "Bottle-green varsity fleece hoodie engineered for calm studio drape and warmth.",
    stock_quantity: 6,
    rating: 4.6,
    reviews: 24,
    isNew: true,
  },
  {
    product: PRODUCTS[3],
    category_name: "Footwear",
    short_description: "Tumbled white leather court silhouette paired with textured stone overlays.",
    stock_quantity: 11,
    rating: 4.7,
    reviews: 31,
    isBestSeller: true,
    isNew: true,
  },
  {
    product: PRODUCTS[1],
    category_name: "Essentials",
    short_description: "280 gsm combed organic cotton tee with boxy shoulder pitch and rib collar.",
    stock_quantity: 22,
    rating: 4.4,
    reviews: 63,
    isBestSeller: true,
  },
  {
    product: PRODUCTS[2],
    category_name: "Knitwear",
    short_description: "Mineral-beige heavyweight crewneck garment-dyed for a soft ice-stone handfeel.",
    stock_quantity: 8,
    rating: 3.9,
    reviews: 17,
  },
  {
    product: PRODUCTS[6],
    category_name: "Outerwear",
    short_description: "Heather-grey studio hoodie with double-layer hood and brushed loopback interior.",
    stock_quantity: 12,
    rating: 4.2,
    reviews: 29,
  },
  {
    product: PRODUCTS[7],
    category_name: "Footwear",
    short_description: "Minimal matte obsidian calfskin low-top set over a crisp chalk cupsole.",
    stock_quantity: 5,
    rating: 3.6,
    reviews: 14,
  },
];

export const PRICE_MIN = 0;
export const PRICE_MAX = 250;
