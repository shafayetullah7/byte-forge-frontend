import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { placeOrderResponseSchema, type PriceBreakdownResponse, type PlaceOrderResponse, type PaymentMethod } from "../../types/checkout.types";
import { ApiError } from "../../types";
import { parseCheckoutPrice } from "~/lib/cart/checkout-price";

export interface CalculatePriceBreakdownRequest {
  addressId: string;
  itemIds: string[];
}

export interface PlaceOrderRequest {
  addressId: string;
  itemIds: string[];
  paymentMethod: PaymentMethod;
  notes?: string;
}

/**
 * Calculate price breakdown for checkout
 * Uses query() with POST for SSR support and caching
 */
export const calculatePriceBreakdown = query(
  async (request: CalculatePriceBreakdownRequest): Promise<PriceBreakdownResponse> => {
    "use server";
    const data = await fetcher<unknown>(
      "/api/v1/user/buyer/checkout/price-breakdown",
      {
        method: "POST",
        body: JSON.stringify(request),
      }
    );
    return parseCheckoutPrice(data, request.itemIds);
  },
  "buyer-checkout-price-breakdown"
);

/**
 * Place order with the specified payment method
 */
export const placeOrder = async (request: PlaceOrderRequest): Promise<PlaceOrderResponse> => {
  const data = await fetcher<unknown>(
    "/api/v1/user/buyer/checkout/place-order",
    {
      method: "POST",
      body: JSON.stringify(request),
    }
  );
  const parsed = placeOrderResponseSchema.safeParse(data);
  if (!parsed.success) throw new ApiError("Invalid order placement response", 502);
  return parsed.data;
};

export const invalidatePriceBreakdown = () => revalidate(calculatePriceBreakdown.key);
