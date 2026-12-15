"use client";

/* eslint-disable @next/next/no-img-element -- existing remote Hero studio product cut-outs */

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useBag } from "@/lib/bag";
import { useAddToCart } from "@/hooks/api/use-cart";
import { useMe } from "@/hooks/api/use-auth";
import { getApiErrorMessage } from "@/lib/api/client";
import { getStoredTokens, isRefreshTokenExpired } from "@/lib/api/token-storage";
import type { Product } from "@/components/hero/data";
import { easeVestra } from "@/lib/motion";
import { toast } from "sonner";

export interface FeaturedProductItem {
  product: Product;
  category_name: string;
  short_description: string;
  stock_quantity: number;
  rating?: number;
  /** NeonDB product id for API cart */
  dbProductId?: number;
}

interface ProductCardProps {
  item: FeaturedProductItem;
  active?: boolean;
  onSelect?: () => void;
}

export default function ProductCard({ item, active = false, onSelect }: ProductCardProps) {
  const { product, category_name, short_description, stock_quantity, dbProductId } = item;
  const { formatPrice } = usePreferences();
  const bag = useBag();
  const addToCart = useAddToCart();
  const loggedIn = Boolean(getStoredTokens() && !isRefreshTokenExpired());
  const { data: meData } = useMe(loggedIn);
  const isCustomer = meData?.user?.role === "customer";

  const [liked, setLiked] = useState(false);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const decrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    setQty((q) => Math.max(1, q - 1));
  };

  const increment = (e: React.MouseEvent) => {
    e.stopPropagation();
    setQty((q) => Math.min(stock_quantity, q + 1));
  };

  const toggleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLiked((v) => !v);
  };

  const handleAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (adding || stock_quantity === 0) return;
    const defaultVariant = product.variants[0];
    setAdding(true);
    try {
      if (loggedIn && !isCustomer) {
        toast.error("Only customer accounts can add products to cart.");
        return;
      }
      if (loggedIn && dbProductId) {
        const size =
          defaultVariant && Array.isArray((defaultVariant as { o?: string[] }).o)
            ? String((defaultVariant as { o?: string[] }).o?.[0] ?? "")
            : "";
        await addToCart.mutateAsync({
          product_id: dbProductId,
          quantity: qty,
          size,
          variant_id: defaultVariant ? String(defaultVariant.id) : "",
        });
        toast.success("Added to cart");
      } else if (loggedIn && !dbProductId) {
        toast.error("Sign in and open product page to add this item.");
      } else {
        if (!defaultVariant) return;
        await bag.add(Array.from({ length: qty }, () => ({ id: defaultVariant.id, quantity: 1 })));
      }
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  return (
    <motion.article
      layout
      onClick={onSelect}
      transition={{ duration: 0.55, ease: easeVestra }}
      className={`group relative flex flex-col pt-20 select-none ${
        onSelect && !active ? "cursor-pointer" : ""
      }`}
    >
      {/* Floating product cut-out rising above the top edge of the card */}
      <Link
        href={`/product/${product.id}`}
        onClick={(e) => e.stopPropagation()}
        aria-label={`View ${product.name}`}
        className="relative z-20 mx-auto -mb-24 flex h-52 w-48 items-end justify-center sm:h-56 sm:w-52"
      >
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          draggable={false}
          className={`h-full w-full object-contain object-bottom drop-shadow-[0_18px_22px_rgba(24,34,45,0.18)] transition-transform duration-500 ease-vestra ${
            active ? "scale-105 group-hover:scale-110" : "scale-95 group-hover:scale-100"
          }`}
        />
      </Link>

      {/* Card body (deep ink when active/centered, crisp nav/white when side card) */}
      <div
        className={`relative z-10 flex flex-1 flex-col rounded-[12px] border px-6 pt-28 pb-6 text-center transition-all duration-500 ease-vestra sm:px-7 sm:pb-7 ${
          active
            ? "border-ink bg-ink text-white shadow-[0_24px_48px_-24px_rgba(24,34,45,0.45)]"
            : "border-border bg-nav text-ink hover:bg-white"
        }`}
      >
        {/* Top row inside card: category_name + Like button */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`text-[10px] font-medium tracking-[0.16em] uppercase ${
              active ? "text-bg/75" : "text-muted"
            }`}
          >
            {category_name}
          </span>

          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={toggleLike}
            aria-pressed={liked}
            aria-label={liked ? `Remove ${product.name} from saved` : `Like ${product.name}`}
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors duration-300 ease-vestra ${
              active
                ? liked
                  ? "border-white bg-white text-ink"
                  : "border-white/20 text-white/80 hover:border-white hover:text-white"
                : liked
                  ? "border-ink bg-ink text-white"
                  : "border-border text-muted hover:border-ink/30 hover:text-ink"
            }`}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill={liked ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 20.25s-7.25-4.35-7.25-10.2A4.3 4.3 0 0 1 9 5.75c1.38 0 2.6.68 3 1.75.4-1.07 1.62-1.75 3-1.75a4.3 4.3 0 0 1 4.25 4.3c0 5.85-7.25 10.2-7.25 10.2Z" />
            </svg>
          </motion.button>
        </div>

        {/* Product title / name */}
        <Link
          href={`/product/${product.id}`}
          onClick={(e) => e.stopPropagation()}
          className={`text-[19px] leading-snug font-medium tracking-[-0.02em] transition-opacity duration-300 hover:opacity-75 ${
            active ? "text-white" : "text-ink"
          }`}
        >
          {product.name}
        </Link>

        {/* Short description */}
        <p
          className={`mx-auto mt-2 line-clamp-2 max-w-[28ch] text-[12.5px] leading-[1.55] ${
            active ? "text-bg/75" : "text-muted"
          }`}
        >
          {short_description}
        </p>

        {/* Stock quantity, optional rating & Price row */}
        <div
          className={`mt-5 flex items-center justify-center gap-3.5 border-t pt-4 ${
            active ? "border-white/12" : "border-border"
          }`}
        >
          <span
            className={`text-[11.5px] tracking-[0.02em] tabular-nums ${
              active ? "text-bg/75" : "text-muted"
            }`}
          >
            {stock_quantity} in stock
          </span>
          {typeof item.rating === "number" && (
            <>
              <span aria-hidden="true" className={`h-3 w-px ${active ? "bg-white/20" : "bg-ink/15"}`} />
              <span
                className={`inline-flex items-center gap-1 text-[11.5px] font-medium tabular-nums ${
                  active ? "text-white" : "text-ink"
                }`}
              >
                <span aria-hidden="true">★</span>
                {item.rating.toFixed(1)}
              </span>
            </>
          )}
          <span
            aria-hidden="true"
            className={`h-3 w-px ${active ? "bg-white/20" : "bg-ink/15"}`}
          />
          <span
            className={`text-[18px] font-medium tracking-[-0.02em] tabular-nums ${
              active ? "text-white" : "text-ink"
            }`}
          >
            {formatPrice(product.price, "USD")}
          </span>
        </div>

        {/* Bottom controls: Quantity stepper (- 1 +) + Add to cart pill */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div
            className={`inline-flex h-10 items-center rounded-full border px-1.5 ${
              active ? "border-white/20 text-white" : "border-border bg-white text-ink"
            }`}
          >
            <button
              type="button"
              onClick={decrement}
              disabled={qty <= 1}
              aria-label="Decrease quantity"
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-sm transition-opacity disabled:cursor-default disabled:opacity-35"
            >
              −
            </button>
            <span className="min-w-6 text-center text-xs font-medium tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={increment}
              disabled={qty >= stock_quantity}
              aria-label="Increase quantity"
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-full text-sm transition-opacity disabled:cursor-default disabled:opacity-35"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={adding}
            className={`btn-primary flex-1 cursor-pointer rounded-full px-5 py-2.5 text-[11.5px] font-medium tracking-[0.06em] uppercase transition-colors duration-300 ease-vestra disabled:opacity-60 ${
              active ? "bg-white text-ink" : "bg-ink text-white"
            }`}
          >
            {added ? "Added" : adding ? "Adding..." : "Add to cart"}
          </button>
        </div>
      </div>
    </motion.article>
  );
}
