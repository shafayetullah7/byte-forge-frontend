import { describe, expect, it, vi } from "vitest";
import { withBrowserRefreshLock } from "./browser-refresh-lock";

describe("browser session coordination", () => {
  it("shares the same native lock name for refresh and logout", async () => {
    const names: string[] = [];
    const locks = {
      request<T>(name: string, callback: () => Promise<T>): Promise<T> {
        names.push(name);
        return callback();
      },
    };
    await withBrowserRefreshLock(async () => "refreshed", locks);
    await withBrowserRefreshLock(async () => "logged out", locks);
    expect(names).toEqual(["byte-forge:oidc-refresh", "byte-forge:oidc-refresh"]);
  });

  it("waits for an active refresh before local logout without Web Locks", async () => {
    let finishRefresh!: () => void;
    const refresh = vi.fn(() => new Promise<void>(resolve => { finishRefresh = resolve; }));
    const logout = vi.fn(async () => true);

    const refreshing = withBrowserRefreshLock(refresh, null);
    await Promise.resolve();
    const loggingOut = withBrowserRefreshLock(logout, null);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(logout).not.toHaveBeenCalled();

    finishRefresh();
    await refreshing;
    await expect(loggingOut).resolves.toBe(true);
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it("releases the local lock after a rejected operation", async () => {
    const failure = withBrowserRefreshLock(async () => { throw new Error("offline"); }, null);
    const next = withBrowserRefreshLock(async () => "ok", null);
    await expect(failure).rejects.toThrow("offline");
    await expect(next).resolves.toBe("ok");
  });
});
