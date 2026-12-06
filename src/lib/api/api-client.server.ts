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

  if (isResponseFinished) return;

  for (const cookie of setCookies) {
    appendResponseHeader(
      ssrEvent.nativeEvent as HTTPEvent,
      "Set-Cookie",
      cookie,
    );
  }
}
