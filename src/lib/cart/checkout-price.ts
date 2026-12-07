import { ApiError } from "~/lib/api/types";
import { priceBreakdownResponseSchema, type PriceBreakdownResponse } from "~/lib/api/types/checkout.types";

/** The preview endpoint can omit missing cart items. Never approve a partial quote. */
export function parseCheckoutPrice(data: unknown, itemIds: readonly string[]): PriceBreakdownResponse {
  const parsed = priceBreakdownResponseSchema.safeParse(data);
  if (!parsed.success) throw new ApiError("Invalid checkout price response", 502);
  const returned = parsed.data.breakdown.shopBreakdowns.flatMap(shop => shop.items.map(item => item.id));
  const requested = new Set(itemIds);
  if (requested.size === 0 || requested.size !== itemIds.length ||
      returned.length !== requested.size || new Set(returned).size !== requested.size ||
      returned.some(id => !requested.has(id))) {
    throw new ApiError("Checkout items have changed. Review your cart.", 409);
  }
  return parsed.data;
}
