import { z } from "zod";
import { ApiError } from "~/lib/api/types";

export const shippingMethodSchema = z.enum(["COURIER", "SELF_DELIVERY", "CUSTOMER_PICKUP"]);
const expectedUpdatedAt = z.string().datetime().optional();
const optionalText = (max: number) => z.string().trim().max(max).optional();

export const sellerOrderStatusSchema = z.object({
  status: z.enum(["PENDING_PAYMENT", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "COMPLETED", "CANCELLED", "EXPIRED"]),
  notes: optionalText(1000),
  expectedUpdatedAt,
});

export const sellerOrderCancelSchema = z.object({
  reason: z.string().trim().min(1).max(1000),
  expectedUpdatedAt,
});

export const sellerOrderShipSchema = z.object({
  carrier: optionalText(100),
  trackingNumber: optionalText(100),
  shippingMethod: shippingMethodSchema.default("COURIER"),
  estimatedDelivery: z.string().datetime().optional(),
  notes: optionalText(500),
  expectedUpdatedAt,
}).superRefine((data, ctx) => {
  if (data.shippingMethod !== "COURIER") return;
  if (!data.carrier) ctx.addIssue({ code: "custom", path: ["carrier"], message: "Carrier is required for courier shipments" });
  if (!data.trackingNumber) ctx.addIssue({ code: "custom", path: ["trackingNumber"], message: "Tracking number is required for courier shipments" });
}).transform(data => data.shippingMethod === "COURIER" ? data : {
  ...data, carrier: undefined, trackingNumber: undefined,
});

export function validateSellerOrderRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError(result.error.issues[0]?.message ?? "Invalid seller order request", 400);
  return result.data;
}

/** Preserve the selected calendar date as UTC midnight for the API datetime contract. */
export function toEstimatedDeliveryTimestamp(date: string): string | undefined {
  if (!date) return undefined;
  if (!z.string().date().safeParse(date).success) {
    throw new ApiError("Invalid estimated delivery date", 400);
  }
  return `${date}T00:00:00.000Z`;
}
