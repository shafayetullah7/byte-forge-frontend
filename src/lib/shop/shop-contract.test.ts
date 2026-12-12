import { describe, expect, it } from "vitest";
import { averagePositiveBaseCost, buildBulkShippingRates, shippingRatesRequestSchema, shippingCostSchema, storefrontListSchema, storefrontProfileSchema, shopBrandingSchema, shopInfoRequestSchema, shopContactRequestSchema, shopAddressRequestSchema, shopVerificationRequestSchema } from "./shop-contract";

const districtId = "123e4567-e89b-42d3-a456-426614174000";
const district = { districtId, districtName: "Dhaka", divisionName: "Dhaka", cost: "100", costPerKg: "20" };
describe("seller shop contracts", () => {
  it("preserves unspecified shipping charges and supports explicitly setting zero", () => {
    expect(buildBulkShippingRates([district], "0", "")).toEqual([{ districtId, cost: "0", costPerKg: "20" }]);
    expect(buildBulkShippingRates([district], "", "0")).toEqual([{ districtId, cost: "100", costPerKg: "0" }]);
    expect(buildBulkShippingRates([district], "", "")).toEqual([]);
  });
  it("rejects malformed, out-of-range and overly precise currency instead of silently clamping it", () => {
    for (const value of ["12abc", "-1", "1.234", "1000000", "1e2", ""]) expect(shippingCostSchema.safeParse(value).success).toBe(false);
    expect(shippingCostSchema.parse("999999.99")).toBe("999999.99");
    expect(shippingRatesRequestSchema.safeParse({ rates: [{ districtId, cost: 10 }, { districtId, cost: 20 }] }).success).toBe(false);
  });
  it("does not produce NaN when only per-kilogram charges are configured", () => {
    expect(averagePositiveBaseCost([{ ...district, cost: "0" }])).toBe(0);
    expect(averagePositiveBaseCost([district])).toBe(100);
  });
  it("validates branding and bilingual storefront content without requiring unrelated shop fields", () => {
    expect(shopBrandingSchema.safeParse({ logoId: districtId }).success).toBe(true);
    expect(shopBrandingSchema.safeParse({ primaryColor: "#xyz" }).success).toBe(false);
    expect(storefrontProfileSchema.safeParse({ translations: { en: { tagline: "x".repeat(256) }, bn: {} } }).success).toBe(false);
    expect(storefrontListSchema.safeParse({ items: [] }).success).toBe(true);
    const item = { id: districtId, translations: { en: { text: "Hello" }, bn: { text: "Hello" } } };
    expect(storefrontListSchema.safeParse({ items: [item, item] }).success).toBe(false);
    expect(storefrontListSchema.safeParse({ items: [{ translations: { en: { text: " " }, bn: { text: "Hello" } } }] }).success).toBe(false);
  });
});


describe("shop profile and verification contracts", () => {
  it("requires valid bilingual names and permits omitted descriptions", () => {
    expect(shopInfoRequestSchema.safeParse({ translations: { en: { name: "Shop" }, bn: { name: "Shop" } } }).success).toBe(true);
    expect(shopInfoRequestSchema.safeParse({ translations: { en: { name: " " }, bn: { name: "Shop" } } }).success).toBe(false);
  });
  it("rejects empty contact requests and invalid URLs", () => {
    expect(shopContactRequestSchema.safeParse({}).success).toBe(false);
    expect(shopContactRequestSchema.safeParse({ facebook: "https://" }).success).toBe(false);
    expect(shopContactRequestSchema.safeParse({ phone: "01234567890" }).success).toBe(true);
  });
  it("checks postal codes, geographic ranges and verification document IDs", () => {
    expect(shopAddressRequestSchema.safeParse({ postalCode: "12" }).success).toBe(false);
    expect(shopAddressRequestSchema.safeParse({ latitude: "91" }).success).toBe(false);
    expect(shopAddressRequestSchema.safeParse({ latitude: "0", longitude: "0" }).success).toBe(true);
    expect(shopVerificationRequestSchema.safeParse({ tradeLicenseDocumentId: "invalid" }).success).toBe(false);
    expect(shopVerificationRequestSchema.safeParse({ tradeLicenseDocumentId: districtId }).success).toBe(true);
  });
});
