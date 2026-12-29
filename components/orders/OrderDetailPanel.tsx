"use client";

import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { ItemVariantMeta } from "@/components/product/ItemVariantMeta";
import { usePreferences } from "@/components/providers/PreferencesProvider";
import { useOrderDetail } from "@/hooks/api/use-orders";
import { getApiErrorMessage } from "@/lib/api/client";
import {
  effectivePaymentStatus,
  formatDateTime,
  isCodOrder,
  normalizeOrderStatus,
  orderStatusLabel,
  paymentMethodLabel,
  paymentStatusLabel,
} from "@/lib/payments";

/**
 * Expandable order breakdown loaded from GET /orders/:idOrNumber (owner-scoped on the backend).
 */
export function OrderDetailPanel({ orderNumber }: { orderNumber: string }) {
  const { localize, formatPrice } = usePreferences();
  const { data, isLoading, isError, error, refetch, isFetching } =
    useOrderDetail(orderNumber);
  const order = data?.order ?? null;

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 border-t border-border bg-nav/30 px-5 py-5 text-xs text-muted sm:px-6">
        <Loader2 className="size-3.5 animate-spin" />
        Loading order details…
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="border-t border-border bg-nav/30 px-5 py-5 sm:px-6">
        <div className="flex flex-col gap-3 rounded-lg border border-rose-600/15 bg-rose-50/60 p-4 text-xs text-rose-700 sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0 flex items-start gap-2 leading-relaxed">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {getApiErrorMessage(error, "Could not load this order's details.")}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-rose-600/20 bg-white px-3 py-1.5 font-medium text-rose-700 disabled:opacity-60"
          >
            <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  const items = order.items ?? [];
  const statusHistory = data?.status_history ?? [];
  const assignmentHistory = data?.assignment_history ?? [];
  const paymentStatus = paymentStatusLabel(effectivePaymentStatus(order));
  const cod = isCodOrder(order);
  const codUnpaid =
    cod && normalizeOrderStatus(order.status) !== "delivered" && normalizeOrderStatus(order.status) !== "cancelled";
  const shippingParts = [
    order.shipping_address,
    order.shipping_city,
    order.shipping_state,
    order.shipping_zip,
    order.shipping_country,
  ].filter(Boolean);

  return (
    <div className="border-t border-border bg-nav/30 px-5 py-5 sm:px-6">
      <div className="grid gap-6 md:grid-cols-[1.35fr_0.65fr]">
        {/* Items + totals */}
        <div>
          <h4 className="m-0 text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
            Items ({items.length})
          </h4>
          {items.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {items.map((item) => {
                const name = localize(item.product_name) || item.product_slug || "Product";
                return (
                  <li key={item.id} className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.thumbnail_url || "/demo-assets/products/source-hoodie.webp"}
                      alt=""
                      className="h-14 w-12 shrink-0 rounded-md border border-ink/10 bg-white object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="m-0 truncate text-sm font-medium text-ink">{name}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
                        <ItemVariantMeta size={item.size} color={item.color} fallback="" />
                        <span>
                          Qty {item.quantity} · {formatPrice(item.unit_price, order.currency)} each
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-sm text-ink tabular-nums">
                      {formatPrice(item.line_total, order.currency)}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">No items recorded for this order.</p>
          )}

          <div className="mt-4 space-y-1.5 border-t border-border pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="tabular-nums">{formatPrice(order.subtotal, order.currency)}</span>
            </div>
            {Number(order.shipping_fee) > 0 && (
              <div className="flex justify-between">
                <span className="text-muted">Shipping</span>
                <span className="tabular-nums">
                  {formatPrice(Number(order.shipping_fee), order.currency)}
                </span>
              </div>
            )}
            <div className="flex justify-between font-medium text-ink">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(order.total, order.currency)}</span>
            </div>
          </div>
        </div>

        {/* Payment + shipping meta */}
        <div className="space-y-5 text-xs">
          <div>
            <h4 className="m-0 text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
              Payment
            </h4>
            <dl className="mt-2.5 space-y-2">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Method</dt>
                <dd className="m-0 text-right text-ink">
                  {paymentMethodLabel(order.payment_method_code)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Order status</dt>
                <dd className="m-0 text-right text-ink">
                  {orderStatusLabel(order.status)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Payment status</dt>
                <dd className="m-0 text-right text-ink">{paymentStatus}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Transaction</dt>
                <dd className="m-0 max-w-[160px] text-right break-all text-ink/80">
                  {order.transaction_id || "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Placed</dt>
                <dd className="m-0 text-right text-ink/80">
                  {formatDateTime(order.created_at)}
                </dd>
              </div>
              {order.paid_at && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Paid</dt>
                  <dd className="m-0 text-right text-ink/80">
                    {formatDateTime(order.paid_at)}
                  </dd>
                </div>
              )}
              {order.assigned_salesman_name && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Assigned salesman</dt>
                  <dd className="m-0 text-right text-ink/80">
                    {order.assigned_salesman_name}
                  </dd>
                </div>
              )}
              {order.confirmed_at && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Confirmed</dt>
                  <dd className="m-0 text-right text-ink/80">
                    {formatDateTime(order.confirmed_at)}
                    {order.confirmed_by_name ? ` · ${order.confirmed_by_name}` : ""}
                  </dd>
                </div>
              )}
              {codUnpaid && (
                <p className="m-0 rounded-md border border-amber-600/20 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-800">
                  Cash on Delivery — payment will be marked Paid once the order is delivered.
                </p>
              )}
            </dl>
          </div>

          <div className="border-t border-border pt-4">
            <h4 className="m-0 text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
              Shipping
            </h4>
            <p className="m-0 mt-2 leading-relaxed text-ink/85">
              <span className="font-medium text-ink">{order.customer_name}</span>
              {shippingParts.length > 0 && (
                <>
                  <br />
                  {shippingParts.join(", ")}
                </>
              )}
              {order.customer_phone && (
                <>
                  <br />
                  {order.customer_phone}
                </>
              )}
              {order.customer_email && (
                <>
                  <br />
                  {order.customer_email}
                </>
              )}
            </p>
            {order.notes && (
              <p className="m-0 mt-2.5 rounded-md border border-ink/10 bg-white px-3 py-2 leading-relaxed text-muted">
                Note: {order.notes}
              </p>
            )}
          </div>
        </div>
      </div>

      {(statusHistory.length > 0 || assignmentHistory.length > 0) && (
        <div className="mt-6 grid gap-6 border-t border-border pt-5 md:grid-cols-2">
          <div>
            <h4 className="m-0 text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
              Status history
            </h4>
            {statusHistory.length > 0 ? (
              <ol className="mt-3 space-y-2.5 text-xs">
                {statusHistory.map((entry) => (
                  <li key={entry.id} className="rounded-md border border-ink/8 bg-white px-3 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-ink">
                        {entry.from_status ? `${orderStatusLabel(entry.from_status)} → ` : ""}
                        {orderStatusLabel(entry.to_status)}
                      </span>
                      <span className="text-[11px] text-muted">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </div>
                    {entry.note ? (
                      <p className="m-0 mt-1 text-[11px] text-muted">Note: {entry.note}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-xs text-muted">No status changes recorded yet.</p>
            )}
          </div>

          <div>
            <h4 className="m-0 text-[10px] font-medium tracking-[0.16em] text-muted uppercase">
              Salesman assignment history
            </h4>
            {assignmentHistory.length > 0 ? (
              <ol className="mt-3 space-y-2.5 text-xs">
                {assignmentHistory.map((entry) => (
                  <li key={entry.id} className="rounded-md border border-ink/8 bg-white px-3 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-ink">
                        {entry.from_salesman_name || "Unassigned"} →{" "}
                        {entry.to_salesman_name || "Unassigned"}
                      </span>
                      <span className="text-[11px] text-muted">
                        {formatDateTime(entry.created_at)}
                      </span>
                    </div>
                    {entry.note ? (
                      <p className="m-0 mt-1 text-[11px] text-muted">Note: {entry.note}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-xs text-muted">No salesman assignment changes recorded yet.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
