import { createEffect } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { isServer, redirect } from "@solidjs/web";

/** Internal route redirect; replace the current history entry. */
export default function RouteRedirect(props: { href: string }) {
  if (isServer) {
    throw redirect(props.href);
  }

  const navigate = useNavigate();
  createEffect(
    () => props.href,
    (href) => { navigate(href, { replace: true }); },
  );
  return null;
}
