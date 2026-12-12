import { getPublicPlants, getPublicPlantBySlug } from "~/lib/api/endpoints/public/plants.api";
import { getPublicShopProducts } from "~/lib/api/endpoints/public/shops.api";
import { getShopProducts } from "~/lib/public-shops/public-shop.service";
import { listFeaturedPlants, listBudgetFindPlants, getPlantBySlug } from "~/lib/public-plants/public-plant.service";
import { calculatePriceBreakdown } from "~/lib/api/endpoints/buyer/checkout.api";

/** Public stock and prices are duplicated in raw and mapped read projections. */
export function publicCatalogKeys(): string[] {
  return [getPublicPlants.key, getPublicPlantBySlug.key, getPublicShopProducts.key,
    getShopProducts.key, listFeaturedPlants.key, listBudgetFindPlants.key, getPlantBySlug.key,
    calculatePriceBreakdown.key];
}
