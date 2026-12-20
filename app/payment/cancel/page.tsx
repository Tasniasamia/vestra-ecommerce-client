"use client";

import { Suspense } from "react";
import PaymentResult, { PaymentResultSkeleton } from "@/components/payment/PaymentResult";

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResult mode="cancel" />
    </Suspense>
  );
}
