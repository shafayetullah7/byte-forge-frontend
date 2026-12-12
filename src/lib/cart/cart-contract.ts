import { ApiError } from "~/lib/api/types";
import type { CartItem } from "~/lib/api/types/cart.types";

export const MAX_CART_ITEM_QUANTITY = 999;
export const MAX_CART_BATCH_SIZE = 50;

export function assertCartQuantity(quantity: number, allowZero = false): void {
  if (!Number.isInteger(quantity) || quantity < (allowZero ? 0 : 1) || quantity > MAX_CART_ITEM_QUANTITY) {
    throw new ApiError("Invalid cart quantity", 400);
  }
}

export function assertCartBatchSize(size: number): void {
  if (!Number.isInteger(size) || size < 1 || size > MAX_CART_BATCH_SIZE) {
    throw new ApiError("Invalid cart batch size", 400);
  }
}

export function cartQuantityLimit(maxQuantity: number): number {
  return Math.max(0, Math.min(MAX_CART_ITEM_QUANTITY, Math.floor(maxQuantity)));
}

/** Variants survive backend guest-cart merging even when cart item IDs change. */
export function buildCheckoutPath(items: readonly Pick<CartItem, "variantId">[]): string {
  const params = new URLSearchParams();
  for (const id of new Set(items.map(item => item.variantId))) params.append("variant", id);
  return `/checkout?${params.toString()}`;
}

export function selectCheckoutCartItems<T extends Pick<CartItem, "variantId">>(
  items: readonly T[], search: string,
): T[] {
  const params = new URLSearchParams(search);
  if (!params.has("variant")) return [...items];
  const ids = new Set(params.getAll("variant"));
  return items.filter(item => ids.has(item.variantId));
}
