"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";

/**
 * Legacy payment return URL (`/checkout/pay?order=...`) kept for old links.
 * It no longer confirms payments client-side — it forwards to the verified
 * payment result page, which checks the real status with the backend.
 */
function LegacyPaymentRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const order = searchParams.get("order") ?? searchParams.get("order_number");
    const status = (searchParams.get("status") ?? "").toLowerCase();
    const params = new URLSearchParams();
    if (order) params.set("order", order);
    if (status === "success" || status === "cod") params.set("method", "cod");
    const qs = params.toString();
    router.replace(`/payment/success${qs ? `?${qs}` : ""}`);
  }, [router, searchParams]);

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <Loader2 className="size-7 animate-spin text-ink" />
      <p className="mt-4 text-sm text-muted">Redirecting to your payment status…</p>
    </div>
  );
}

export default function CheckoutPayPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 text-center">
          <Loader2 className="size-7 animate-spin text-ink" />
          <p className="mt-4 text-sm text-muted">Redirecting to your payment status…</p>
        </div>
      }
    >
      <LegacyPaymentRedirect />
    </Suspense>
  );
}
