import { ApiError } from "~/lib/api/types";
import type { AuthUser } from "~/lib/api/types/auth.types";

type SessionIdentity = `user:${string}` | "anonymous" | "denied" | undefined;

/** A failed verification is not an identity transition. An explicit denial is. */
export async function readSessionIdentity(
  check: () => Promise<AuthUser | null>,
): Promise<SessionIdentity> {
  try {
    const user = await check();
    return user ? `user:${user.id}` : "anonymous";
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 403) return "denied";
    return undefined;
  }
}

/** Keep only the last authoritative identity for the lifetime of this document. */
export function createSessionIdentityObserver() {
  let previous: SessionIdentity;
  return (identity: SessionIdentity): boolean => {
    if (identity === undefined) return false;
    const changed = previous !== undefined && previous !== identity;
    previous = identity;
    return changed;
  };
}
