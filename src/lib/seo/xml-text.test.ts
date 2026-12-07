import { describe, expect, it } from "vitest";
import { escapeXmlText } from "./xml-text";

describe("sitemap XML text encoding", () => {
  it("escapes markup and query delimiters", () => {
    expect(escapeXmlText("https://example.com/?a=1&b=<tag>")).toBe("https://example.com/?a=1&amp;b=&lt;tag&gt;");
    expect(escapeXmlText('"hello\'')).toBe("&quot;hello&apos;");
    expect(escapeXmlText("https://example.com/plants/fern")).toBe("https://example.com/plants/fern");
  });
});
