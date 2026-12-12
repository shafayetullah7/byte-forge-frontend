import type { PublicShopProduct } from "~/lib/types/public/shops.types";

/** Compatibility helper: do not fabricate unavailable product categories. */
export function mergeProductWithPlaceholders(product: PublicShopProduct): PublicShopProduct {
  return product;
}
