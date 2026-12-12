import { ApiError } from "./types";
import { readApiRetryMessage } from "./parse-api-error-response";

export interface RefreshResult {
  response: Response;
  responses: readonly Response[];
}

/** Retry the CSRF-protected refresh endpoint only on a changed canonical token.
 * The caller owns cookie storage and forwards Set-Cookie before the next attempt.
 */
export async function refreshWithCsrfBootstrap(options: {
  readToken: () => string | undefined;
  post: (token: string | undefined) => Promise<Response>;
  receive: (response: Response) => void | Promise<void>;
}): Promise<RefreshResult> {
  const previous = options.readToken();
  const first = await options.post(previous);
  await options.receive(first);

  if (first.status === 403) {
    const body: unknown = await first.clone().json().catch(() => undefined);
    const token = options.readToken();
    if (readApiRetryMessage(body).includes("csrf") && token && token !== previous) {
      const second = await options.post(token);
      await options.receive(second);
      return { response: second, responses: [first, second] };
    }
  }

  return { response: first, responses: [first] };
}

/** Preserve a definitive rejection, but do not interpret infrastructure failures as logout. */
export function requireRefreshOutcome(response: Response): void {
  if (response.ok) return;
  if (response.status === 401) throw new ApiError("Session expired.", 401);
  if (response.status === 403) throw new ApiError("Session refresh is forbidden.", 403);
  throw new ApiError("Session refresh is temporarily unavailable.", 503);
}
