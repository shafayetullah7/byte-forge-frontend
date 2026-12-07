import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { validateFavoriteRequest, wishlistVariantIdSchema } from "~/lib/favorites/favorites-contract";
import type { ApiSuccessEnvelope } from "../../types/public/shops.api.types";

export interface WishlistItem {
  id: string;
  variantId: string;
  addedAt: string;
  variant: {
    id: string;
    sku: string | null;
    price: string;
  } | null;
  product: {
    id: string;
    slug: string;
    name: string;
    thumbnail: { id: string; url: string } | null;
  } | null;
  shop: {
    id: string;
    slug: string;
    name: string;
    logo: { id: string; url: string } | null;
  } | null;
}

export const getWishlist = query(
  async () => {
    "use server";
    return fetcher<ApiSuccessEnvelope<WishlistItem[]>>(
      "/api/v1/user/buyer/wishlist",
      { unwrapData: false },
    );
  },
  "buyer-wishlist",
);

export async function addWishlistItem(variantId: string) {
  const id = validateFavoriteRequest(wishlistVariantIdSchema, variantId);
  const response = await fetcher<ApiSuccessEnvelope<{ id: string | null; variantId: string; createdAt: string | null }>>(
    "/api/v1/user/buyer/wishlist/items",
    { method: "POST", body: JSON.stringify({ variantId: id }), unwrapData: false },
  );
  return response.data;
}

export async function removeWishlistItem(variantId: string) {
  const id = validateFavoriteRequest(wishlistVariantIdSchema, variantId);
  const response = await fetcher<ApiSuccessEnvelope<{ removed: boolean; variantId: string }>>(
    `/api/v1/user/buyer/wishlist/items/${id}`,
    { method: "DELETE", unwrapData: false },
  );
  return response.data;
}

export const invalidateWishlist = () => revalidate(getWishlist.keyFor());
