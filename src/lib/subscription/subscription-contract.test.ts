import { describe, expect, it } from "vitest";
import { subscriptionCouponSchema, subscriptionCheckoutSchema, subscriptionInvoiceParamsSchema, subscriptionCheckoutResponseSchema, subscriptionPortalResponseSchema } from "./subscription-contract";

describe("seller subscription contracts", () => {
  it("matches the coupon length and trimming rules", () => {
    expect(subscriptionCouponSchema.parse({ code: "  TEST  " })).toEqual({ code: "TEST" });
    expect(subscriptionCouponSchema.safeParse({ code: " " }).success).toBe(false);
    expect(subscriptionCouponSchema.safeParse({ code: "X".repeat(65) }).success).toBe(false);
  });
  it("validates plan identifiers and invoice pagination", () => {
    expect(subscriptionCheckoutSchema.safeParse({ planId: "invalid" }).success).toBe(false);
    expect(subscriptionCheckoutSchema.safeParse({ planId: "123e4567-e89b-42d3-a456-426614174000" }).success).toBe(true);
    expect(subscriptionInvoiceParamsSchema.safeParse({ page: 0, limit: 10 }).success).toBe(false);
    expect(subscriptionInvoiceParamsSchema.safeParse({ page: 1, limit: 101 }).success).toBe(false);
    expect(subscriptionInvoiceParamsSchema.safeParse({ page: 1, limit: 10 }).success).toBe(true);
  });
  it("only accepts valid Stripe-hosted payment destinations", () => {
    expect(subscriptionCheckoutResponseSchema.safeParse({ url: "https://checkout.stripe.com/c/pay/cs_test_example", sessionId: "cs_test_example" }).success).toBe(true);
    expect(subscriptionPortalResponseSchema.safeParse({ url: "https://billing.stripe.com/p/session/example" }).success).toBe(true);
    for (const url of ["javascript:alert(1)", "http://checkout.stripe.com", "https://checkout.stripe.com.evil.example", "https://checkout.stripe.com@evil.example", "https://user@checkout.stripe.com"]) {
      expect(subscriptionCheckoutResponseSchema.safeParse({ url, sessionId: "example" }).success).toBe(false);
    }
    expect(subscriptionPortalResponseSchema.safeParse({ url: "https://checkout.stripe.com" }).success).toBe(false);
  });
});
