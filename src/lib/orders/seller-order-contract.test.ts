import { describe, expect, it } from "vitest";
import { sellerOrderCancelSchema, sellerOrderShipSchema, sellerOrderStatusSchema, toEstimatedDeliveryTimestamp } from "./seller-order-contract";

describe("seller order request contracts", () => {
  it("converts a date input into an API-compatible timestamp without shifting the day", () => {
    expect(toEstimatedDeliveryTimestamp("2026-12-08")).toBe("2026-12-08T00:00:00.000Z");
    expect(toEstimatedDeliveryTimestamp("")).toBeUndefined();
    expect(() => toEstimatedDeliveryTimestamp("2026-02-30")).toThrow();
    expect(sellerOrderShipSchema.safeParse({ shippingMethod: "SELF_DELIVERY", estimatedDelivery: "2026-12-08" }).success).toBe(false);
  });
  it("requires both courier fields and enforces text limits", () => {
    expect(sellerOrderShipSchema.safeParse({ carrier: "Courier", trackingNumber: " " }).success).toBe(false);
    expect(sellerOrderShipSchema.safeParse({ carrier: "Courier", trackingNumber: "X".repeat(101) }).success).toBe(false);
    expect(sellerOrderShipSchema.parse({ carrier: " Courier ", trackingNumber: " ABC " })).toMatchObject({
      shippingMethod: "COURIER", carrier: "Courier", trackingNumber: "ABC",
    });
  });
  it("drops courier-only values for pickup and self delivery", () => {
    for (const shippingMethod of ["CUSTOMER_PICKUP", "SELF_DELIVERY"]) {
      const result = sellerOrderShipSchema.parse({ shippingMethod, carrier: "Old courier", trackingNumber: "ABC" });
      expect(result.carrier).toBeUndefined();
      expect(result.trackingNumber).toBeUndefined();
    }
  });
  it("enforces cancellation reasons and validates concurrency tokens", () => {
    expect(sellerOrderCancelSchema.safeParse({ reason: " " }).success).toBe(false);
    expect(sellerOrderCancelSchema.safeParse({ reason: "X".repeat(1001) }).success).toBe(false);
    expect(sellerOrderStatusSchema.safeParse({ status: "PROCESSING", expectedUpdatedAt: "invalid" }).success).toBe(false);
    expect(sellerOrderStatusSchema.safeParse({ status: "PROCESSING", expectedUpdatedAt: "2026-12-07T09:00:00.000Z" }).success).toBe(true);
  });
});
