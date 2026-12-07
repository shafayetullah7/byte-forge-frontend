import { createEffect, createMemo, onCleanup, onSettled } from "solid-js";
import { isServer } from "@solidjs/web";
import { refreshQueryKeys } from "~/lib/api/refresh-query-keys";
import { getSession } from "./session";
import { createSessionIdentityObserver, readSessionIdentity } from "./session-identity";

/** Reset document-local caches and mounted state after a verified identity change. */
export function SessionIsolationProvider() {
  const identity = createMemo(() => readSessionIdentity(() => getSession()), { deferStream: true });
  const observe = createSessionIdentityObserver();
  let rechecking = false;
  let reloading = false;

  const reload = () => {
    if (isServer || reloading) return;
    reloading = true;
    window.location.reload();
  };

  createEffect(() => identity(), (current) => {
    if (!isServer && observe(current)) reload();
  });

  const recheck = () => {
    if (reloading || rechecking || document.visibilityState !== "visible") return;
    rechecking = true;
    void refreshQueryKeys([getSession.key]).finally(() => {
      rechecking = false;
    });
  };

  const restore = (event: PageTransitionEvent) => {
    // A restored document may contain another account's mounted UI and caches.
    if (event.persisted) reload();
  };

  onSettled(() => {
    if (isServer) return;
    window.addEventListener("focus", recheck);
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("pageshow", restore);
  });

  onCleanup(() => {
    if (isServer) return;
    window.removeEventListener("focus", recheck);
    document.removeEventListener("visibilitychange", recheck);
    window.removeEventListener("pageshow", restore);
  });

  return null;
}
