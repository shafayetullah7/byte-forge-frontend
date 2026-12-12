import { describe, expect, it } from "vitest";
import { catalogQueryParams, catalogFilterSchema, parseSearchSuggestions, searchSuggestRequestSchema } from "./public-catalog-contract";
import { parsePlantsSearchParams } from "./plants-url";
import { buildPlantsSearchHref, readPlantsSearchParam } from "./plants-search-param";

describe("public catalog contract", () => {
  it("omits false stock filtering and serializes valid tag IDs", () => {
    const id = "11111111-1111-4111-8111-111111111111";
    expect(catalogQueryParams({ inStockOnly: false, tagIds: [id] })).toMatchObject({ inStockOnly: undefined, tagIds: id });
    expect(catalogQueryParams({ inStockOnly: true }).inStockOnly).toBe(true);
    expect(catalogFilterSchema.safeParse({ tagIds: Array(11).fill(id) }).success).toBe(false);
  });
  it("rejects malformed URL prices and pages", () => {
    expect(parsePlantsSearchParams({ minPrice: "10junk", maxPrice: "Infinity", page: "2x" })).toMatchObject({ minPrice: "", maxPrice: "", page: 1 });
    expect(parsePlantsSearchParams({ page: "21474837" }).page).toBe(1);
    expect(parsePlantsSearchParams({ minPrice: "0", maxPrice: "50.25" })).toMatchObject({ minPrice: "0", maxPrice: "50.25" });
  });
  it("bounds full search and preserves Unicode-safe navigation", () => {
    expect(readPlantsSearchParam({ search: "a".repeat(300) })).toHaveLength(255);
    expect(() => buildPlantsSearchHref("a".repeat(254) + "🌿")).not.toThrow();
    expect(searchSuggestRequestSchema.safeParse({ q: "a", limit: 21 }).success).toBe(false);
  });
  it("rejects invalid suggestion routes instead of navigating to them", () => {
    expect(parseSearchSuggestions({ items: [] })).toEqual({ items: [] });
    expect(() => parseSearchSuggestions({ items: [{ type: "plant", slug: "../account", name: "Invalid" }] })).toThrow();
  });
});
