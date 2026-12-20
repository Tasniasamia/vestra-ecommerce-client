import { normalizePaymentStatus, orderStatusLabel, paymentStatusLabel } from "@/lib/payments";
import { cn } from "@/lib/utils";

const badgeBase =
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-medium tracking-[0.06em] uppercase whitespace-nowrap";

const TONE = {
  success: "border-emerald-600/15 bg-emerald-50 text-emerald-700",
  danger: "border-rose-600/15 bg-rose-50 text-rose-700",
  progress: "border-ink/15 bg-ink/[0.06] text-ink",
  neutral: "border-ink/10 bg-nav text-muted",
} as const;

/** Visual badge for the order lifecycle status (awaiting_payment, paid, shipped, …). */
export function OrderStatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const value = String(status ?? "").toLowerCase().trim();
  let tone: keyof typeof TONE = "neutral";
  if (value === "paid" || value === "completed") tone = "success";
  else if (value === "failed" || value === "cancelled") tone = "danger";
  else if (value === "shipped") tone = "progress";

  return (
    <span className={cn(badgeBase, TONE[tone], className)}>{orderStatusLabel(value)}</span>
  );
}

/** Visual badge for the payment status (pending, success, failed, cancelled). */
export function PaymentStatusBadge({
  status,
  className,
}: {
  status?: string | null;
  className?: string;
}) {
  const normalized = normalizePaymentStatus(status);
  const tone: keyof typeof TONE =
    normalized === "success"
      ? "success"
      : normalized === "failed" || normalized === "cancelled"
        ? "danger"
        : "neutral";

  return (
    <span className={cn(badgeBase, TONE[tone], className)}>
      {paymentStatusLabel(status)}
    </span>
  );
}
