"use client";

import Link from "next/link";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import PageBanner from "@/components/ui/PageBanner";
import { ItemVariantMeta } from "@/components/product/ItemVariantMeta";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import {
  useCart,
  useRemoveCartItem,
  useUpdateCartItem,
} from "@/hooks/api/use-cart";
import { getApiErrorMessage } from "@/lib/api/client";
import { getStoredTokens, isRefreshTokenExpired } from "@/lib/api/token-storage";

export default function CartPage() {
  const { localize, formatPrice } = usePreferences();
  const loggedIn = Boolean(getStoredTokens() && !isRefreshTokenExpired());
  const { data: cart, isLoading, isFetching } = useCart(loggedIn);
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const busy = updateItem.isPending || removeItem.isPending;

  return (
    <div>
      <PageBanner
        eyebrow="VESTRA"
        title="Your cart"
        subtitle="Review items, update quantities, then continue to checkout."
        crumb="Cart"
      />

      <div className="mx-auto max-w-5xl px-4 py-10">
        {!loggedIn ? (
          <div className="rounded-2xl border border-border bg-white p-8 text-center">
            <p className="text-sm text-muted">Sign in as a customer to view your cart.</p>
            <Link
              href="/login"
              className="mt-5 inline-flex rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-white"
            >
              Sign in
            </Link>
          </div>
        ) : isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading cart...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-white p-8 text-center">
            <p className="text-sm text-muted">Your cart is empty.</p>
            <Link
              href="/product"
              className="mt-5 inline-flex rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-white"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <ul className="space-y-3">
              {items.map((item) => {
                const name = localize(item.product_name) || item.product_slug || "Product";
                const line = item.unit_price * item.quantity;
                return (
                  <li
                    key={item.id}
                    className="flex gap-4 rounded-2xl border border-border bg-white p-4"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.product_thumbnail || "/demo-assets/products/source-hoodie.webp"}
                      alt=""
                      className="h-24 w-20 shrink-0 rounded-xl object-cover bg-ink/5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="m-0 text-sm font-medium text-ink">{name}</p>
                          <ItemVariantMeta
                            size={item.size}
                            color={item.color}
                            className="mt-1.5"
                          />
                          <p className="m-0 mt-1.5 text-sm text-ink">
                            {formatPrice(item.unit_price)}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                          aria-label="Remove item"
                          onClick={() =>
                            removeItem.mutate(item.id, {
                              onError: (err) => toast.error(getApiErrorMessage(err)),
                            })
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center gap-1 rounded-lg border border-border">
                          <button
                            type="button"
                            disabled={busy || item.quantity <= 1}
                            className="grid h-8 w-8 place-items-center disabled:opacity-40"
                            aria-label="Decrease quantity"
                            onClick={() =>
                              updateItem.mutate(
                                { itemId: item.id, quantity: Math.max(1, item.quantity - 1) },
                                { onError: (err) => toast.error(getApiErrorMessage(err)) },
                              )
                            }
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[1.75rem] text-center text-sm font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={busy}
                            className="grid h-8 w-8 place-items-center disabled:opacity-40"
                            aria-label="Increase quantity"
                            onClick={() =>
                              updateItem.mutate(
                                { itemId: item.id, quantity: item.quantity + 1 },
                                { onError: (err) => toast.error(getApiErrorMessage(err)) },
                              )
                            }
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold">{formatPrice(line)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="h-fit rounded-2xl border border-border bg-white p-5 sm:p-6">
              <h2 className="text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
                Summary
              </h2>
              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-muted">
                  Subtotal {isFetching ? "(updating...)" : ""}
                </span>
                <span className="font-semibold">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-2 text-[11px] text-muted">
                Shipping and discounts are calculated at checkout.
              </p>
              <Link
                href="/checkout"
                className="mt-5 flex w-full items-center justify-center rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white hover:bg-ink/90"
              >
                Proceed to checkout
              </Link>
              <Link
                href="/product"
                className="mt-2 flex w-full items-center justify-center rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-ink hover:bg-nav"
              >
                Continue shopping
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
