import { describe, expect, it } from "vitest";
import { sellerAnalyticsOverviewSchema } from "~/lib/api/types/seller/analytics.types";
import { formatAnalyticsRevenue } from "./analytics-display";

const empty = { ordersLast30Days: { count: 0, revenue: "0.00" }, topProducts: [], followerCount: 0, publishedCampaignsCount: 0, publishedArticlesCount: 0 };

describe("seller analytics contract", () => {
  it("accepts an authoritative empty overview and displays actual zero revenue", () => {
    expect(sellerAnalyticsOverviewSchema.parse(empty)).toEqual(empty);
    expect(formatAnalyticsRevenue("0.00")).toBe("৳0.00");
  });
  it("rejects invalid counts and non-decimal revenue", () => {
    expect(sellerAnalyticsOverviewSchema.safeParse({ ...empty, followerCount: -1 }).success).toBe(false);
    expect(sellerAnalyticsOverviewSchema.safeParse({ ...empty, ordersLast30Days: { count: 1, revenue: "NaN" } }).success).toBe(false);
    expect(sellerAnalyticsOverviewSchema.safeParse({ ...empty, ordersLast30Days: { count: 1, revenue: 0 } }).success).toBe(false);
  });
  it("accepts historical product projections with missing catalog details", () => {
    expect(sellerAnalyticsOverviewSchema.safeParse({ ...empty, topProducts: [{ productId: "11111111-1111-4111-8111-111111111111", name: "Historical plant", slug: null, thumbnail: null, unitsSold: 2, revenue: "20.50" }] }).success).toBe(true);
  });
  it("preserves decimal precision for large revenue amounts", () => {
    expect(formatAnalyticsRevenue("9007199254740993.01").replaceAll(",", "")).toBe("৳9007199254740993.01");
  });
});
