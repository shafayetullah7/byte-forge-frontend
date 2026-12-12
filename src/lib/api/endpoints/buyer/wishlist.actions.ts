import { formAction } from "@solidjs/router";
import { addWishlistItem, removeWishlistItem } from "./wishlist.api";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type WishlistMutationResult =
  | { success: true }
  | { success: false; error: { message: string; statusCode?: number } };

export const addToWishlistAction = formAction(
  async (input: { variantId: string }): Promise<WishlistMutationResult> => {
    "use server";
    try {
      await addWishlistItem(input.variantId);
      return { success: true };
    } catch (error) {
      const { statusCode, message } = normalizeApiError(error, "Failed to add to wishlist");
      return { success: false, error: { statusCode, message } };
    }
  },
  "add-to-wishlist",
);

export const removeFromWishlistAction = formAction(
  async (input: { variantId: string }): Promise<WishlistMutationResult> => {
    "use server";
    try {
      await removeWishlistItem(input.variantId);
      return { success: true };
    } catch (error) {
      const { statusCode, message } = normalizeApiError(error, "Failed to remove from wishlist");
      return { success: false, error: { statusCode, message } };
    }
  },
  "remove-from-wishlist",
);
