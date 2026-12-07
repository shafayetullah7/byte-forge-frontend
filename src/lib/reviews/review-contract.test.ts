import { describe, expect, it } from "vitest";
import { createReviewSchema, reportReviewSchema, sellerReviewFilterSchema } from "./review-contract";

const orderItemId = "123e4567-e89b-42d3-a456-426614174000";

describe("review contracts", () => {
  it("trims optional review text and accepts rating-only reviews", () => {
    expect(createReviewSchema.parse({ orderItemId, rating: 5, title: "  Healthy  ", comment: null })).toEqual({ orderItemId, rating: 5, title: "Healthy", comment: null });
    expect(createReviewSchema.safeParse({ orderItemId, rating: 1 }).success).toBe(true);
  });
  it("rejects invalid order item identifiers, ratings and oversized text", () => {
    for (const rating of [0, 6, 2.5, NaN]) expect(createReviewSchema.safeParse({ orderItemId, rating }).success).toBe(false);
    expect(createReviewSchema.safeParse({ orderItemId: "invalid", rating: 5 }).success).toBe(false);
    expect(createReviewSchema.safeParse({ orderItemId, rating: 5, title: "x".repeat(256) }).success).toBe(false);
    expect(createReviewSchema.safeParse({ orderItemId, rating: 5, comment: "x".repeat(3001) }).success).toBe(false);
  });
  it("enforces report text bounds and trims reason", () => {
    expect(reportReviewSchema.parse({ reason: "  Spam  " })).toEqual({ reason: "Spam" });
    expect(reportReviewSchema.safeParse({ reason: "  x " }).success).toBe(false);
    expect(reportReviewSchema.safeParse({ reason: "Spam", details: "x".repeat(2001) }).success).toBe(false);
  });
  it("enforces pagination and moderation status constraints", () => {
    expect(sellerReviewFilterSchema.safeParse({ page: 1, limit: 10, rating: 4, status: "APPROVED" }).success).toBe(true);
    for (const input of [{ page: 0 }, { limit: 101 }, { rating: 6 }, { status: "UNKNOWN" }]) expect(sellerReviewFilterSchema.safeParse(input).success).toBe(false);
  });
});
