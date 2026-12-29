"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { queryKeys } from "@/lib/api/query-keys";
import { grantPaymentFlowCookie } from "@/lib/api/auth-cookies";
import { getStoredTokens, isRefreshTokenExpired } from "@/lib/api/token-storage";
import type {
  ApiResponse,
  CheckoutPayload,
  CheckoutResponseData,
  CreatePaymentCheckoutPayload,
  OrderDetailResponseData,
  OrderRecord,
  PaymentCheckoutInfo,
  PaymentRecord,
} from "@/lib/api/types";
import {
  normalizePaymentStatus,
  paymentSummaryFromOrder,
  paymentSummaryFromPayment,
  rememberPendingPayment,
  type PaymentOutcomeStatus,
  type PaymentSummary,
} from "@/lib/payments";

function hasSession() {
  return Boolean(getStoredTokens() && !isRefreshTokenExpired());
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function getErrorStatus(err: unknown): number | null {
  if (typeof err === "object" && err !== null && "response" in err) {
    const response = (err as { response?: { status?: unknown } }).response;
    if (typeof response?.status === "number") return response.status;
  }
  return null;
}

/* ==================== ORDERS ==================== */

/** Create an order from the current cart and start an online payment session (when needed). */
export function useCheckout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CheckoutPayload) => {
      const { data } = await apiClient.post<ApiResponse<CheckoutResponseData>>(
        API_ENDPOINTS.orders.checkout,
        payload,
      );
      return data;
    },
    onSettled: () => {
      // Even when the gateway session fails, the backend has already created the order.
      qc.invalidateQueries({ queryKey: queryKeys.cart.all });
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      qc.invalidateQueries({ queryKey: queryKeys.payments.all });
    },
  });
}

/** Logged-in customer's own orders (GET /orders/mine — scoped to the token owner by the backend). */
export function useMyOrders(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.mine(),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<{ orders: OrderRecord[] }>>(
        API_ENDPOINTS.orders.mine,
      );
      return data.data.orders;
    },
    enabled: enabled && hasSession(),
    retry: false,
  });
}

/** Full order with items + status/assignment history (GET /orders/:idOrNumber — backend enforces scope). */
export function useOrderDetail(idOrNumber: string | number | null | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.detail(idOrNumber ?? ""),
    queryFn: async () => {
      const { data } = await apiClient.get<ApiResponse<OrderDetailResponseData>>(
        API_ENDPOINTS.orders.detail(idOrNumber as string | number),
      );
      return data.data;
    },
    enabled: Boolean(idOrNumber) && enabled && hasSession(),
    retry: false,
  });
}

/* ==================== PAYMENTS ==================== */

/** Start (or restart) an online payment session for an existing unpaid order. */
export function useCreatePaymentCheckout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreatePaymentCheckoutPayload) => {
      const { data } = await apiClient.post<ApiResponse<{ payment: PaymentCheckoutInfo }>>(
        API_ENDPOINTS.payments.checkout,
        payload,
      );
      return data;
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: queryKeys.orders.all });
      qc.invalidateQueries({ queryKey: queryKeys.payments.all });
    },
  });
}

/**
 * Retry payment for an existing unpaid order and redirect the browser to the
 * gateway-hosted checkout URL (POST /payments/checkout → payment.redirect_url).
 */
export function useStartPaymentRedirect() {
  const checkout = useCreatePaymentCheckout();

  const startPayment = (
    input: {
      orderNumber?: string | null;
      orderId?: number | null;
      paymentMethod?: string | null;
    },
    handlers?: {
      onError?: (error: unknown) => void;
      onBeforeRedirect?: () => void;
    },
  ) => {
    if (!input.orderNumber && !input.orderId) {
      handlers?.onError?.(new Error("Missing order reference."));
      return;
    }

    const payload: CreatePaymentCheckoutPayload = input.orderId
      ? { order_id: input.orderId }
      : { order_number: input.orderNumber as string };
    const method = input.paymentMethod?.trim().toLowerCase();
    if (method && method !== "cod") payload.payment_method = method;

    checkout.mutate(payload, {
      onSuccess: (res) => {
        const payment = res.data?.payment;
        const redirectUrl = payment?.redirect_url;
        if (!redirectUrl) {
          handlers?.onError?.(new Error("The payment gateway did not return a checkout URL."));
          return;
        }
        grantPaymentFlowCookie();
        rememberPendingPayment({
          orderNumber: payment?.order_number ?? input.orderNumber ?? null,
          orderId: payment?.order_id ?? input.orderId ?? null,
          method: payment?.mode ?? payment?.payment_method ?? method ?? null,
        });
        handlers?.onBeforeRedirect?.();
        window.location.assign(redirectUrl);
      },
      onError: (err) => handlers?.onError?.(err),
    });
  };

  return {
    startPayment,
    isPending: checkout.isPending,
    reset: checkout.reset,
  };
}

/* ==================== GATEWAY RETURN VERIFICATION ==================== */

export interface PaymentReturnParams {
  sessionId?: string | null;
  tranId?: string | null;
  orderNumber?: string | null;
  status?: string | null;
  valId?: string | null;
}

export type PaymentReturnGateway = "stripe" | "sslcommerz" | "order" | "none";

export function resolvePaymentGateway(params: PaymentReturnParams): PaymentReturnGateway {
  if (params.sessionId) return "stripe";
  if (params.tranId) return "sslcommerz";
  if (params.orderNumber) return "order";
  return "none";
}

export interface ResolvedPaymentReturn extends PaymentSummary {
  gateway: Exclude<PaymentReturnGateway, "none">;
  /** Full order record when it was loaded from GET /orders/:idOrNumber. */
  order: OrderRecord | null;
}

async function fetchStripeVerification(sessionId: string): Promise<PaymentRecord> {
  const { data } = await apiClient.get<ApiResponse<{ payment: PaymentRecord }>>(
    API_ENDPOINTS.payments.verifySession,
    { params: { session_id: sessionId } },
  );
  return data.data.payment;
}

async function fetchSslCommerzVerification(params: PaymentReturnParams): Promise<PaymentRecord> {
  const { data } = await apiClient.get<ApiResponse<{ payment: PaymentRecord }>>(
    API_ENDPOINTS.payments.verifySslCommerz,
    {
      params: {
        tran_id: params.tranId,
        status: params.status || undefined,
        val_id: params.valId || undefined,
      },
    },
  );
  return data.data.payment;
}

async function fetchOrderForReturn(orderNumber: string): Promise<OrderRecord> {
  const { data } = await apiClient.get<ApiResponse<{ order: OrderRecord }>>(
    API_ENDPOINTS.orders.detail(orderNumber),
  );
  return data.data.order;
}

/**
 * Resolve the outcome of a gateway return URL:
 * - Stripe → GET /payments/verify-session
 * - SSLCommerz → GET /payments/verify-sslcommerz
 * - COD / pending-order fallback → GET /orders/:orderNumber
 * Transient failures are retried. Pending states are only polled on success returns
 * (where a webhook may settle the payment moments later) — a cancelled/failed return
 * should show its result immediately.
 */
async function resolvePaymentReturn(
  params: PaymentReturnParams,
  waitForSettlement: boolean,
): Promise<ResolvedPaymentReturn> {
  const gateway = resolvePaymentGateway(params);
  if (gateway === "none") {
    throw new Error("No payment reference was found.");
  }

  const maxAttempts = 3;
  let lastError: unknown = null;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      let resolved: ResolvedPaymentReturn;

      if (gateway === "order") {
        const order = await fetchOrderForReturn(String(params.orderNumber));
        resolved = {
          gateway,
          order,
          ...paymentSummaryFromOrder(order),
        };
      } else {
        const payment =
          gateway === "stripe"
            ? await fetchStripeVerification(String(params.sessionId))
            : await fetchSslCommerzVerification(params);
        resolved = {
          gateway,
          order: null,
          ...paymentSummaryFromPayment(payment),
        };
      }

      const status: PaymentOutcomeStatus = normalizePaymentStatus(resolved.status);
      resolved.status = status;
      // Only gateway payments can settle asynchronously (webhook). COD stays pending until delivery.
      if (
        !waitForSettlement ||
        gateway === "order" ||
        status !== "pending" ||
        attempt === maxAttempts - 1
      ) {
        return resolved;
      }
      await sleep(1200);
    } catch (err) {
      lastError = err;
      const httpStatus = getErrorStatus(err);
      // 4xx (not found, invalid reference, unverified) won't fix itself by retrying.
      if ((httpStatus !== null && httpStatus >= 400 && httpStatus < 500) || attempt === maxAttempts - 1) {
        throw err;
      }
      await sleep(1200);
    }
  }

  throw lastError ?? new Error("Unable to verify the payment.");
}

/**
 * Verify the gateway return reference (and mark the payment settled via the backend).
 * `waitForPending` polls brief pending states (used on success returns while a webhook settles).
 */
export function usePaymentReturnVerification(
  params: PaymentReturnParams,
  options: { waitForPending?: boolean } = {},
) {
  const gateway = resolvePaymentGateway(params);
  const waitForPending = options.waitForPending ?? true;
  return useQuery({
    queryKey: queryKeys.payments.verify({
      gateway,
      sessionId: params.sessionId ?? "",
      tranId: params.tranId ?? "",
      orderNumber: params.orderNumber ?? "",
      status: params.status ?? "",
      valId: params.valId ?? "",
    }),
    queryFn: () => resolvePaymentReturn(params, waitForPending),
    enabled: gateway !== "none",
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 0,
    gcTime: 0,
  });
}
