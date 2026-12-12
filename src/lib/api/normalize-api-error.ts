import { ApiError, type ApiErrorPayload } from "./types";
import { readApiErrorCode } from "./read-api-error-code";

export interface NormalizedApiError {
  message: string;
  statusCode?: number;
  code?: string;
  validationErrors?: ApiErrorPayload["validationErrors"];
}

/** Normalize the API client's error envelope, including ordinary and unknown thrown values. */
export function normalizeApiError(error: unknown, fallback: string): NormalizedApiError {
  // SolidStart redirects are control flow, not failed mutation results.
  if (error instanceof Response && error.status >= 300 && error.status < 400 && error.headers.has("Location")) {
    throw error;
  }
  if (!(error instanceof ApiError)) {
    return { message: error instanceof Error ? error.message || fallback : fallback };
  }
  const response = error.response;
  const nested = response?.error;
  return {
    message: response?.message || error.message || fallback,
    statusCode: error.statusCode,
    code: readApiErrorCode(response),
    validationErrors: (typeof nested === "object" && nested !== null ? nested.validationErrors : undefined)
      ?? response?.validationErrors ?? response?.errors,
  };
}
