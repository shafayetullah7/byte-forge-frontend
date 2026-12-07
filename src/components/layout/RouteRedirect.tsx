import { createEffect, untrack } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { isServer, httpStatus, httpHeader } from "@solidjs/web";

/** Internal route redirect; replace the current history entry. */
export default function RouteRedirect(props: { href: string }) {
  if (isServer) {
    httpStatus(302);
    httpHeader("Location", untrack(() => props.href));
    return null;
  }

  const navigate = useNavigate();
  createEffect(
    () => props.href,
    (href) => { navigate(href, { replace: true }); },
  );
  return null;
}
