import { describe, expect, it } from "vitest";
import { mapPaginatedEnvelope } from "./shop.mappers";

describe("public shop pagination mapping", () => {
  it("maps items without renaming or changing backend pagination metadata", () => {
    const meta = { page: 2, limit: 10, total: 23, pages: 3 };
    const result = mapPaginatedEnvelope(
      { success: true, message: "OK", data: [{ id: "shop" }], meta },
      item => item.id,
    );
    expect(result).toEqual({ data: ["shop"], meta });
    expect(result.meta).not.toBe(meta);
    expect(result.meta).not.toHaveProperty("totalPages");
  });

  it("preserves zero pages for an empty result", () => {
    const meta = { page: 1, limit: 10, total: 0, pages: 0 };
    const result = mapPaginatedEnvelope(
      { success: true, message: "OK", data: [] as string[], meta },
      item => item,
    );
    expect(result).toEqual({ data: [], meta });
  });
});
