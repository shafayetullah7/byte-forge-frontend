import { getSetCookies } from "./response-cookies";

type SsrRequestEvent = {
  response?: { committed: boolean; headers: Headers };
};

/** Forward API cookies only while the SSR response can still be modified. */
export async function propagateSetCookies(event: unknown, response: Response): Promise<void> {
  const target = (event as SsrRequestEvent | undefined)?.response;
  if (!target || target.committed) return;
  for (const cookie of getSetCookies(response)) {
    target.headers.append("Set-Cookie", cookie);
  }
}
