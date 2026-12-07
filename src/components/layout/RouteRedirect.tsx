import { createEffect, untrack } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { isServer, httpStatus, httpHeader } from "@solidjs/web";
import { safeLocalPath } from "~/lib/media/safe-url";

/** Internal route redirect; replace the current history entry. */
export default function RouteRedirect(props: { href: string }) {
  if (isServer) {
    httpStatus(302);
    httpHeader("Location", untrack(() => safeLocalPath(props.href) ?? "/"));
    return null;
  }

  const navigate = useNavigate();
  createEffect(
    () => props.href,
    (href) => { navigate(safeLocalPath(href) ?? "/", { replace: true }); },
  );
  return null;
}
