/** Serialize browser refresh POSTs across cooperating tabs on this origin.
 * Server-side requests and clients without Web Locks retain existing behavior.
 */
export function withBrowserRefreshLock<T>(
  refresh: () => Promise<T>,
  locks = typeof navigator === "undefined" ? undefined : navigator.locks,
): Promise<T> {
  return locks
    ? locks.request("byte-forge:oidc-refresh", () => refresh())
    : refresh();
}
