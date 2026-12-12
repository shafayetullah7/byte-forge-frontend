import type { RefreshResult } from "./oidc-refresh";
import { getSetCookies } from "./response-cookies";
import { isStorefrontResponseCookie } from "./request-cookies";

type SsrRequestEvent = {
  response?: { committed: boolean; headers: Headers };
};

/** Forward API cookies only while the SSR response can still be modified. */
export async function propagateSetCookies(event: unknown, response: Response): Promise<void> {
  const target = (event as SsrRequestEvent | undefined)?.response;
  if (!target || target.committed) return;
  for (const cookie of getSetCookies(response)) {
    if (isStorefrontResponseCookie(cookie)) target.headers.append("Set-Cookie", cookie);
  }
}

/** Cache one refresh attempt for this incoming request, including late 401s.
 * Weak keys never share credentials across requests or retain completed requests.
 */
const requestRefreshes = new WeakMap<object, Promise<RefreshResult>>();

export function coordinateRequestRefresh(
  request: object,
  refresh: () => Promise<RefreshResult>,
): Promise<RefreshResult> {
  let pending = requestRefreshes.get(request);
  if (!pending) {
    pending = Promise.resolve().then(refresh);
    requestRefreshes.set(request, pending);
  }
  return pending;
}
