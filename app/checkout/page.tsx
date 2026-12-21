"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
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
import { useCart } from "@/hooks/api/use-cart";
import { useCheckout } from "@/hooks/api/use-orders";
import { useValidateCoupon } from "@/hooks/api/use-coupons";
import { usePaymentMethods } from "@/hooks/api/use-payment-settings";
import { grantPaymentFlowCookie } from "@/lib/api/auth-cookies";
import { getApiErrorMessage, getApiErrorResponse } from "@/lib/api/client";
import { getStoredTokens, isRefreshTokenExpired } from "@/lib/api/token-storage";
import type { CheckoutPayload } from "@/lib/api/types";
import { rememberPendingPayment } from "@/lib/payments";

const subscribeToClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

type ProfileField = "name" | "email" | "phone" | "address" | "city" | "country";

export default function CheckoutPage() {
  const router = useRouter();
  const { localize, formatPrice } = usePreferences();
  // Auth lives in localStorage, so the server can't know it. Resolve on the client after
  // hydration to keep the server HTML and first client render identical.
  const isClient = useSyncExternalStore(subscribeToClient, getClientSnapshot, getServerSnapshot);
  const loggedIn = isClient && Boolean(getStoredTokens() && !isRefreshTokenExpired());
  const { data: me } = useMe(loggedIn);
  const { data: cart, isLoading: cartLoading } = useCart(loggedIn);
  const { data: methods = [], isLoading: methodsLoading } = usePaymentMethods(false);
  const checkout = useCheckout();
  const validateCoupon = useValidateCoupon();

  const enabledMethods = useMemo(
    () =>
      methods.filter((m) => {
        const id = Number(m.id);
        return Boolean(m.enable) && Number.isFinite(id) && id > 0;
      }),
    [methods],
  );

  const [methodId, setMethodId] = useState<number | null>(null);

  // Contact fields start from the profile and keep any user edits as overrides, so the form
  // fills in as soon as `me` loads without syncing state inside an effect.
  const [profileDraft, setProfileDraft] = useState<Partial<Record<ProfileField, string>>>({});
  const setProfileField = (field: ProfileField, value: string) =>
    setProfileDraft((prev) => ({ ...prev, [field]: value }));

  const user = me?.user;
  const name = profileDraft.name ?? user?.full_name ?? "";
  const email = profileDraft.email ?? user?.email ?? "";
  const phone = profileDraft.phone ?? user?.phone ?? "";
  const address = profileDraft.address ?? user?.address ?? "";
  const city = profileDraft.city ?? user?.city ?? "";
  const country = profileDraft.country ?? user?.country ?? "";

  const [couponInput, setCouponInput] = useState("");
  const [appliedCode, setAppliedCode] = useState("");
  const [discount, setDiscount] = useState(0);
  const [failedOrder, setFailedOrder] = useState<string | null>(null);

  // Default to the first enabled payment method; an explicit choice wins while it stays valid.
  const selectedId = useMemo(() => {
    const requested = methodId != null ? Number(methodId) : null;
    if (requested != null && enabledMethods.some((m) => Number(m.id) === requested)) {
      return requested;
    }
    return enabledMethods.length > 0 ? Number(enabledMethods[0].id) : null;
  }, [enabledMethods, methodId]);

  if (!isClient) {
    return (
      <div className="mx-auto flex min-h-[45vh] max-w-lg items-center justify-center px-4">
        <Loader2 className="h-5 w-5 animate-spin text-muted" />
      </div>
    );
  }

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
            `Coupon ${data.coupon.code} applied (−${formatPrice(data.discount, "USD")})`,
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
    const pmId = selectedId != null ? Number(selectedId) : NaN;
    if (!Number.isFinite(pmId) || pmId <= 0) {
      toast.error("Select a payment method.");
      return;
    }

    setFailedOrder(null);

    const payload: CheckoutPayload = {
      payment_method_id: pmId,
      customer_name: name.trim() || undefined,
      customer_email: email.trim() || undefined,
      customer_phone: phone.trim() || undefined,
      shipping_address: address.trim() || undefined,
      shipping_city: city.trim() || undefined,
      shipping_country: country.trim() || undefined,
      currency: "USD",
      coupon_code: appliedCode.trim() ? appliedCode.trim() : undefined,
    };

    checkout.mutate(payload, {
      onSuccess: (res) => {
        const order = res.data?.order;
        const payment = res.data?.payment;
        const orderNumber = order?.order_number;
        const redirect = payment?.redirect_url;

        // Cash on Delivery: the order is placed and payment stays unpaid until delivery.
        // The success page shows an "Order has been placed" popup without claiming payment.
        if (payment?.mode === "cod" || order?.payment_method_code === "cod") {
          router.push(
            orderNumber
              ? `/payment/success?order=${encodeURIComponent(orderNumber)}&method=cod`
              : "/user/orders",
          );
          return;
        }

        // Online gateways (Stripe / SSLCommerz): leave the SPA for the gateway-hosted page.
        if (redirect) {
          grantPaymentFlowCookie();
          rememberPendingPayment({
            orderNumber: orderNumber ?? null,
            orderId: order?.id ?? null,
            method: payment?.mode ?? payment?.payment_method ?? null,
          });
          toast.success(res.message || "Redirecting to the payment gateway…");
          window.location.assign(redirect);
          return;
        }

        // Order was created but the gateway returned no redirect URL.
        toast.error("The payment gateway did not return a checkout page.");
        if (orderNumber) {
          router.push(`/user/orders?order=${encodeURIComponent(orderNumber)}`);
        } else {
          router.push("/user/orders");
        }
      },
      onError: (err) => {
        const details = getApiErrorResponse(err)?.details;
        const savedOrderNumber =
          typeof details?.order_number === "string" ? details.order_number : null;
        setFailedOrder(savedOrderNumber);
        toast.error(getApiErrorMessage(err), {
          description: savedOrderNumber
            ? `Order ${savedOrderNumber} was saved as failed. No payment was taken — please place a new order.`
            : undefined,
        });
      },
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
            <Link href="/product" className="mt-4 inline-flex text-sm font-medium underline">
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
                      onChange={(e) => setProfileField("name", e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className={authLabelClass}>Email</label>
                    <input
                      type="email"
                      className={getAuthInputClass()}
                      value={email}
                      onChange={(e) => setProfileField("email", e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div>
                    <label className={authLabelClass}>Phone</label>
                    <PhoneNumberInput
                      value={phone}
                      onChange={(value) => setProfileField("phone", value)}
                    />
                  </div>
                  <div>
                    <label className={authLabelClass}>Country</label>
                    <CountrySelect
                      value={country}
                      onChange={(value) => setProfileField("country", value)}
                    />
                  </div>
                  <div>
                    <label className={authLabelClass}>City</label>
                    <input
                      className={getAuthInputClass()}
                      value={city}
                      onChange={(e) => setProfileField("city", e.target.value)}
                      placeholder="City"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={authLabelClass}>Address</label>
                    <input
                      className={getAuthInputClass()}
                      value={address}
                      onChange={(e) => setProfileField("address", e.target.value)}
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
                    <span className="font-medium tabular-nums">
                      {formatPrice(item.unit_price * item.quantity, "USD")}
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
                  <span className="tabular-nums">{formatPrice(subtotal, "USD")}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="tabular-nums">−{formatPrice(discount, "USD")}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-semibold">
                  <span>Total</span>
                  <span className="tabular-nums">{formatPrice(total, "USD")}</span>
                </div>
              </div>

              {failedOrder && (
                <div className="rounded-lg border border-rose-600/15 bg-rose-50/70 px-4 py-3 text-xs leading-relaxed text-rose-700">
                  Order <strong>{failedOrder}</strong> was marked as failed because the payment
                  gateway could not be started. No payment was taken.{" "}
                  <Link
                    href={`/user/orders?order=${encodeURIComponent(failedOrder)}`}
                    className="font-medium underline underline-offset-4"
                  >
                    View order
                  </Link>
                </div>
              )}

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