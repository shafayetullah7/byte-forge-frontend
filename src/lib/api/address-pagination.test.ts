import { describe, expect, it } from "vitest";
import { collectAddressPages } from "./address-pagination";

describe("address pagination", () => {
  it("loads more than ten addresses and all pages", async () => {
    const rows = Array.from({ length: 121 }, (_, id) => ({ id }));
    const calls: number[] = [];
    const result = await collectAddressPages(async (page, limit) => {
      calls.push(page);
      return { data: rows.slice((page - 1) * limit, page * limit), meta: { page, pages: 2 } };
    });
    expect(result).toEqual(rows);
    expect(calls).toEqual([1, 2]);
  });
  it("supports an empty list and rejects malformed metadata", async () => {
    expect(await collectAddressPages(async () => ({ data: [], meta: { page: 1, pages: 0 } }))).toEqual([]);
    await expect(collectAddressPages(async () => ({ data: [], meta: { page: 1, pages: 2 } }))).rejects.toThrow();
  });
});
