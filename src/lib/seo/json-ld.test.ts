import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "./json-ld";

describe("JSON-LD serialization", () => {
  it("preserves structured data without emitting raw HTML delimiters", () => {
    const value = { name: "</script><script>example</script>", description: "A & B < C", nested: { value: "<!--" } };
    const serialized = serializeJsonLd(value);
    expect(serialized).not.toContain("<");
    expect(JSON.parse(serialized)).toEqual(value);
  });
});
