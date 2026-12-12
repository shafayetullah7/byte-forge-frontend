import { formAction } from "@solidjs/router";
import { normalizeApiError } from "~/lib/api/normalize-api-error";
import type {
  CreateSubscriptionCheckoutPayload,
  RedeemSubscriptionCouponPayload,
  SellerSubscription,
  SubscriptionBillingPortalSession,
  SubscriptionCheckoutSession,
} from "../../types/seller/subscription.types";
import {
  createSellerSubscriptionBillingPortal,
  createSellerSubscriptionCheckout,
  redeemSellerSubscriptionCoupon,
} from "./subscription.api";

export type SubscriptionMutationError = {
  message: string;
  statusCode?: number;
  code?: string;
};

export type SubscriptionMutationResult<T> =
  | { success: true; data: T }
  | { success: false; error: SubscriptionMutationError };

function mutationError(error: unknown): SubscriptionMutationError {
  const { message, statusCode, code } = normalizeApiError(error, "Subscription operation failed");
  return { message, statusCode, code };
}

export const redeemSubscriptionCouponAction = formAction(
  async (
    payload: RedeemSubscriptionCouponPayload,
  ): Promise<SubscriptionMutationResult<SellerSubscription>> => {
    "use server";
    try {
      const data = await redeemSellerSubscriptionCoupon(payload);
      return { success: true, data };
    } catch (error) {
      return { success: false, error: mutationError(error) };
    }
  },
  "redeem-subscription-coupon",
);

export const createSubscriptionCheckoutAction = formAction(
  async (
    payload: CreateSubscriptionCheckoutPayload,
  ): Promise<SubscriptionMutationResult<SubscriptionCheckoutSession>> => {
    "use server";
    try {
      const data = await createSellerSubscriptionCheckout(payload);
      return { success: true, data };
    } catch (error) {
      return { success: false, error: mutationError(error) };
    }
  },
  "create-subscription-checkout",
);

export const createSubscriptionBillingPortalAction = formAction(
  async (): Promise<SubscriptionMutationResult<SubscriptionBillingPortalSession>> => {
    "use server";
    try {
      const data = await createSellerSubscriptionBillingPortal();
      return { success: true, data };
    } catch (error) {
      return { success: false, error: mutationError(error) };
    }
  },
  "create-subscription-billing-portal",
);
