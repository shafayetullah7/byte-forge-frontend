import { getSetCookies } from "./response-cookies";
import { appendResponseHeader, type HTTPEvent } from "vinxi/http";

type SsrRequestEvent = {
  nativeEvent: {
    node: {
      res: {
        headersSent: boolean;
        writableEnded: boolean;
      };
    };
  };
};

const forwarded = new WeakMap<object, WeakSet<Response>>();

export function canForwardCookies(event: unknown): boolean {
  const res = (event as SsrRequestEvent | undefined)?.nativeEvent?.node?.res;
  return Boolean(res && !res.headersSent && !res.writableEnded);
}

/** Forward API Set-Cookie headers onto the SolidStart SSR response. */
export async function propagateSetCookies(
  event: unknown,
  response: Response,
): Promise<void> {
  const setCookies = getSetCookies(response);
  if (setCookies.length === 0) return;

  const ssrEvent = event as SsrRequestEvent;
  const isResponseFinished =
    ssrEvent.nativeEvent.node.res.headersSent ||
    ssrEvent.nativeEvent.node.res.writableEnded;

  if (isResponseFinished) throw new Error("Cannot forward cookies after streaming starts");
  let seen = forwarded.get(ssrEvent);
  if (!seen) {
    seen = new WeakSet();
    forwarded.set(ssrEvent, seen);
  }
  if (seen.has(response)) return;

  for (const cookie of setCookies) {
    appendResponseHeader(
      ssrEvent.nativeEvent as HTTPEvent,
      "Set-Cookie",
      cookie,
    );
  }
  seen.add(response);
}
