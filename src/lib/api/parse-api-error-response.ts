import type { ApiErrorPayload, ApiErrorResponse } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function readValidationErrors(value: unknown): ApiErrorPayload["validationErrors"] {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((item: unknown) => {
    if (!isRecord(item) || typeof item.field !== "string" || typeof item.message !== "string") return [];
    return [{ field: item.field, message: item.message, ...(typeof item.code === "string" ? { code: item.code } : {}) }];
  });
}

function readErrorPayload(value: unknown): ApiErrorResponse["error"] {
  if (typeof value === "string") return value;
  if (!isRecord(value)) return undefined;
  return {
    code: stringValue(value.code),
    details: stringValue(value.details),
    validationErrors: readValidationErrors(value.validationErrors),
  };
}

/** Validate the error envelope before passing it to authentication and form handlers. */
export function parseApiErrorResponse(body: unknown, status: number): ApiErrorResponse {
  const record = isRecord(body) ? body : {};
  return {
    success: false,
    message: stringValue(record.message) || `API Error: ${status}`,
    statusCode: status,
    error: readErrorPayload(record.error),
    details: stringValue(record.details),
    validationErrors: readValidationErrors(record.validationErrors),
    errors: readValidationErrors(record.errors),
  };
}

/** Preserve the existing CSRF retry check for message-only and legacy string-code errors. */
export function readApiRetryMessage(body: unknown): string {
  if (!isRecord(body)) return "";
  return (stringValue(body.message) || stringValue(body.error) || "").toLowerCase();
}
