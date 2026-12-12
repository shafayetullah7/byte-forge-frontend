import { formAction } from "@solidjs/router";
import {
  removeCartItem,
  updateCartItem,
} from "~/lib/api/endpoints/buyer/cart.api";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type CartMutationResult =
  | { success: true }
  | { success: false; error: { message: string; statusCode?: number } };

export const updateCartItemAction = formAction(
  async (input: { itemId: string; quantity: number }): Promise<CartMutationResult> => {
    "use server";
    try {
      await updateCartItem(input.itemId, { quantity: input.quantity });
      return { success: true };
    } catch (error) {
      const { statusCode, message } = normalizeApiError(error, "Cart operation failed");
      return { success: false, error: { statusCode, message } };
    }
  },
  "update-cart-item",
);

export const removeCartItemAction = formAction(
  async (input: { itemId: string }): Promise<CartMutationResult> => {
    "use server";
    try {
      await removeCartItem(input.itemId);
      return { success: true };
    } catch (error) {
      const { statusCode, message } = normalizeApiError(error, "Cart operation failed");
      return { success: false, error: { statusCode, message } };
    }
  },
  "remove-cart-item",
);
