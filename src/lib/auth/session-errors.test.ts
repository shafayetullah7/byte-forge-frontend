import { describe, expect, it } from "vitest";
import { ApiError } from "../api/types";
import { assertRefreshResponse, isUnauthorizedSessionError, refreshUnavailable } from "./session-errors";

describe("session error classification", () => {
  it("only treats explicit unauthorized API errors as signed out", () => {
    expect(isUnauthorizedSessionError(new ApiError("Expired", 401))).toBe(true);
    for (const code of [0, 403, 429, 500, 503]) {
      expect(isUnauthorizedSessionError(new ApiError("Failed", code))).toBe(false);
    }
    expect(isUnauthorizedSessionError(new Error("Network"))).toBe(false);
  });

  it("allows successful refresh and explicit rejection", () => {
    expect(() => assertRefreshResponse({ ok: true, status: 204 })).not.toThrow();
    expect(() => assertRefreshResponse({ ok: false, status: 401 })).not.toThrow();
  });

  it.each([403, 429, 500, 503])("preserves session on refresh failure %s", (status) => {
    expect(() => assertRefreshResponse({ ok: false, status })).toThrow(ApiError);
    expect(refreshUnavailable(new Error("Network")).statusCode).toBe(503);
  });
});
