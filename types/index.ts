export type ProductCategory = "jackets" | "coats" | "parkas" | "vests" | "shells";

export type Size = "XS" | "S" | "M" | "L" | "XL" | "XXL";

export interface ProductImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  category: ProductCategory;
  images: ProductImage[];
  colors: ProductColor[];
  sizes: Size[];
  isNew?: boolean;
  isFeatured?: boolean;
}

export interface NavItem {
  label: string;
  href: string;
}
