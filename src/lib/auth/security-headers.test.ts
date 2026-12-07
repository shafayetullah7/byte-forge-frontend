import { describe, expect, it } from "vitest";
import { applySecurityHeaders } from "./security-headers";

describe("storefront security headers", () => {
  it("enforces framing, MIME, referrer and feature protection without restricting scripts yet", () => {
    const headers = new Headers({ "Cache-Control": "private, no-store" });
    applySecurityHeaders(headers, { apiBaseUrl: "https://api.example.com" });
    expect(headers.get("X-Frame-Options")).toBe("DENY");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(headers.get("Permissions-Policy")).toContain("camera=()");
    expect(headers.get("Content-Security-Policy")).toBe("frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
    expect(headers.has("Content-Security-Policy-Report-Only")).toBe(false);
    expect(headers.get("Cache-Control")).toBe("private, no-store");
    expect(headers.has("Strict-Transport-Security")).toBe(false);
  });

  it("adds a report-only candidate using only the configured API origin", () => {
    const headers = new Headers();
    applySecurityHeaders(headers, { apiBaseUrl: "https://api.example.com/v1", reportOnly: true });
    const policy = headers.get("Content-Security-Policy-Report-Only");
    expect(policy).toContain("connect-src 'self' https://api.example.com;");
    expect(policy).toContain("form-action 'self' https://api.example.com;");
    expect(policy).toContain("script-src 'self';");
    expect(headers.get("Content-Security-Policy")).not.toContain("script-src");
  });

  it("does not interpolate malformed or credential-bearing API configuration", () => {
    for (const apiBaseUrl of ["javascript:alert(1)", "https://user:pass@api.example.com", "invalid"]) {
      const headers = new Headers();
      applySecurityHeaders(headers, { apiBaseUrl, reportOnly: true });
      expect(headers.get("Content-Security-Policy-Report-Only")).toContain("connect-src 'self';");
    }
  });
});
