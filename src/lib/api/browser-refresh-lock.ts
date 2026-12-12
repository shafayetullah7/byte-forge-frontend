type SessionLockManager = {
  request<T>(name: string, callback: () => Promise<T>): Promise<T>;
};

const SESSION_LOCK_NAME = "byte-forge:oidc-refresh";

function createLocalSessionLock(): SessionLockManager {
  let tail: Promise<void> = Promise.resolve();

  return {
    request<T>(_name: string, callback: () => Promise<T>): Promise<T> {
      const result = tail.then(callback);
      // A failed operation must not block the next refresh or logout.
      tail = result.then(() => undefined, () => undefined);
      return result;
    },
  };
}

const localLock = createLocalSessionLock();

/** Refresh and acknowledged local logout share one browser session lock.
 * Web Locks serialize cooperating same-origin tabs; the fallback serializes
 * operations in this document only. Server-side requests are not covered.
 */
export function withBrowserRefreshLock<T>(
  operation: () => Promise<T>,
  locks: SessionLockManager | null = typeof navigator === "undefined" ? null : navigator.locks ?? null,
): Promise<T> {
  return (locks ?? localLock).request(SESSION_LOCK_NAME, operation);
}
