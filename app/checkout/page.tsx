"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  authLabelClass,
  getAuthInputClass,
} from "@/components/auth/AuthShell";
import { CountrySelect } from "@/components/auth/CountrySelect";
import { PhoneNumberInput } from "@/components/auth/PhoneNumberInput";
import PageBanner from "@/components/ui/PageBanner";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useMe } from "@/hooks/api/use-auth";
import { useCart, useCheckout } from "@/hooks/api/use-cart";
import { useValidateCoupon } from "@/hooks/api/use-coupons";
import { usePaymentMethods } from "@/hooks/api/use-payment-settings";
import { getApiErrorMessage } from "@/lib/api/client";
import { getStoredTokens, isRefreshTokenExpired } from "@/lib/api/token-storage";
import type { CheckoutPayload } from "@/lib/api/types";

export default function CheckoutPage() {
  const router = useRouter();
  const { localize, formatPrice } = usePreferences();
  const loggedIn = Boolean(getStoredTokens() && !isRefreshTokenExpired());
  const { data: me } = useMe(loggedIn);
  const { data: cart, isLoading: cartLoading } = useCart(loggedIn);
  const { data: methods = [], isLoading: methodsLoading } = usePaymentMethods(false);
  const checkout = useCheckout();
  const validateCoupon = useValidateCoupon();

  const enabledMethods = useMemo(
    () => methods.filter((m) => Boolean(m.enable)),
    [methods],
  );

  const [methodId, setMethodId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [discount, setDiscount] = useState(0);

  useEffect(() => {
    if (!me?.user) return;
    setName((v) => v || me.user.full_name || "");
    setEmail((v) => v || me.user.email || "");
    setPhone((v) => v || me.user.phone || "");
    setAddress((v) => v || me.user.address || "");
    setCity((v) => v || me.user.city || "");
    setCountry((v) => v || me.user.country || "");
  }, [me]);

  // Default first enabled payment method
  useEffect(() => {
    if (enabledMethods.length === 0) return;
    if (methodId != null) {
      const stillValid = enabledMethods.some((m) => Number(m.id) === Number(methodId));
      if (stillValid) return;
    }
    setMethodId(Number(enabledMethods[0].id));
  }, [enabledMethods, methodId]);

  if (!loggedIn) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-semibold">Checkout</h1>
        <p className="mt-2 text-sm text-muted">Please sign in as a customer to checkout.</p>
        <Link href="/login" className="mt-6 inline-flex rounded-xl bg-ink px-5 py-2.5 text-sm text-white">
          Sign in
        </Link>
      </div>
    );
  }

  const items = cart?.items ?? [];
  const subtotal = cart?.subtotal ?? 0;
  const total = Math.max(0, subtotal - discount);
  const selectedId = methodId != null ? Number(methodId) : null;

  const onApplyCoupon = () => {
    const code = couponInput.trim();
    if (!code) {
      toast.error("Enter a coupon code.");
      return;
    }
    validateCoupon.mutate(
      { code, subtotal },
      {
        onSuccess: (data) => {
          setAppliedCode(data.coupon.code);
          setDiscount(data.discount);
          toast.success(
            `Coupon ${data.coupon.code} applied (−${formatPrice(data.discount)})`,
          );
        },
        onError: (err) => {
          setAppliedCode("");
          setDiscount(0);
          toast.error(getApiErrorMessage(err));
        },
      },
    );
  };

  const onPay = () => {
    if (!items.length) {
      toast.error("Cart is empty.");
      return;
    }
    console.log("selectedId", selectedId)
    const pmId = selectedId != null ? Number(selectedId) : NaN;
    if (!Number.isFinite(pmId) || pmId <= 0) {
      toast.error("Select a payment method.");
      return;
    }

    const payload: CheckoutPayload = {
      payment_method_id: pmId,
      customer_name: name.trim() || undefined,
      customer_email: email.trim() || undefined,
      customer_phone: phone.trim() || undefined,
      shipping_address: address.trim() || undefined,
      shipping_city: city.trim() || undefined,
      shipping_country: country.trim() || undefined,
      coupon_code: appliedCode.trim() ? appliedCode.trim() : undefined,
    };

    // Debug: Network tab-এ body দেখো — payment_method_id > 0 হতে হবে
    console.log("checkout payload", payload);

    checkout.mutate(payload, {
      onSuccess: (res) => {
        toast.success(res.message || "Order created.");
        const redirect = res.data?.payment?.redirect_url;
        const orderNumber = res.data?.order?.order_number;
        if (res.data?.payment?.mode === "cod") {
          router.push(`/checkout/pay?order=${orderNumber}&status=success`);
          return;
        }
        if (redirect) {
          router.push(redirect);
          return;
        }
        router.push(`/checkout/pay?order=${orderNumber}`);
      },
      onError: (err) => toast.error(getApiErrorMessage(err)),
    });
  };

  return (
    <div>
      <PageBanner
        eyebrow="VESTRA"
        title="Checkout"
        subtitle="Review your bag, apply a coupon if you have one, and complete payment."
        crumb="Checkout"
      />

      <div className="mx-auto max-w-5xl px-4 py-10">
        {cartLoading || methodsLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-nav p-8 text-center">
            <p className="text-sm text-muted">Your cart is empty.</p>
            <Link href="/shop" className="mt-4 inline-flex text-sm font-medium underline">
              Continue shopping
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-6">
              <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
                <h2 className="mb-4 text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
                  Contact & shipping
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={authLabelClass}>Full name</label>
                    <input
                      className={getAuthInputClass()}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className={authLabelClass}>Email</label>
                    <input
                      type="email"
                      className={getAuthInputClass()}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label className={authLabelClass}>Phone</label>
                    <PhoneNumberInput value={phone} onChange={setPhone} />
                  </div>
                  <div>
                    <label className={authLabelClass}>Country</label>
                    <CountrySelect value={country} onChange={setCountry} />
                  </div>
                  <div>
                    <label className={authLabelClass}>City</label>
                    <input
                      className={getAuthInputClass()}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={authLabelClass}>Address</label>
                    <input
                      className={getAuthInputClass()}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street address"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
                <h2 className="mb-4 text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
                  Payment method
                </h2>
                {enabledMethods.length === 0 ? (
                  <p className="text-sm text-muted">
                    No payment methods enabled. Ask admin to enable one.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {enabledMethods.map((m) => {
                      const id = Number(m.id);
                      const active = selectedId === id;
                      return (
                        <label
                          key={id}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 transition ${
                            active
                              ? "border-ink bg-ink/[0.03] ring-1 ring-ink/20"
                              : "border-border hover:bg-nav"
                          }`}
                        >
                          <input
                            type="radio"
                            name="pm"
                            className="size-4 accent-[#18222D]"
                            checked={active}
                            onChange={() => setMethodId(id)}
                          />
                          {m.logo_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={m.logo_url}
                              alt=""
                              className="h-8 w-12 rounded object-contain bg-white"
                            />
                          ) : (
                            <span className="grid h-8 w-12 place-items-center rounded bg-ink/10 text-[10px] font-semibold uppercase">
                              {String(m.code).slice(0, 3)}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="m-0 text-sm font-medium text-ink">{m.name}</p>
                            <p className="m-0 text-[11px] uppercase tracking-wide text-muted">
                              {m.code}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>

            <aside className="h-fit space-y-4 rounded-2xl border border-border bg-white p-5 sm:p-6">
              <h2 className="text-[0.68rem] font-medium tracking-[0.18em] text-muted uppercase">
                Order summary
              </h2>
              <ul className="space-y-3">
                {items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 text-sm">
                    <span className="text-muted">
                      {localize(item.product_name) || item.product_slug} ×{item.quantity}
                    </span>
                    <span className="font-medium">
                      {formatPrice(item.unit_price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="space-y-2 border-t border-border pt-4">
                <label className={authLabelClass}>
                  Coupon code <span className="font-normal text-muted">(optional)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    className={getAuthInputClass()}
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code if you have one"
                  />
                  <button
                    type="button"
                    onClick={onApplyCoupon}
                    disabled={validateCoupon.isPending || !couponInput.trim()}
                    className="shrink-0 rounded-xl border border-ink/15 bg-nav px-4 text-sm font-medium text-ink hover:bg-bg disabled:opacity-50"
                  >
                    {validateCoupon.isPending ? "..." : "Apply"}
                  </button>
                </div>
                {appliedCode ? (
                  <div className="flex items-center justify-between text-xs text-emerald-700">
                    <span>
                      Applied: <strong>{appliedCode}</strong>
                    </span>
                    <button
                      type="button"
                      className="underline"
                      onClick={() => {
                        setAppliedCode("");
                        setDiscount(0);
                        setCouponInput("");
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted">No coupon needed to place an order.</p>
                )}
              </div>

              <div className="space-y-1.5 border-t border-border pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>−{formatPrice(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-semibold">
                  <span>Total</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

              {/* Only disable while submitting or empty cart — not for coupon */}
              <button
                type="button"
                disabled={checkout.isPending || items.length === 0}
                onClick={onPay}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
              >
                {checkout.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Place order
              </button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}