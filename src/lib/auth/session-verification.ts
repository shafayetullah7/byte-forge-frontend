import { ApiError } from "~/lib/api/types";
import type { AuthUser } from "~/lib/api/types/auth.types";

/** Only a definitive 401 is an anonymous session. Denials and outages fail closed. */
export async function verifySession(check: () => Promise<AuthUser>): Promise<AuthUser | null> {
  try {
    return await check();
  } catch (error) {
    if (error instanceof Response) throw error;
    if (error instanceof ApiError && error.statusCode === 401) return null;
    if (error instanceof ApiError && error.statusCode === 403) {
      throw new ApiError("Access to this account is forbidden.", 403);
    }
    throw new ApiError("Session verification is temporarily unavailable. Please try again.", 503);
  }
}

/** Public presentation only: an unavailable session cannot grant authenticated UI.
 * Never use this projection to decide whether to redirect or authorize a route.
 */
export async function readOptionalSession(check: () => Promise<AuthUser | null>): Promise<AuthUser | null> {
  try {
    return await check();
  } catch (error) {
    if (error instanceof Response) throw error;
    return null;
  }
}
