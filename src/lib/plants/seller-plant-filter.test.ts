import { describe, expect, it } from "vitest";
import { buildSellerPlantFilter } from "./seller-plant-filter";

const defaults = { page: 1, limit: 10, search: "", status: "", categoryId: "", tagIds: [], sortBy: "createdAt", sortOrder: "desc" as const };

describe("seller plant filters", () => {
  it("omits empty filter values while retaining pagination and sorting", () => {
    expect(buildSellerPlantFilter(defaults)).toEqual({
      page: 1, limit: 10, search: undefined, status: undefined, categoryId: undefined,
      tagIds: undefined, sortBy: "createdAt", sortOrder: "desc",
    });
  });
  it("preserves all selected filters and the requested page", () => {
    expect(buildSellerPlantFilter({ ...defaults, page: 3, search: "fern", status: "ACTIVE", categoryId: "cat", tagIds: ["one", "two"], sortBy: "price", sortOrder: "asc" })).toEqual({
      page: 3, limit: 10, search: "fern", status: "ACTIVE", categoryId: "cat",
      tagIds: ["one", "two"], sortBy: "price", sortOrder: "asc",
    });
  });
});
