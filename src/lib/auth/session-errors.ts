import { ApiError } from "../api/types";

export function isUnauthorizedSessionError(error: unknown): boolean {
  return error instanceof ApiError && error.statusCode === 401;
}

/** A refresh must explicitly reject credentials before treating them as expired. */
export function assertRefreshResponse(response: Pick<Response, "ok" | "status">): void {
  if (response.ok || response.status === 401) return;
  throw new ApiError("Session verification temporarily unavailable", 503);
}

export function refreshUnavailable(error: unknown): ApiError {
  if (error instanceof ApiError && error.statusCode === 503) return error;
  return new ApiError("Session verification temporarily unavailable", 503);
}
