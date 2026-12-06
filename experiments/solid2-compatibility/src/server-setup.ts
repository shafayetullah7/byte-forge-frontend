import { configureServerErrors } from "@solidjs/web";
import { enableRichArguments } from "@solidjs/web/server-functions/rich-args";

enableRichArguments();

// Log the original server error without exposing it in the response.
configureServerErrors({
  onError(error, context) {
    const path = context.event ? new URL(context.event.request.url).pathname : undefined;
    console.error("[fixture-server-error]", {
      kind: context.kind,
      handling: context.handling,
      path,
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
  },
});
