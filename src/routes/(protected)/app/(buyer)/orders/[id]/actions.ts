import { formAction } from "@solidjs/router";
import {
  cancelOrder,
  confirmDelivery,
} from "~/lib/api/endpoints/buyer/orders.api";
import { createReview } from "~/lib/api/endpoints/buyer/reviews.api";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export interface CancelOrderActionData {
  orderId: string;
  groupId: string;
  reason?: string;
}

export interface ConfirmDeliveryActionData {
  orderId: string;
  groupId: string;
}

export interface SubmitReviewActionData {
  groupId: string;
  orderItemId: string;
  rating: number;
  title?: string;
  comment?: string;
}

export const cancelOrderAction = formAction(async (input: CancelOrderActionData) => {
  "use server";
  try {
    await cancelOrder(input.orderId, input.reason);
    return { success: true };
  } catch (error) {
    const { statusCode, message } = normalizeApiError(error, "Order operation failed");
    return { success: false, error: { statusCode, message } };
  }
}, "cancel-order-action");

export const confirmDeliveryAction = formAction(async (input: ConfirmDeliveryActionData) => {
  "use server";
  try {
    await confirmDelivery(input.orderId);
    return { success: true };
  } catch (error) {
    const { statusCode, message } = normalizeApiError(error, "Order operation failed");
    return { success: false, error: { statusCode, message } };
  }
}, "confirm-delivery-action");

export const submitReviewAction = formAction(async (input: SubmitReviewActionData) => {
  "use server";
  try {
    await createReview({
      orderItemId: input.orderItemId,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
    });
    return { success: true };
  } catch (error) {
    const { statusCode, message } = normalizeApiError(error, "Order operation failed");
    return { success: false, error: { statusCode, message } };
  }
}, "submit-review-action");
