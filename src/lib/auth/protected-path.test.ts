import { describe, expect, it } from "vitest";
import { isProtectedDocumentPath } from "./protected-path";

describe("protected document paths", () => {
  it("guards dashboard and checkout documents before SSR", () => {
    for (const path of ["/app", "/app/", "/APP/profile", "/app/seller/orders", "/checkout", "/checkout/confirmation/"]) {
      expect(isProtectedDocumentPath(path)).toBe(true);
    }
  });
  it("leaves public pages and unrelated prefixes accessible", () => {
    for (const path of ["/", "/plants", "/cart", "/login", "/application", "/checkout-offers", "/api/v1/user/auth/oidc-check"]) {
      expect(isProtectedDocumentPath(path)).toBe(false);
    }
  });
});
