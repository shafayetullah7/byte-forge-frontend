import { describe, expect, it } from "vitest";
import { requiresPrivateResponse } from "./private-response";

describe("private response policy", () => {
  it("protects dashboard and checkout even before a session is verified", () => {
    for (const path of ["/app", "/app/seller/orders", "/checkout", "/checkout/confirmation"]) {
      expect(requiresPrivateResponse(path, new Headers())).toBe(true);
    }
  });

  it("protects public pages and RPC requests carrying account or guest credentials", () => {
    for (const cookie of ["bfAccessToken=access", "bfRefreshToken=refresh", "guestToken=guest", "bfAccessToken="]) {
      expect(requiresPrivateResponse("/", new Headers({ cookie }))).toBe(true);
      expect(requiresPrivateResponse("/_server", new Headers({ cookie }))).toBe(true);
    }
    expect(requiresPrivateResponse("/_server", new Headers({ authorization: "Bearer token" }))).toBe(true);
  });

  it("does not classify unrelated cookies or similarly named cookies as credentials", () => {
    expect(requiresPrivateResponse("/plants", new Headers())).toBe(false);
    expect(requiresPrivateResponse("/plants", new Headers({ cookie: "locale=en; theme=dark; notbfAccessToken=x; guestTokenBackup=y" }))).toBe(false);
  });
});
