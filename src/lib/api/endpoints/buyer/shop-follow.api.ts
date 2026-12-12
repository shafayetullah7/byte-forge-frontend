import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { validateFavoriteRequest, followShopSlugSchema } from "~/lib/favorites/favorites-contract";
import { getPublicShopBySlug, getPublicShops } from "../public/shops.api";
import { getShopBySlug, listShops, getSimilarShops } from "~/lib/public-shops/public-shop.service";
import type { ApiSuccessEnvelope } from "../../types/public/shops.api.types";

export interface FollowedShopItem {
  followedAt: string;
  shop: {
    id: string;
    slug: string;
    name: string;
    tagline: string | null;
    isVerified: boolean;
    logo: { id: string; url: string } | null;
    banner: { id: string; url: string } | null;
  };
}

export interface FollowShopResult {
  shopId: string;
  slug: string;
  followedAt: string | null;
}

export interface UnfollowShopResult {
  shopId: string;
  slug: string;
}

export const listFollowingShops = query(
  async () => {
    "use server";
    return fetcher<ApiSuccessEnvelope<FollowedShopItem[]>>(
      "/api/v1/user/buyer/shops/following",
      { unwrapData: false },
    );
  },
  "buyer-following-shops",
);

export async function followShop(slug: string): Promise<FollowShopResult> {
  const response = await fetcher<ApiSuccessEnvelope<FollowShopResult>>(
    `/api/v1/user/buyer/shops/${validateFavoriteRequest(followShopSlugSchema, slug)}/follow`,
    { method: "POST", unwrapData: false },
  );
  return response.data;
}

export async function unfollowShop(slug: string): Promise<UnfollowShopResult> {
  const response = await fetcher<ApiSuccessEnvelope<UnfollowShopResult>>(
    `/api/v1/user/buyer/shops/${validateFavoriteRequest(followShopSlugSchema, slug)}/follow`,
    { method: "DELETE", unwrapData: false },
  );
  return response.data;
}

export const invalidateShopFollow = (slug: string) => Promise.allSettled([
  listFollowingShops.key, getPublicShopBySlug.keyFor(slug), getShopBySlug.keyFor(slug),
  getPublicShops.key, listShops.key, getSimilarShops.key,
].map(key => Promise.resolve().then(() => revalidate(key))));
