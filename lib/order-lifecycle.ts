import type { AdminOrderActionStatus, AdminOrderRecord } from "@/lib/api/types";
import {
  effectivePaymentStatus,
  isCodOrder,
  normalizeOrderStatus,
  type OrderLifecycleStatus,
} from "@/lib/payments";

export const ORDER_STATUS_FILTERS: {
  value: "" | OrderLifecycleStatus;
  label: string;
}[] = [
  { value: "", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

/**
 * Fulfillment actions after confirmation. Every order starts Pending and must be
 * confirmed (separate action) before it can be shipped; unpaid online orders cannot
 * be shipped until payment succeeds. COD settles on delivery.
 */
export function nextStatusOptions(
  order: Pick<
    AdminOrderRecord,
    "status" | "payment_status" | "payment_method_code" | "transaction_id"
  >,
): { value: AdminOrderActionStatus; label: string }[] {
  const status = normalizeOrderStatus(order.status);
  const cod = isCodOrder(order);
  const paid = effectivePaymentStatus(order) === "success";
  if (status === "pending") {
    return [{ value: "cancelled", label: "Cancel order" }];
  }
  if (status === "confirmed") {
    const options: { value: AdminOrderActionStatus; label: string }[] = [];
    if (paid || cod) options.push({ value: "shipped", label: "Mark as shipped" });
    options.push({ value: "cancelled", label: "Cancel order" });
    return options;
  }
  if (status === "shipped") {
    return [{ value: "delivered", label: "Mark as delivered" }];
  }
  return [];
}
