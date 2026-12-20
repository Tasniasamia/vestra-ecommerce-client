import { NextResponse, type NextRequest } from "next/server";

const OUTCOMES = new Set(["success", "failed", "cancel"]);

/**
 * Gateway return fields we forward to the result pages. Everything is verified against the
 * backend afterwards, so only references/hints are passed through (no card data).
 */
const ALLOWED_FIELDS = [
  "session_id",
  "tran_id",
  "val_id",
  "status",
  "order",
  "order_number",
  "method",
  "amount",
  "currency",
  "bank_tran_id",
  "card_type",
  "failedreason",
  "error",
] as const;

function appendIfPresent(params: URLSearchParams, key: string, value: unknown) {
  if (params.has(key)) return;
  if (typeof value === "string" && value.trim() !== "") {
    params.set(key, value.trim());
  } else if (typeof value === "number" && Number.isFinite(value)) {
    params.set(key, String(value));
  }
}

/**
 * Handles POST returns from payment gateways (SSLCommerz posts back to the success/fail/cancel
 * URL). Converts the POST body into query params and 303-redirects to the GET result page so the
 * client page can verify the reference against the backend.
 */
export async function POST(request: NextRequest) {
  const url = new URL(request.url);
  const outcomeParam = (
    request.headers.get("x-payment-outcome") ??
    url.searchParams.get("outcome") ??
    "success"
  ).toLowerCase();
  const outcome = OUTCOMES.has(outcomeParam) ? outcomeParam : "success";

  const params = new URLSearchParams();
  url.searchParams.forEach((value, key) => {
    if (key !== "outcome" && value.trim() !== "") params.set(key, value.trim());
  });

  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  try {
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as Record<string, unknown> | null;
      if (body && typeof body === "object") {
        for (const key of ALLOWED_FIELDS) appendIfPresent(params, key, body[key]);
      }
    } else {
      const form = await request.formData();
      for (const key of ALLOWED_FIELDS) {
        const value = form.get(key);
        if (typeof value === "string") appendIfPresent(params, key, value);
      }
    }
  } catch {
    // Body was empty or not parseable — the query params (e.g. tran_id) are still used.
  }

  const target = new URL(`/payment/${outcome}`, url.origin);
  target.search = params.toString();
  return NextResponse.redirect(target, 303);
}
