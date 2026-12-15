"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useConfirmPayment } from "@/hooks/api/use-cart";
import { getApiErrorMessage } from "@/lib/api/client";

export default function CheckoutPayPage() {
  const sp = useSearchParams();
  const orderNumber = sp.get("order") || "";
  const preset = sp.get("status"); // success from COD
  const confirm = useConfirmPayment();
  const [done, setDone] = useState(preset === "success");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!orderNumber || preset === "success" || done) return;
    // Auto-confirm for demo / sandbox gateways
    confirm.mutate(
      { order_number: orderNumber },
      {
        onSuccess: () => {
          setDone(true);
          toast.success("Payment successful.");
        },
        onError: (err) => {
          setFailed(true);
          toast.error(getApiErrorMessage(err));
        },
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNumber]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      {confirm.isPending && !done && !failed ? (
        <>
          <Loader2 className="mb-3 h-8 w-8 animate-spin text-ink" />
          <p className="text-sm text-muted">Confirming payment for {orderNumber}...</p>
        </>
      ) : done ? (
        <>
          <CheckCircle2 className="mb-3 h-10 w-10 text-emerald-600" />
          <h1 className="text-xl font-semibold">Payment successful</h1>
          <p className="mt-2 text-sm text-muted">Order {orderNumber} is confirmed.</p>
          <Link href="/shop" className="mt-6 rounded-xl bg-ink px-5 py-2.5 text-sm text-white">
            Continue shopping
          </Link>
        </>
      ) : (
        <>
          <XCircle className="mb-3 h-10 w-10 text-rose-600" />
          <h1 className="text-xl font-semibold">Payment issue</h1>
          <p className="mt-2 text-sm text-muted">
            {orderNumber ? `Could not confirm ${orderNumber}.` : "Missing order reference."}
          </p>
          <Link href="/checkout" className="mt-6 text-sm underline">
            Back to checkout
          </Link>
        </>
      )}
    </div>
  );
}
