import { describe, expect, it } from "vitest";
import { buildFilterParams, parseOrderPage, readOrderSearchParam } from "./utils";

describe("buyer order filters", () => {
  it("reads the first URL value and handles missing or empty arrays", () => {
    expect(readOrderSearchParam(["CONFIRMED", "SHIPPED"])).toBe("CONFIRMED");
    expect(readOrderSearchParam("COMPLETED")).toBe("COMPLETED");
    expect(readOrderSearchParam([])).toBe("");
    expect(readOrderSearchParam(undefined)).toBe("");
  });

  it("accepts positive integer pages", () => {
    expect(parseOrderPage("2")).toBe(2);
    expect(parseOrderPage(["3", "4"])).toBe(3);
    expect(parseOrderPage("01")).toBe(1);
  });

  it("falls back to page one for invalid pagination", () => {
    for (const value of [undefined, [], "", "0", "-2", "2.5", "NaN", "Infinity", "2abc", "1e2", "9007199254740992"]) {
      expect(parseOrderPage(value)).toBe(1);
    }
  });

  it("preserves existing valid request fields and omits empty filters", () => {
    expect(buildFilterParams({ page: 3, limit: 10, statusFilter: "SHIPPED", paymentFilter: "COMPLETED", searchQuery: "plant" }))
      .toEqual({ page: 3, limit: 10, sortBy: "createdAt", sortOrder: "desc", orderStatus: "SHIPPED", paymentStatus: "COMPLETED", search: "plant" });
    expect(buildFilterParams({ page: 1, limit: 10, statusFilter: "", paymentFilter: "", searchQuery: "" }))
      .toEqual({ page: 1, limit: 10, sortBy: "createdAt", sortOrder: "desc", orderStatus: undefined, paymentStatus: undefined, search: undefined });
  });
});
