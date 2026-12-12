import { describe, expect, it } from "vitest";
import { getPageNumbers } from "./pagination";
import { formatDate, formatFullDate, formatTime } from "./date-format";

describe("shared pagination", () => {
  it("returns all pages for a small result set", () => {
    expect(getPageNumbers(1, 0)).toEqual([]);
    expect(getPageNumbers(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it("preserves the existing ellipsis placement", () => {
    expect(getPageNumbers(1, 10)).toEqual([1, 2, "...", 10]);
    expect(getPageNumbers(5, 10)).toEqual([1, "...", 4, 5, 6, "...", 10]);
    expect(getPageNumbers(10, 10)).toEqual([1, "...", 9, 10]);
  });
});

describe("shared date formatters", () => {
  it("preserves UTC date and full-date output", () => {
    const date = "2026-12-07T23:59:00Z";
    expect(formatDate(date)).toBe("Dec 7, 2026");
    expect(formatFullDate(date)).toBe("Monday, December 7, 2026");
  });
  it("preserves local-time formatting rather than silently changing timezone", () => {
    const date = "2026-12-07T23:59:00Z";
    expect(formatTime(date)).toBe(new Date(date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }));
  });
});
