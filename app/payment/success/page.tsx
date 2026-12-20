"use client";

import { Suspense } from "react";
import PaymentResult, { PaymentResultSkeleton } from "@/components/payment/PaymentResult";

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResult mode="success" />
    </Suspense>
  );
}
