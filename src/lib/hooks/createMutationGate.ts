import { createSignal } from "solid-js";

/**
 * One in-flight mutation per owning component. The synchronous lock prevents
 * re-entry before Solid has flushed the pending state to the UI.
 */
export function createMutationGate<T extends string | object>() {
  const [pending, setPending] = createSignal<T | null>(null);
  let locked = false;

  function tryStart(kind: T): boolean {
    if (locked) return false;
    locked = true;
    setPending(() => kind);
    return true;
  }

  function finish(): void {
    locked = false;
    setPending(null);
  }

  return { pending, tryStart, finish };
}
