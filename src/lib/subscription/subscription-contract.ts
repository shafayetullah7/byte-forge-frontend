import { z } from "zod";
import { ApiError } from "~/lib/api/types";

export const subscriptionCouponSchema = z.object({ code: z.string().trim().min(1).max(64) });
export const subscriptionCheckoutSchema = z.object({ planId: z.string().uuid() });
export const subscriptionInvoiceParamsSchema = z.object({
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

export function validateSubscriptionRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError(result.error.issues[0]?.message ?? "Invalid subscription request", 400, {
    success: false, message: result.error.issues[0]?.message ?? "Invalid subscription request",
    error: { code: "VALIDATION_ERROR" },
  });
  return result.data;
}

/** The current backend creates standard Stripe-hosted sessions. */
export function isStripeSessionUrl(value: string, kind: "checkout" | "portal"): boolean {
  try {
    const url = new URL(value);
    const host = kind === "checkout" ? "checkout.stripe.com" : "billing.stripe.com";
    return url.protocol === "https:" && url.host === host && !url.username && !url.password;
  } catch {
    return false;
  }
}
export const subscriptionCheckoutResponseSchema = z.object({
  url: z.string().refine(value => isStripeSessionUrl(value, "checkout"), "Invalid Stripe checkout URL"),
  sessionId: z.string().min(1),
});
export const subscriptionPortalResponseSchema = z.object({
  url: z.string().refine(value => isStripeSessionUrl(value, "portal"), "Invalid Stripe billing portal URL"),
});
export function validateSubscriptionSession<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError("Invalid payment session response", 502);
  return result.data;
}
