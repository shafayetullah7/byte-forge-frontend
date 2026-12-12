import { describe, expect, it } from "vitest";
import { paymentMethodSchema, placeOrderResponseSchema } from "~/lib/api/types/checkout.types";
import { buildOrderConfirmationPath } from "./confirmation-path";

const orderGroup = {
  orderGroupId: "group-1",
  orderNumbers: ["BF-123", "BF-124"],
  totalAmount: "1000.00",
  orders: [
    { orderId: "order-1", orderNumber: "BF-123", shopId: "shop-1", shopName: "Shop 1", total: "400.00", itemCount: 1 },
    { orderId: "order-2", orderNumber: "BF-124", shopId: "shop-2", shopName: "Shop 2", total: "600.00", itemCount: 2 },
  ],
};

describe("checkout backend contract", () => {
  it("accepts the actual order placement command result without a fictitious id", () => {
    expect(placeOrderResponseSchema.parse({ orderGroup })).toEqual({ orderGroup });
  });

  it("rejects an incomplete order acknowledgement instead of navigating to success", () => {
    expect(placeOrderResponseSchema.safeParse({ orderGroup: { ...orderGroup, orderGroupId: undefined } }).success).toBe(false);
    expect(placeOrderResponseSchema.safeParse({ orderGroup: { ...orderGroup, orderNumbers: [] } }).success).toBe(false);
    expect(placeOrderResponseSchema.safeParse({ orderGroup: { ...orderGroup, orders: [] } }).success).toBe(false);
  });

  it("preserves the backend payment keys and rejects unsupported keys", () => {
    for (const key of ["COD", "CARD", "BKASH", "NAGAD", "SSLCOMMERCE"]) {
      expect(paymentMethodSchema.parse(key)).toBe(key);
    }
    expect(paymentMethodSchema.safeParse("OTHER").success).toBe(false);
  });

  it("encodes the actual order group and order number in the confirmation path", () => {
    const path = buildOrderConfirmationPath({ ...orderGroup, orderNumbers: ["BF&123"] }, "COD");
    const url = new URL(path, "https://store.example");
    expect(url.pathname).toBe("/checkout/confirmation");
    expect(url.searchParams.get("groupId")).toBe("group-1");
    expect(url.searchParams.get("order")).toBe("BF&123");
    expect(url.searchParams.get("method")).toBe("COD");
  });
});
