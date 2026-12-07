import { appendReturnToQuery, parseReturnToParam, safeReturnTo } from "./return-to";

describe("return-to", () => {
  it("accepts in-app paths and query strings", () => {
    expect(parseReturnToParam("/app/profile")).toBe("/app/profile");
    expect(parseReturnToParam("/shops/foo?ref=1")).toBe("/shops/foo?ref=1");
  });

  it("rejects login, protocol-relative, backslash, and encoded slashes", () => {
    expect(parseReturnToParam("/login")).toBeNull();
    expect(parseReturnToParam("/login%2Fevil")).toBeNull();
    expect(parseReturnToParam("//evil")).toBeNull();
    expect(parseReturnToParam("/app\\profile")).toBeNull();
    expect(safeReturnTo("/login%2Fevil")).toBe("/");
  });

  it("rejects every backend authentication return path and case variants", () => {
    for (const path of ["/login", "/register", "/forgot-password", "/reset-password", "/verify-reset", "/verify-account"]) {
      expect(parseReturnToParam(path)).toBeNull();
      expect(parseReturnToParam(path.toUpperCase())).toBeNull();
      expect(parseReturnToParam(path + "/next")).toBeNull();
      expect(parseReturnToParam(path + "#form")).toBeNull();
    }
  });

  it("rejects dot-segment aliases before URL normalization", () => {
    for (const path of ["/app/../login", "/app/./profile", "/app/%2e%2e/login", "/%2e/login", "/app/%252e%252e/login"]) {
      expect(parseReturnToParam(path)).toBeNull();
    }
  });

  it("preserves legitimate return paths and query or fragment values", () => {
    expect(parseReturnToParam("/shops/login-tools?next=/login")).toBe("/shops/login-tools?next=/login");
    expect(parseReturnToParam("/app/profile#settings")).toBe("/app/profile#settings");
    expect(appendReturnToQuery("https://api.example.invalid/login", "/register")).toBe("https://api.example.invalid/login");
  });
});
