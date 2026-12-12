import { describe, expect, it } from "vitest";
import { parseCheckoutPrice } from "./checkout-price";
import { readConfirmationGroupId, verifiedConfirmationOrder } from "./order-confirmation";
import type { OrderDetail, OrderGroupDetailResponse } from "~/lib/api/types/order.types";

const item = { id: "item-1", variantId: "variant-1", quantity: 2, price: "10.00",
  lineTotal: "20.00", productName: "Plant", productSlug: "plant", shopId: "shop-1",
  shopName: "Shop", thumbnail: null, stockStatus: "in_stock", availableQuantity: 5 };
const quote = { breakdown: { subtotal: "20.00", shipping: "0", tax: "0", total: "20.00",
  shopBreakdowns: [{ shopId: "shop-1", shopName: "Shop", items: [item], itemsSubtotal: "20.00", shippingCost: "0" }] } };
const groupId = "12345678-1234-1234-1234-123456789abc";
const order: OrderDetail = {
  id: "order-1", orderNumber: "BF-123", shopId: "shop-1", shopName: "Shop", shopLogo: null,
  status: "PENDING_PAYMENT", paymentStatus: "PENDING", paymentMethod: "COD",
  subtotal: "20.00", shippingCost: "0", tax: "0", total: "20.00", notes: null,
  cancelledAt: null, cancelledReason: null, createdAt: "", updatedAt: "",
  address: null, items: [], statusHistory: [],
};
const response: OrderGroupDetailResponse = { success: true, message: "OK",
  data: { id: groupId, totalAmount: "20.00", createdAt: "", updatedAt: "", orders: [order] } };

describe("checkout price contract", () => {
  it("accepts the actual quote shape including zero-valued money", () => {
    expect(parseCheckoutPrice(quote, ["item-1"])).toEqual(quote);
  });
  it("rejects invalid money and malformed price responses", () => {
    expect(() => parseCheckoutPrice({ breakdown: { ...quote.breakdown, total: "NaN" } }, ["item-1"])).toThrow("Invalid checkout price");
  });
  it("rejects partial, unexpected or duplicated item selection", () => {
    for (const ids of [["item-1", "missing"], ["other"], ["item-1", "item-1"], []]) {
      expect(() => parseCheckoutPrice(quote, ids)).toThrow("Checkout items have changed");
    }
  });
});
describe("authoritative order confirmation", () => {
  it("accepts a single valid group identifier, not arbitrary paths or repeated parameters", () => {
    expect(readConfirmationGroupId(groupId)).toBe(groupId);
    expect(readConfirmationGroupId("../stats")).toBe("");
    expect(readConfirmationGroupId([groupId, groupId])).toBe("");
  });
  it("uses the authenticated response order rather than URL display parameters", () => {
    expect(verifiedConfirmationOrder(response, groupId)).toBe(order);
  });
  it("rejects missing orders and mismatched groups", () => {
    expect(() => verifiedConfirmationOrder(response, "other")).toThrow("Invalid order confirmation");
    expect(() => verifiedConfirmationOrder({ ...response, data: { ...response.data, orders: [] } }, groupId)).toThrow("Invalid order confirmation");
  });
});
