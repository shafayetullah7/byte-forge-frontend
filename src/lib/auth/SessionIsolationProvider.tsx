import { createEffect, createMemo, onCleanup, onSettled } from "solid-js";
import { isServer } from "@solidjs/web";
import { refreshQueryKeys } from "~/lib/api/refresh-query-keys";
import { getSession } from "./session";
import { createSessionIdentityObserver, readSessionIdentity } from "./session-identity";
import { createSessionRecheck, isSessionChangeEvent, notifySessionChange } from "./session-sync";

/** Reset document-local caches and mounted state after a verified identity change. */
export function SessionIsolationProvider() {
  const identity = createMemo(() => readSessionIdentity(() => getSession()), { deferStream: true });
  const observe = createSessionIdentityObserver();
  let announced = false;
  let reloading = false;

  const reload = () => {
    if (isServer || reloading) return;
    reloading = true;
    window.location.reload();
  };

  createEffect(() => identity(), (current) => {
    if (isServer || current === undefined) return;
    const changed = observe(current);
    // A new document may have returned from an external login/logout flow.
    if (!announced || changed) {
      announced = true;
      notifySessionChange();
    }
    if (changed) reload();
  });

  const recheck = createSessionRecheck(async () => {
    if (!reloading) await refreshQueryKeys([getSession.key]);
  });
  const recheckVisible = () => {
    if (!reloading && document.visibilityState === "visible") void recheck.request();
  };
  const onStorage = (event: StorageEvent) => {
    if (!reloading && isSessionChangeEvent(event)) void recheck.request();
  };

  const restore = (event: PageTransitionEvent) => {
    // A restored document may contain another account's mounted UI and caches.
    if (event.persisted) reload();
  };

  onSettled(() => {
    if (isServer) return;
    window.addEventListener("focus", recheckVisible);
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", recheckVisible);
    window.addEventListener("pageshow", restore);
  });

  onCleanup(() => {
    if (isServer) return;
    recheck.dispose();
    window.removeEventListener("focus", recheckVisible);
    window.removeEventListener("storage", onStorage);
    document.removeEventListener("visibilitychange", recheckVisible);
    window.removeEventListener("pageshow", restore);
  });

  return null;
}
