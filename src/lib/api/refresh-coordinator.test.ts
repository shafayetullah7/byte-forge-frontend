import { describe, expect, it } from "vitest";
import { createRefreshCoordinator, refreshAcrossTabs } from "./refresh-coordinator";

describe("refresh coordination", () => {
  it("isolates SSR requests and coalesces same-request credentials", async () => {
    const coordinator = createRefreshCoordinator<number>();
    let calls = 0;
    const a = {}, b = {};
    const start = async () => ++calls;
    const first = coordinator.run(true, a, "a", start);
    const same = coordinator.run(true, a, "a", start);
    const other = coordinator.run(true, b, "a", start);
    const changed = coordinator.run(true, a, "b", start);
    expect(first).toBe(same);
    expect(await Promise.all([first, same, other, changed])).toEqual([1, 1, 2, 3]);
  });

  it("rechecks shared browser cookies before rotating", async () => {
    let tail: Promise<unknown> = Promise.resolve();
    let active = false;
    let rotations = 0;
    const lock = (operation: () => Promise<number>) => {
      const pending = tail.then(operation);
      tail = pending.catch(() => undefined);
      return pending;
    };
    const check = async () => active ? 200 : 401;
    const refresh = async () => { rotations += 1; active = true; return 200; };
    expect(await Promise.all([
      refreshAcrossTabs(lock, check, refresh, (status) => status),
      refreshAcrossTabs(lock, check, refresh, (status) => status),
    ])).toEqual([200, 200]);
    expect(rotations).toBe(1);
  });

  it("does not refresh when session status is unavailable", async () => {
    const result = await refreshAcrossTabs(
      (operation) => operation(),
      async () => 503,
      async () => { throw new Error("unexpected refresh"); },
      (status) => status,
    );
    expect(result).toBe(503);
  });
});
