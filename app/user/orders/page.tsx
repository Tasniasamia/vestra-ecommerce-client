"use client";

import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import OrdersPanel from "@/components/orders/OrdersPanel";

function OrdersFallback() {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-10 w-full max-w-md animate-pulse rounded-lg bg-nav" />
      {[0, 1, 2].map((row) => (
        <div key={row} className="rounded-lg border border-ink/10 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <div className="h-4 w-36 animate-pulse rounded bg-nav" />
              <div className="h-3 w-52 animate-pulse rounded bg-nav" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 w-24 animate-pulse rounded-lg bg-nav" />
              <div className="h-8 w-24 animate-pulse rounded-lg bg-nav" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function UserOrdersPage() {
  return (
    <DashboardShell
      variant="user"
      title="My Orders"
      subtitle="Track every order placed with your account, review payment details, and complete unpaid orders."
    >
      <Suspense fallback={<OrdersFallback />}>
        <OrdersPanel />
      </Suspense>
    </DashboardShell>
  );
}
