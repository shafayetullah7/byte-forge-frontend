import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { subscriptionCouponSchema, subscriptionCheckoutSchema, subscriptionInvoiceParamsSchema, subscriptionCheckoutResponseSchema, subscriptionPortalResponseSchema, validateSubscriptionRequest, validateSubscriptionSession } from "~/lib/subscription/subscription-contract";
import type {
  CreateSubscriptionCheckoutPayload,
  ListSubscriptionInvoicesParams,
  RedeemSubscriptionCouponPayload,
  SellerSubscription,
  SubscriptionBillingPortalSession,
  SubscriptionCheckoutSession,
  SubscriptionInvoiceListResponse,
} from "../../types/seller/subscription.types";

const BASE_PATH = "/api/v1/user/seller/subscription";

type SuccessEnvelope<T> = { success: boolean; message: string; data: T };

/** GET /user/seller/subscription — status + available plans (Phase 10). */
export const getSellerSubscription = query(
  async () => {
    "use server";
    return fetcher<SellerSubscription>(BASE_PATH);
  },
  "seller-subscription",
);

/** GET /user/seller/subscription/invoices — paginated invoice history (Phase 12). */
export const getSellerSubscriptionInvoices = query(
  async (params?: ListSubscriptionInvoicesParams) => {
    "use server";
    return fetcher<SubscriptionInvoiceListResponse>(`${BASE_PATH}/invoices`, {
      params: validateSubscriptionRequest(subscriptionInvoiceParamsSchema, params ?? {}),
      unwrapData: false,
    });
  },
  "seller-subscription-invoices",
);

/** POST /user/seller/subscription/coupon/redeem (Phase 11). */
export async function redeemSellerSubscriptionCoupon(
  payload: RedeemSubscriptionCouponPayload,
): Promise<SellerSubscription> {
  const response = await fetcher<SuccessEnvelope<SellerSubscription>>(
    `${BASE_PATH}/coupon/redeem`,
    {
      method: "POST",
      body: JSON.stringify(validateSubscriptionRequest(subscriptionCouponSchema, payload)),
      unwrapData: false,
    },
  );
  return response.data;
}

/** POST /user/seller/subscription/checkout (Phase 13). */
export async function createSellerSubscriptionCheckout(
  payload: CreateSubscriptionCheckoutPayload,
): Promise<SubscriptionCheckoutSession> {
  const response = await fetcher<SuccessEnvelope<SubscriptionCheckoutSession>>(
    `${BASE_PATH}/checkout`,
    {
      method: "POST",
      body: JSON.stringify(validateSubscriptionRequest(subscriptionCheckoutSchema, payload)),
      unwrapData: false,
    },
  );
  return validateSubscriptionSession(subscriptionCheckoutResponseSchema, response.data);
}

/** POST /user/seller/subscription/billing-portal (Phase 15). */
export async function createSellerSubscriptionBillingPortal(): Promise<SubscriptionBillingPortalSession> {
  const response = await fetcher<SuccessEnvelope<SubscriptionBillingPortalSession>>(
    `${BASE_PATH}/billing-portal`,
    {
      method: "POST",
      unwrapData: false,
    },
  );
  return validateSubscriptionSession(subscriptionPortalResponseSchema, response.data);
}

export const invalidateSellerSubscription = () =>
  revalidate([getSellerSubscription.key, getSellerSubscriptionInvoices.key]);

export const invalidateSellerSubscriptionInvoices = (params?: ListSubscriptionInvoicesParams) =>
  revalidate(params ? getSellerSubscriptionInvoices.keyFor(params) : getSellerSubscriptionInvoices.key);
