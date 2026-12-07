import { z } from "zod";
import { ApiError } from "~/lib/api/types";

export const MAX_STOCK_QUANTITY = 2147483647;
export const MAX_INVENTORY_REFERENCE_LENGTH = 50;
export const MAX_INVENTORY_REASON_LENGTH = 500;

const reason = z.string().trim().min(1).max(MAX_INVENTORY_REASON_LENGTH);
const reference = {
  referenceType: z.string().trim().min(1).max(MAX_INVENTORY_REFERENCE_LENGTH).optional(),
  referenceId: z.string().trim().min(1).max(255).optional(),
};
const positiveQuantity = z.number().int().min(1).max(MAX_STOCK_QUANTITY);
const variantId = z.string().uuid();
export const restockRequestSchema = z.object({ variantId, quantity: positiveQuantity, ...reference, reason: reason.optional() });
export const adjustStockRequestSchema = z.object({
  variantId, quantityChange: z.number().int().min(-MAX_STOCK_QUANTITY).max(MAX_STOCK_QUANTITY).refine(value => value !== 0),
  ...reference, reason,
});
export const damagedRequestSchema = z.object({ variantId, quantity: positiveQuantity, reason: reason.optional() });

export function validateInventoryRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError(result.error.issues[0]?.message ?? "Invalid inventory request", 400);
  return result.data;
}

/** Never silently truncate fractional or malformed input. Zero is invalid for stock mutations. */
export function parseStockInteger(value: string): number {
  if (!/^-?\d+$/.test(value)) return 0;
  const quantity = Number(value);
  return Number.isSafeInteger(quantity) && Math.abs(quantity) <= MAX_STOCK_QUANTITY ? quantity : 0;
}
