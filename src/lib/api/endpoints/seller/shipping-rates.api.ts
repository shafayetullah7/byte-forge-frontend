import { query } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { refreshQueryKeys } from "../../refresh-query-keys";
import { calculatePriceBreakdown } from "../buyer/checkout.api";
import { getPublicShippingRate } from "../public/shops.api";
import { shippingRatesRequestSchema, validateShopRequest } from "~/lib/shop/shop-contract";
import type {
  ShippingRate,
  ShippingRateWithDistrict,
  BulkUpdateShippingRatesRequest,
} from "../../types/seller.types";

/**
 * Get shipping rates for the current shop
 * Returns all 64 districts with their configured cost (defaults to "0")
 */
export const getShippingRates = query(
  async (): Promise<ShippingRateWithDistrict[]> => {
    "use server";
    return fetcher<ShippingRateWithDistrict[]>(
      "/api/v1/user/seller/shipping-rates/my-shop"
    );
  },
  "seller-shipping-rates"
);

/**
 * Bulk update shipping rates for the current shop
 * Only updates the districts provided in the request
 */
export const bulkUpdateShippingRates = async (
  data: BulkUpdateShippingRatesRequest
): Promise<ShippingRate[]> => {
  return fetcher<ShippingRate[]>(
    "/api/v1/user/seller/shipping-rates/my-shop",
    {
      method: "PUT",
      body: JSON.stringify(validateShopRequest(shippingRatesRequestSchema, data)),
    }
  );
};

/** Shipping prices affect both the public rate preview and existing checkout quotes. */
export const refreshShippingRateCaches = () => refreshQueryKeys([
  getShippingRates.key, getPublicShippingRate.key, calculatePriceBreakdown.key,
]);
