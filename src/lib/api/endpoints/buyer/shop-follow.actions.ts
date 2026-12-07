import { action } from "@solidjs/router";
import { followShop, unfollowShop } from "./shop-follow.api";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type ShopFollowMutationResult =
  | { success: true; following: boolean }
  | { success: false; error: { message: string; statusCode?: number } };

export const toggleShopFollowAction = action(
  async (input: { slug: string; follow: boolean }): Promise<ShopFollowMutationResult> => {
    "use server";
    try {
      if (input.follow) {
        await followShop(input.slug);
      } else {
        await unfollowShop(input.slug);
      }
      return { success: true, following: input.follow };
    } catch (error) {
      const { statusCode, message } = normalizeApiError(error, "Failed to update shop follow");
      return { success: false, error: { statusCode, message } };
    }
  },
  "toggle-shop-follow",
);
