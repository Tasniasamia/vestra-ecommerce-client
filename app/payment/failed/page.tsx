"use client";

import { Suspense } from "react";
import PaymentResult, { PaymentResultSkeleton } from "@/components/payment/PaymentResult";

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResult mode="failed" />
    </Suspense>
  );
}
