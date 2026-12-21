"use client";

import Link from "next/link";
import { Suspense, useMemo, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Heart,
  LayoutGrid,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/OrderStatusBadge";
import OrdersPanel from "@/components/orders/OrdersPanel";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useMe } from "@/hooks/api/use-auth";
import { useMyOrders } from "@/hooks/api/use-orders";
import { useBag } from "@/lib/bag";
import {
  effectivePaymentStatus,
  formatDate,
  normalizeOrderStatus,
  paymentMethodLabel,
} from "@/lib/payments";
import { cn } from "@/lib/utils";

type UserTab = "overview" | "orders" | "wishlist" | "activity";

const USER_TABS: { id: UserTab; label: string; icon: typeof LayoutGrid }[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "orders", label: "Orders", icon: Package },
  { id: "wishlist", label: "Styling Bag", icon: Heart },
  { id: "activity", label: "Activity", icon: Activity },
];

const subscribeToClient = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function isUserTab(value: string | null): value is UserTab {
  return value === "overview" || value === "orders" || value === "wishlist" || value === "activity";
}

function UserDashboardFallback() {
  return (
    <DashboardShell
      variant="user"
      title="My Account"
      subtitle="Track your orders, manage shipping details, and keep your VESTRA account up to date."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="h-28 animate-pulse rounded-lg bg-nav" />
        <div className="h-28 animate-pulse rounded-lg bg-nav" />
        <div className="h-28 animate-pulse rounded-lg bg-nav" />
        <div className="h-28 animate-pulse rounded-lg bg-nav" />
      </div>
    </DashboardShell>
  );
}

function UserDashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: UserTab = isUserTab(tabParam) ? tabParam : "overview";

  const { formatPrice } = usePreferences();
  const isClient = useSyncExternalStore(subscribeToClient, getClientSnapshot, getServerSnapshot);
  const { data, isLoading } = useMe();
  const { data: orders = [], isLoading: ordersLoading } = useMyOrders();
  const bag = useBag();
  const user = data?.user;

  const setActiveTab = (tab: UserTab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "overview") params.delete("tab");
    else params.set("tab", tab);
    if (tab !== "orders") params.delete("order");
    const qs = params.toString();
    router.replace(qs ? `/user?${qs}` : "/user", { scroll: false });
  };

  const openOrder = (orderNumber: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", "orders");
    params.set("order", orderNumber);
    router.replace(`/user?${params.toString()}`, { scroll: false });
  };

  const sortedOrders = useMemo(
    () =>
      [...orders].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    [orders],
  );
  const recentOrders = sortedOrders.slice(0, 3);
  const totalOrders = orders.length;
  const inTransit = orders.filter(
    (order) => normalizeOrderStatus(order.status) === "shipped",
  ).length;
  const awaitingPayment = orders.filter(
    (order) =>
      normalizeOrderStatus(order.status) !== "cancelled" &&
      effectivePaymentStatus(order) === "pending",
  ).length;

  const profileFields = [
    Boolean(user?.full_name),
    Boolean(user?.phone),
    Boolean(user?.avatar_url),
    Boolean(user?.address),
    Boolean(user?.city),
    Boolean(user?.country),
  ];
  const completionPct = Math.round(
    (profileFields.filter(Boolean).length / profileFields.length) * 100,
  );

  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";

  const lastLogin = user?.last_login_at
    ? new Date(user.last_login_at).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Just now";

  const formattedAddress = [
    user?.address,
    user?.city,
    user?.state,
    user?.zip_code,
    user?.country,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <DashboardShell
      variant="user"
      title={`Welcome back${user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}`}
      subtitle="Track your orders, manage shipping details, and keep your VESTRA account up to date."
    >
      {/* Top Pill Tabs */}
      <div className="mb-7 flex flex-wrap items-center gap-2">
        {USER_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={active}
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                active ? "bg-ink text-white shadow-xs" : "bg-nav text-muted hover:text-ink",
              )}
            >
              <Icon className="size-4" />
              {tab.label}
              {tab.id === "orders" && isClient && !ordersLoading && totalOrders > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums",
                    active ? "bg-white/15 text-white" : "bg-ink/[0.06] text-ink",
                  )}
                >
                  {totalOrders}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {!isClient || isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="h-28 animate-pulse rounded-lg bg-nav" />
          <div className="h-28 animate-pulse rounded-lg bg-nav" />
          <div className="h-28 animate-pulse rounded-lg bg-nav" />
          <div className="h-28 animate-pulse rounded-lg bg-nav" />
        </div>
      ) : (
        <>
          {/* OVERVIEW TAB */}
          {activeTab === "overview" && (
            <div className="space-y-7">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-ink/10 bg-nav/60 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium tracking-[0.06em] text-muted uppercase">
                      Total Orders
                    </span>
                    <Package className="size-4 text-muted" />
                  </div>
                  <p className="mt-3 text-2xl font-medium text-ink tabular-nums">
                    {ordersLoading ? "—" : totalOrders}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {awaitingPayment > 0
                      ? `${awaitingPayment} awaiting payment`
                      : "Lifetime purchases"}
                  </p>
                </div>

                <div className="rounded-lg border border-ink/10 bg-nav/60 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium tracking-[0.06em] text-muted uppercase">
                      In Transit
                    </span>
                    <Truck className="size-4 text-muted" />
                  </div>
                  <p className="mt-3 text-2xl font-medium text-ink tabular-nums">
                    {ordersLoading ? "—" : inTransit}
                  </p>
                  <p className="mt-1 text-xs text-muted">Active deliveries</p>
                </div>

                <div className="rounded-lg border border-ink/10 bg-nav/60 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium tracking-[0.06em] text-muted uppercase">
                      Styling Bag
                    </span>
                    <ShoppingBag className="size-4 text-muted" />
                  </div>
                  <p className="mt-3 text-2xl font-medium text-ink tabular-nums">{bag.count}</p>
                  <p className="mt-1 text-xs text-muted">
                    {bag.count === 1 ? "Item ready" : "Items ready"}
                  </p>
                </div>

                <div className="rounded-lg border border-ink/10 bg-nav/60 p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium tracking-[0.06em] text-muted uppercase">
                      Account Status
                    </span>
                    <ShieldCheck className="size-4 text-emerald-600" />
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-lg font-medium text-ink">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    {user?.is_verified ? "Verified" : "Pending"}
                  </p>
                  <p className="mt-1 text-xs text-muted">Since {memberSince}</p>
                </div>
              </div>

              {/* Profile Completion + Default Shipping */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="rounded-lg border border-ink/10 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-medium text-ink">Profile Completeness</h2>
                    <span className="text-xs font-semibold text-ink tabular-nums">
                      {completionPct}%
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-nav">
                    <div
                      className="h-full rounded-full bg-ink transition-all duration-500"
                      style={{ width: `${completionPct}%` }}
                    />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted">
                    {completionPct === 100
                      ? "Your profile and shipping information are completely up to date."
                      : "Add your photo, phone number, and shipping address for faster checkout."}
                  </p>
                  <Link
                    href="/user/profile"
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink underline underline-offset-4 hover:text-muted"
                  >
                    Manage profile <ArrowRight className="size-3.5" />
                  </Link>
                </div>

                <div className="rounded-lg border border-ink/10 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-medium text-ink">Default Shipping Address</h2>
                    <MapPin className="size-4 text-muted" />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-ink">
                    {formattedAddress || (
                      <span className="text-muted">No shipping address saved yet.</span>
                    )}
                  </p>
                  {user?.phone && <p className="mt-1 text-xs text-muted">{user.phone}</p>}
                  <Link
                    href="/user/profile"
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink underline underline-offset-4 hover:text-muted"
                  >
                    {formattedAddress ? "Edit address" : "Add address"}{" "}
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>

              {/* Recent Orders Preview */}
              <div className="rounded-lg border border-ink/10 bg-nav/40 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="m-0 text-sm font-medium text-ink">Recent Orders</h2>
                    <p className="m-0 mt-0.5 text-xs text-muted">
                      {recentOrders.length > 0
                        ? "Your latest VESTRA purchases and their current status."
                        : "Your latest VESTRA purchases will appear here."}
                    </p>
                  </div>
                  {totalOrders > 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab("orders")}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink/15 bg-white px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-nav"
                    >
                      View all orders <ArrowRight className="size-3.5" />
                    </button>
                  ) : (
                    <Link
                      href="/product"
                      className="btn-primary inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-xs font-medium text-white"
                    >
                      Explore Collections <ArrowRight className="size-3.5" />
                    </Link>
                  )}
                </div>

                {ordersLoading ? (
                  <div className="mt-4 space-y-2">
                    {[0, 1].map((row) => (
                      <div
                        key={row}
                        className="flex items-center justify-between rounded-lg border border-ink/10 bg-white px-4 py-3.5"
                      >
                        <div className="space-y-2">
                          <div className="h-3.5 w-32 animate-pulse rounded bg-nav" />
                          <div className="h-3 w-44 animate-pulse rounded bg-nav" />
                        </div>
                        <div className="h-4 w-16 animate-pulse rounded bg-nav" />
                      </div>
                    ))}
                  </div>
                ) : recentOrders.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {recentOrders.map((order) => (
                      <li key={order.id}>
                        <button
                          type="button"
                          onClick={() => openOrder(order.order_number)}
                          className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg border border-ink/10 bg-white px-4 py-3 text-left transition-colors duration-200 ease-vestra hover:border-ink/25"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-medium text-ink">
                                {order.order_number}
                              </span>
                              <OrderStatusBadge status={order.status} />
                              <PaymentStatusBadge status={effectivePaymentStatus(order)} />
                            </div>
                            <p className="m-0 mt-1 text-xs text-muted">
                              {formatDate(order.created_at)} ·{" "}
                              {paymentMethodLabel(order.payment_method_code)}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-medium text-ink tabular-nums">
                              {formatPrice(order.total, order.currency)}
                            </span>
                            <ArrowRight className="size-3.5 text-muted" />
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="mt-4 rounded-lg border border-dashed border-ink/15 bg-white/60 px-5 py-6 text-center">
                    <p className="m-0 text-xs leading-relaxed text-muted">
                      You haven&apos;t placed any orders yet. Explore the collection to find
                      your first piece.
                    </p>
                    <Link
                      href="/product"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-ink underline underline-offset-4"
                    >
                      Browse Collections <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ORDERS TAB */}
          {activeTab === "orders" && <OrdersPanel />}

          {/* STYLING BAG / WISHLIST TAB */}
          {activeTab === "wishlist" && (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-ink/15 bg-nav/40 px-6 py-14 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-white text-ink shadow-xs">
                <ShoppingBag className="size-5" />
              </div>
              <h3 className="mt-4 text-base font-medium text-ink">
                {bag.count > 0
                  ? `You have ${bag.count} item${bag.count === 1 ? "" : "s"} in your Styling Bag`
                  : "Your Styling Bag is empty"}
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">
                {bag.count > 0
                  ? "Open your styling bag to review sizes or continue exploring new looks."
                  : "Save technical outerwear and tailored pieces to your bag as you browse."}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {bag.count > 0 && (
                  <button
                    type="button"
                    onClick={bag.openBag}
                    className="btn-primary cursor-pointer rounded-md bg-ink px-5 py-2.5 text-xs font-medium text-white"
                  >
                    Open Styling Bag
                  </button>
                )}
                <Link
                  href="/product"
                  className="rounded-md border border-ink/15 bg-white px-5 py-2.5 text-xs font-medium text-ink transition-colors hover:bg-nav"
                >
                  Explore Collections
                </Link>
              </div>
            </div>
          )}

          {/* ACTIVITY TAB */}
          {activeTab === "activity" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-ink/10 bg-nav/50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted">
                    <Clock className="size-4" />
                    Last Sign In
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">{lastLogin}</p>
                </div>

                <div className="rounded-lg border border-ink/10 bg-nav/50 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted">
                    <ShieldCheck className="size-4 text-emerald-600" />
                    Email Verification
                  </div>
                  <p className="mt-2 text-sm font-medium text-ink">
                    {user?.is_verified ? "Verified via 6-digit OTP" : "Verification pending"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ink/10 bg-white p-5">
                <div>
                  <p className="text-sm font-medium text-ink">Password &amp; Security</p>
                  <p className="mt-0.5 text-xs text-muted">
                    Update your password regularly to keep your account protected.
                  </p>
                </div>
                <Link
                  href="/user/profile"
                  className="rounded-md border border-ink/15 bg-nav px-4 py-2 text-xs font-medium text-ink transition-colors hover:bg-bg"
                >
                  Change Password
                </Link>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}

export default function UserDashboardPage() {
  return (
    <Suspense fallback={<UserDashboardFallback />}>
      <UserDashboardContent />
    </Suspense>
  );
}
