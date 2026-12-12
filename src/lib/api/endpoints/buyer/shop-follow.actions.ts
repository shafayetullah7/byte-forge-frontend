import { formAction } from "@solidjs/router";
import { followShop, unfollowShop } from "./shop-follow.api";
import { shopFollowIntentSchema, validateFavoriteRequest } from "~/lib/favorites/favorites-contract";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type ShopFollowMutationResult =
  | { success: true; following: boolean }
  | { success: false; error: { message: string; statusCode?: number } };

export const toggleShopFollowAction = formAction(
  async (input: { slug: string; follow: boolean }): Promise<ShopFollowMutationResult> => {
    "use server";
    try {
      const intent = validateFavoriteRequest(shopFollowIntentSchema, input);
      if (intent.follow) {
        await followShop(intent.slug);
      } else {
        await unfollowShop(intent.slug);
      }
      return { success: true, following: intent.follow };
    } catch (error) {
      const { statusCode, message } = normalizeApiError(error, "Failed to update shop follow");
      return { success: false, error: { statusCode, message } };
    }
  },
  "toggle-shop-follow",
);
