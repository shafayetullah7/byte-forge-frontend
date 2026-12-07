import { describe, expect, it } from "vitest";
import { safeMediaUrl, safeWebUrl } from "./safe-url";

describe("untrusted URL boundaries", () => {
  it("preserves valid signed and ordinary web URLs", () => {
    const url = "https://example.com/receipt?signature=a%2Bb";
    expect(safeWebUrl(url, true)).toBe(url);
    expect(safeWebUrl("http://example.com/image")).toBe("http://example.com/image");
    expect(safeWebUrl("http://example.com/receipt", true)).toBeUndefined();
  });

  it("rejects executable, opaque, credential-bearing and ambiguous URLs", () => {
    for (const value of ["javascript:alert(1)", "data:text/html,example", "blob:https://example.com/id", "//example.com/path", "https://user@example.com", "https://example.com/white space", "https://example.com/\\path"]) {
      expect(safeWebUrl(value)).toBeUndefined();
    }
  });

  it("allows local image paths but not ambiguous network paths", () => {
    expect(safeMediaUrl("/images/logo.png")).toBe("/images/logo.png");
    expect(safeMediaUrl("//example.com/image")).toBeUndefined();
    expect(safeMediaUrl("/\\example.com/image")).toBeUndefined();
  });
});
