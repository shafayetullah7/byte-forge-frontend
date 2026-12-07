import { describe, expect, it } from "vitest";
import { assertCartQuantity, assertCartBatchSize, cartQuantityLimit, buildCheckoutPath, selectCheckoutCartItems } from "./cart-contract";

describe("cart backend constraints", () => {
  it("accepts whole quantities within backend bounds and zero only for bulk update", () => {
    for (const value of [1, 999]) expect(() => assertCartQuantity(value)).not.toThrow();
    for (const value of [0, -1, 1000, 1.5, NaN]) expect(() => assertCartQuantity(value)).toThrow();
    expect(() => assertCartQuantity(0, true)).not.toThrow();
  });
  it("enforces bulk batch bounds", () => {
    for (const size of [1, 50]) expect(() => assertCartBatchSize(size)).not.toThrow();
    for (const size of [0, 51, 2.5]) expect(() => assertCartBatchSize(size)).toThrow();
  });
  it("does not treat zero stock as unlimited", () => {
    expect(cartQuantityLimit(0)).toBe(0);
    expect(cartQuantityLimit(1000)).toBe(999);
    expect(cartQuantityLimit(3)).toBe(3);
  });
  it("preserves explicit variant selection after guest cart item IDs change", () => {
    const path = buildCheckoutPath([{ variantId: "a" }, { variantId: "a" }]);
    const search = new URL(path, "https://store.example").search;
    const items = [{ id: "new-id", variantId: "a" }, { id: "other", variantId: "b" }];
    expect(selectCheckoutCartItems(items, search)).toEqual([items[0]]);
    expect(selectCheckoutCartItems(items, "")).toEqual(items);
    expect(selectCheckoutCartItems(items, "?variant=missing")).toEqual([]);
  });
});
