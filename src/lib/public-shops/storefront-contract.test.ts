import { describe, expect, it } from "vitest";
import { campaignFeedFilterSchema, shopDirectoryFilterSchema, shopProductsFilterSchema, normalizeShopSearch, validStorefrontPage } from "./storefront-contract";
import { parseShopsSearchParams } from "~/lib/shops/shops-url";

describe("public storefront contracts", () => {
  it("uses backend-specific pagination and sort limits", () => {
    expect(shopDirectoryFilterSchema.safeParse({ page: 2, limit: 100, sort: "rating" }).success).toBe(true);
    expect(shopProductsFilterSchema.safeParse({ sort: "followers" }).success).toBe(false);
    expect(campaignFeedFilterSchema.safeParse({ limit: 49 }).success).toBe(false);
  });
  it("rejects malformed and oversized directory page values", () => {
    expect(parseShopsSearchParams({ page: "2x" }).page).toBe(1);
    expect(parseShopsSearchParams({ page: "21474837" }).page).toBe(1);
  });
  it("normalizes search and recovers out-of-range pages", () => {
    expect(normalizeShopSearch("  nursery  ")).toBe("nursery");
    expect(normalizeShopSearch("x".repeat(256))).toHaveLength(255);
    expect(validStorefrontPage(8, 3)).toBe(3);
    expect(validStorefrontPage(8, 0)).toBe(1);
  });
});
