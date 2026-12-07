import { describe, expect, it } from "vitest";
import { allowsMutationOrigin } from "./mutation-origin";

const target = "https://shop.example.com";
const mutation = (headers: HeadersInit = {}) => new Request(target + "/_server/action", { method: "POST", headers });

describe("incoming mutation origin policy", () => {
  it("preserves safe HTTP methods", () => {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
      expect(allowsMutationOrigin(new Request(target, { method }))).toBe(true);
    }
  });

  it("accepts exact origin and same-origin referrer", () => {
    expect(allowsMutationOrigin(mutation({ origin: target }))).toBe(true);
    expect(allowsMutationOrigin(mutation({ referer: target + "/checkout?step=1" }))).toBe(true);
    expect(allowsMutationOrigin(mutation({ "sec-fetch-site": "same-origin" }))).toBe(true);
  });

  it("rejects sibling origins, suffix lookalikes and malformed or opaque origins", () => {
    for (const origin of ["https://api.example.com", target + ".evil.example", "null", "invalid", target + "/path", "http://shop.example.com"]) {
      expect(allowsMutationOrigin(mutation({ origin }))).toBe(false);
    }
  });

  it("rejects missing evidence and conflicting browser metadata", () => {
    expect(allowsMutationOrigin(mutation())).toBe(false);
    expect(allowsMutationOrigin(mutation({ origin: target, "sec-fetch-site": "same-site" }))).toBe(false);
    expect(allowsMutationOrigin(mutation({ origin: target, "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(allowsMutationOrigin(mutation({ origin: "null", referer: target }))).toBe(false);
  });

  it("uses configured public origin rather than forwarded host headers", () => {
    const request = new Request("http://internal:3000/_server/action", {
      method: "POST",
      headers: { origin: target, "x-forwarded-host": "evil.example" },
    });
    expect(allowsMutationOrigin(request, target)).toBe(true);
    expect(allowsMutationOrigin(request)).toBe(false);
    expect(allowsMutationOrigin(request, "invalid")).toBe(false);
  });
});
