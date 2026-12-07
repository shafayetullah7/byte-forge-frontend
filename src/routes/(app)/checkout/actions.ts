import { action } from "@solidjs/router";
import { placeOrder, invalidatePriceBreakdown } from "~/lib/api/endpoints/buyer/checkout.api";
import type { PlaceOrderRequest } from "~/lib/api/endpoints/buyer/checkout.api";
import { invalidateAllCart } from "~/lib/api/endpoints/buyer/cart.api";
import { invalidateAllOrders } from "~/lib/api/endpoints/buyer/orders.api";
import type { PlaceOrderResponse } from "~/lib/api/types/checkout.types";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type PlaceOrderActionResult =
  | { success: true; data: PlaceOrderResponse }
  | { success: false; error: { message: string; statusCode?: number; code?: string } };

export const placeOrderAction = action(
  async (input: PlaceOrderRequest): Promise<PlaceOrderActionResult> => {
    "use server";
    try {
      const result = await placeOrder(input);
      invalidateAllCart();
      invalidatePriceBreakdown();
      invalidateAllOrders(result.orderGroup.orderGroupId);
      return { success: true, data: result };
    } catch (error) {
      const { statusCode, message, code } = normalizeApiError(error, "Failed to place order");
      return { success: false, error: { statusCode, message, code } };
    }
  },
  "place-order",
);
