import { describe, expect, it } from "vitest";
import { z } from "zod";
import { categoryTreeSchema, divisionSchema, tagGroupSchema, parsePublicResponse } from "./public-reference-contract";
import { publicReviewFilterSchema, publicReviewResponseSchema, featuredReviewLimitSchema } from "~/lib/reviews/public-review-contract";

const id = "11111111-1111-4111-8111-111111111111";
describe("public reference and review contracts", () => {
  it("accepts the slim recursive category tree rather than requiring flat category fields", () => {
    const child = { id, slug: "fern", name: "Fern", childrenCount: 0, parentId: id, children: [] };
    const parent = { ...child, parentId: null, childrenCount: 1, children: [child] };
    expect(parsePublicResponse(z.array(categoryTreeSchema), [parent], "category tree")).toEqual([parent]);
    expect(() => parsePublicResponse(categoryTreeSchema, { ...parent, children: [null] }, "category tree")).toThrow();
  });
  it("validates localized tags and geographic identifiers", () => {
    expect(divisionSchema.safeParse({ id, code: "30", name: "ঢাকা", districts: [] }).success).toBe(true);
    expect(tagGroupSchema.safeParse({ id, slug: "care", name: "Care", description: null, tags: [{ id, slug: "easy", name: "Easy", description: null, usageCount: -1 }] }).success).toBe(false);
  });
  it("validates review pagination and keeps global summary separate from page totals", () => {
    expect(publicReviewFilterSchema.safeParse({ page: 2, limit: 10, rating: 5 }).success).toBe(true);
    expect(publicReviewFilterSchema.safeParse({ rating: 6, page: 0 }).success).toBe(false);
    expect(featuredReviewLimitSchema.safeParse(101).success).toBe(false);
    const response = { summary: { total: 25, average: 4.5, distribution: [] }, reviews: [], meta: { page: 3, limit: 10, total: 25, pages: 3 } };
    expect(publicReviewResponseSchema.parse(response)).toEqual(response);
  });
});
