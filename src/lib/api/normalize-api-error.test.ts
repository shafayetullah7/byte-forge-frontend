import { describe, expect, it } from "vitest";
import { ApiError } from "./types";
import { normalizeApiError } from "./normalize-api-error";

describe("normalizeApiError", () => {
  it("preserves the server message, status, code and nested field errors", () => {
    const validationErrors = [{ field: "name", message: "Required", code: "INVALID" }];
    expect(normalizeApiError(new ApiError("HTTP error", 422, {
      success: false, message: "Invalid input", error: { code: "VALIDATION_ERROR", validationErrors },
    }), "fallback")).toEqual({ message: "Invalid input", statusCode: 422, code: "VALIDATION_ERROR", validationErrors });
  });
  it("accepts string codes and flat validation errors", () => {
    const validationErrors = [{ field: "phone", message: "Invalid" }];
    expect(normalizeApiError(new ApiError("HTTP error", 400, {
      success: false, message: "Invalid", error: "BAD_REQUEST", validationErrors,
    }), "fallback")).toEqual({ message: "Invalid", statusCode: 400, code: "BAD_REQUEST", validationErrors });
  });
  it("uses flat field errors if the nested payload does not contain them", () => {
    const validationErrors = [{ field: "label", message: "Required" }];
    expect(normalizeApiError(new ApiError("Invalid", 400, {
      success: false, message: "Invalid", error: { code: "INVALID" }, validationErrors,
    }), "fallback").validationErrors).toEqual(validationErrors);
  });
  it("handles ordinary errors and unknown thrown values without crashing", () => {
    expect(normalizeApiError(new Error("Network failure"), "fallback")).toEqual({ message: "Network failure" });
    expect(normalizeApiError(new Error(""), "fallback")).toEqual({ message: "fallback" });
    expect(normalizeApiError(null, "fallback")).toEqual({ message: "fallback" });
    expect(normalizeApiError("unexpected", "fallback")).toEqual({ message: "fallback" });
  });
  it("preserves legacy errors arrays and network status", () => {
    const errors = [{ field: "quantity", message: "Invalid" }];
    expect(normalizeApiError(new ApiError("Invalid", 400, {
      success: false, message: "Invalid", errors,
    }), "fallback").validationErrors).toEqual(errors);
    expect(normalizeApiError(new ApiError("Network unavailable", 0), "fallback")).toMatchObject({ message: "Network unavailable", statusCode: 0 });
  });
  it("uses a nonempty fallback for an empty API message", () => {
    expect(normalizeApiError(new ApiError("", 500, { success: false, message: "" }), "fallback").message).toBe("fallback");
  });
  it("does not swallow a framework redirect in a mutation catch", () => {
    const redirect = Response.redirect("https://example.com/login", 302);
    expect.assertions(1);
    try {
      normalizeApiError(redirect, "fallback");
    } catch (error) {
      expect(error).toBe(redirect);
    }
  });
  it("preserves an API error without a response", () => {
    expect(normalizeApiError(new ApiError("Unavailable", 503), "fallback")).toMatchObject({ message: "Unavailable", statusCode: 503 });
  });
});
