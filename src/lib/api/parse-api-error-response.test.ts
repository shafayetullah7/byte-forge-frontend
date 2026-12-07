import { describe, expect, it } from "vitest";
import { parseApiErrorResponse, readApiRetryMessage } from "./parse-api-error-response";

describe("parseApiErrorResponse", () => {
  it("retains a valid nested backend error envelope", () => {
    const validationErrors = [{ field: "name", message: "Required", code: "INVALID" }];
    expect(parseApiErrorResponse({ success: false, message: "Invalid", statusCode: 400, error: { code: "VALIDATION_ERROR", details: "Bad input", validationErrors } }, 400)).toMatchObject({
      success: false, message: "Invalid", statusCode: 400, error: { code: "VALIDATION_ERROR", details: "Bad input", validationErrors },
    });
  });
  it("retains legacy string codes and flat field errors", () => {
    expect(parseApiErrorResponse({ message: "Conflict", error: "CONFLICT", validationErrors: [{ field: "slug", message: "Taken" }] }, 409)).toMatchObject({
      message: "Conflict", error: "CONFLICT", validationErrors: [{ field: "slug", message: "Taken" }],
    });
  });
  it("handles null, arrays and malformed messages without throwing", () => {
    for (const body of [null, [], "bad", undefined, { message: ["invalid"], error: 42 }]) {
      expect(parseApiErrorResponse(body, 502)).toMatchObject({ success: false, message: "API Error: 502", statusCode: 502, error: undefined });
    }
  });
  it("rejects malformed validation entries and uses the HTTP status", () => {
    expect(parseApiErrorResponse({ statusCode: 200, validationErrors: [null, { field: "name", message: 1 }, { field: "phone", message: "Invalid" }] }, 400)).toMatchObject({
      statusCode: 400, validationErrors: [{ field: "phone", message: "Invalid" }],
    });
  });
  it("preserves message precedence and legacy CSRF fallback", () => {
    expect(readApiRetryMessage({ message: "CSRF token required" })).toBe("csrf token required");
    expect(readApiRetryMessage({ error: "CSRF_MISSING" })).toBe("csrf_missing");
    expect(readApiRetryMessage({ message: "Forbidden", error: "CSRF_MISSING" })).toBe("forbidden");
    expect(readApiRetryMessage(null)).toBe("");
  });
});
