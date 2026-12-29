"use client";

import type { PayrollPayout, PayoutProviderInfo } from "@/lib/api/types";
import { Badge, statusTone, type BadgeTone } from "@/components/hrm/ui";
import { humanize } from "@/lib/hrm-format";

type PayoutLike = Pick<PayrollPayout, "provider" | "status" | "payment_status">;

export const DEFAULT_PAYOUT_PROVIDERS: PayoutProviderInfo[] = [
  {
    code: "stripe",
    displayName: "Stripe Checkout",
    description:
      "Create a real Stripe Checkout Session and redirect to Stripe. The payout is marked paid only after the payment is verified by Stripe via webhook or backend session verification.",
    manual: false,
    configured: false,
    method: "stripe_checkout",
    gateway_verified: true,
  },
  {
    code: "cash",
    displayName: "Cash (employee confirmation)",
    description:
      "Email the employee a secure, expiring link to confirm they received the cash payout. Confirmation records an employee-confirmed cash payout; it is not a gateway-verified money transfer.",
    manual: true,
    configured: true,
    method: "cash_confirmation",
    gateway_verified: false,
  },
];

/** Normalise provider metadata to exactly the two supported payout methods. */
export function normalizePayoutProviders(
  providers?: PayoutProviderInfo[] | null,
): PayoutProviderInfo[] {
  const list = (providers ?? []).filter(
    (p) => p.code === "stripe" || p.code === "cash",
  );
  return DEFAULT_PAYOUT_PROVIDERS.map((fallback) => {
    const found = list.find((p) => p.code === fallback.code);
    return found ? { ...fallback, ...found } : fallback;
  });
}

export function payoutProviderLabel(provider?: string | null): string {
  if (provider === "stripe") return "Stripe Checkout";
  if (provider === "cash") return "Cash";
  return humanize(provider);
}

export function payoutPaymentStatusLabel(payout: PayoutLike): string {
  if (
    payout.payment_status === "employee_confirmed" ||
    (payout.provider === "cash" && payout.status === "paid")
  ) {
    return "Employee confirmed";
  }
  if (payout.status === "paid" || payout.payment_status === "paid") return "Paid";
  return humanize(payout.payment_status || payout.status);
}

export function payoutPaymentStatusTone(payout: PayoutLike): BadgeTone {
  if (
    payout.payment_status === "employee_confirmed" ||
    (payout.provider === "cash" && payout.status === "paid")
  ) {
    return "info";
  }
  if (payout.status === "paid" || payout.payment_status === "paid") return "success";
  return statusTone(payout.payment_status || payout.status);
}

export function PayoutPaymentBadge({ payout }: { payout: PayoutLike }) {
  return <Badge tone={payoutPaymentStatusTone(payout)}>{payoutPaymentStatusLabel(payout)}</Badge>;
}

export function payoutVerificationNote(payout: PayoutLike): string {
  if (payout.provider === "stripe") {
    if (payout.status === "paid" || payout.payment_status === "paid") {
      return "Payment verified by Stripe via webhook or backend Checkout Session verification.";
    }
    if (payout.status === "pending") {
      return "Awaiting Stripe Checkout payment. The payout is only marked paid after Stripe verifies it.";
    }
    return "Stripe Checkout did not complete. No payment was verified.";
  }
  if (payout.provider === "cash") {
    if (payout.status === "paid" || payout.payment_status === "employee_confirmed") {
      return "Employee confirmed receiving cash via a secure link. This is an employee confirmation, not a gateway-verified money transfer.";
    }
    if (payout.status === "pending") {
      return "Confirmation email sent. Awaiting the employee's response via their secure link.";
    }
    return "Cash payout was cancelled or not completed. No payment was made.";
  }
  return "";
}
