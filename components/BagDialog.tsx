"use client";

import Link from "next/link";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ItemVariantMeta } from "@/components/product/ItemVariantMeta";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import {
  useCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from "@/hooks/api/use-cart";
import { getApiErrorMessage } from "@/lib/api/client";
import { getStoredTokens, isRefreshTokenExpired } from "@/lib/api/token-storage";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function BagDialog({ open, onClose }: Props) {
  const { localize, formatPrice } = usePreferences();
  const loggedIn = Boolean(getStoredTokens() && !isRefreshTokenExpired());
  const { data: cart, isLoading } = useCart(open && loggedIn);
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();

  if (!open) return null;

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/40 p-4 backdrop-blur-[3px] sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bag-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[88dvh] w-full max-w-lg overflow-auto rounded-2xl border border-border bg-nav p-5 text-ink shadow-xl sm:p-6">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id="bag-title" className="m-0 text-xl font-semibold tracking-tight">
            Your cart
          </h2>
          <button
            type="button"
            aria-label="Close cart"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full text-2xl leading-none text-muted hover:bg-ink/5"
          >
            x
          </button>
        </div>

        {!loggedIn ? (
          <div className="space-y-4 py-6 text-center">
            <p className="text-sm text-muted">Sign in to save items and checkout.</p>
            <Link
              href="/login"
              onClick={onClose}
              className="inline-flex rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-white"
            >
              Sign in
            </Link>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading cart...
          </div>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            Your cart is empty. Add a product to continue.
          </p>
        ) : (
          <div className="space-y-4">
            <ul className="space-y-3">
              {items.map((item) => {
                const name = localize(item.product_name) || item.product_slug || "Product";
                const line = item.unit_price * item.quantity;
                return (
                  <li
                    key={item.id}
                    className="flex gap-3 rounded-xl border border-border/80 bg-white/60 p-3"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.product_thumbnail || "/demo-assets/products/source-hoodie.webp"}
                      alt=""
                      className="h-16 w-14 rounded-lg object-cover bg-ink/5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="m-0 text-sm font-medium leading-snug">{name}</p>
                          <ItemVariantMeta
                            size={item.size}
                            color={item.color}
                            className="mt-1.5"
                          />
                        </div>
                        <button
                          type="button"
                          className="rounded-md p-1 text-rose-600 hover:bg-rose-50"
                          onClick={() =>
                            removeItem.mutate(item.id, {
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            })
                          }
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center gap-1 rounded-lg border border-border">
                          <button
                            type="button"
                            className="grid h-7 w-7 place-items-center"
                            onClick={() =>
                              updateItem.mutate({
                                itemId: item.id,
                                quantity: Math.max(0, item.quantity - 1),
                              })
                            }
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[1.5rem] text-center text-xs font-medium">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="grid h-7 w-7 place-items-center"
                            onClick={() =>
                              updateItem.mutate({
                                itemId: item.id,
                                quantity: item.quantity + 1,
                              })
                            }
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="text-sm font-medium">{formatPrice(line)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-border pt-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Subtotal</span>
                <span className="font-semibold">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-1 text-[11px] text-muted">
                Shipping and taxes calculated at checkout.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                href="/checkout"
                onClick={onClose}
                className="inline-flex flex-1 items-center justify-center rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-white hover:bg-ink/90"
              >
                Checkout
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex flex-1 items-center justify-center rounded-xl border border-border px-4 py-2.5 text-sm font-medium"
              >
                Continue shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
