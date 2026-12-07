import { revalidate } from "@solidjs/router";
import { getShop, getShopStatus } from "~/lib/context/shop-context";
import { sellerShopApi } from "~/lib/api/endpoints/seller/shop-detail.api";
import { getSellerStorefront } from "~/lib/api/endpoints/seller/storefront.api";
import { getPublicShops, getPublicShopBySlug } from "~/lib/api/endpoints/public/shops.api";
import { listShops, getShopBySlug, getSimilarShops } from "~/lib/public-shops/public-shop.service";

/** Refresh both raw and mapped shop views, including old slugs after a rename or deletion. */
export function refreshShopMutationCaches() {
  return Promise.allSettled([
    getShop.key, getShopStatus.key, sellerShopApi.getVerificationStatus.key,
    getSellerStorefront.key, getPublicShops.key, getPublicShopBySlug.key,
    listShops.key, getShopBySlug.key, getSimilarShops.key,
  ].map(key => Promise.resolve().then(() => revalidate(key))));
}
