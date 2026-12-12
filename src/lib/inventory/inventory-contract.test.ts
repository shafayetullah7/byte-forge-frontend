import { describe, expect, it } from "vitest";
import { adjustStockRequestSchema, damagedRequestSchema, restockRequestSchema, validateInventoryRequest, parseStockInteger, MAX_STOCK_QUANTITY } from "./inventory-contract";

const variantId = "12345678-1234-4234-8234-123456789abc";

describe("seller inventory request contracts", () => {
  it("rejects fractional and malformed stock inputs rather than truncating", () => {
    for (const input of ["1.5", "12abc", "1e3", "", "2147483648"]) expect(parseStockInteger(input)).toBe(0);
    expect(parseStockInteger("-12")).toBe(-12);
    expect(parseStockInteger(String(MAX_STOCK_QUANTITY))).toBe(MAX_STOCK_QUANTITY);
  });
  it("requires a nonempty adjustment reason and a nonzero integer change", () => {
    expect(adjustStockRequestSchema.safeParse({ variantId, quantityChange: -2, reason: "  Correction  " }).data?.reason).toBe("Correction");
    for (const reason of ["", "   ", undefined, "x".repeat(501)]) {
      expect(adjustStockRequestSchema.safeParse({ variantId, quantityChange: 1, reason }).success).toBe(false);
    }
    expect(adjustStockRequestSchema.safeParse({ variantId, quantityChange: 0, reason: "Correction" }).success).toBe(false);
  });
  it("enforces positive stock and storage bounds for additions and damage", () => {
    for (const schema of [restockRequestSchema, damagedRequestSchema]) {
      expect(schema.safeParse({ variantId, quantity: 1 }).success).toBe(true);
      for (const quantity of [0, -1, 0.5, MAX_STOCK_QUANTITY + 1]) {
        expect(schema.safeParse({ variantId, quantity }).success).toBe(false);
      }
    }
  });
  it("validates references and variant IDs before sending mutations", () => {
    expect(validateInventoryRequest(restockRequestSchema, { variantId, quantity: 2, referenceType: " delivery " }).referenceType).toBe("delivery");
    expect(() => validateInventoryRequest(restockRequestSchema, { variantId, quantity: 2, referenceType: "x".repeat(51) })).toThrow();
    expect(() => validateInventoryRequest(damagedRequestSchema, { variantId: "bad-id", quantity: 2 })).toThrow();
  });
});
