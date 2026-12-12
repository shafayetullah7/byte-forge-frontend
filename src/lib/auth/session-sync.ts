const SESSION_CHANGE_KEY = "byte-forge:session-change";

/** A notification is only a hint to verify the session, never an identity or token. */
export function notifySessionChange(): void {
  if (typeof window === "undefined") return;
  try {
    // Unique opaque value ensures repeated notifications dispatch storage events.
    const nonce = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
    window.localStorage.setItem(SESSION_CHANGE_KEY, nonce);
  } catch {
    // Storage may be disabled. Focus/visibility revalidation remains available.
  }
}

export function isSessionChangeEvent(event: Pick<StorageEvent, "key" | "newValue">): boolean {
  return event.key === SESSION_CHANGE_KEY && Boolean(event.newValue);
}

/** Coalesce notifications without losing one that arrives during verification. */
export function createSessionRecheck(check: () => Promise<void>) {
  let active: Promise<void> | undefined;
  let pending = false;
  let disposed = false;

  return {
    request(): Promise<void> {
      if (disposed) return Promise.resolve();
      pending = true;
      if (!active) {
        active = Promise.resolve().then(async () => {
          while (pending && !disposed) {
            pending = false;
            try {
              await check();
            } catch {
              // Verification failure does not establish another identity.
            }
          }
        }).finally(() => { active = undefined; });
      }
      return active;
    },
    dispose(): void {
      disposed = true;
      pending = false;
    },
  };
}
