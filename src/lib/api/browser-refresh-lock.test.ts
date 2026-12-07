import { describe, expect, it, vi } from "vitest";
import { withBrowserRefreshLock } from "./browser-refresh-lock";

describe("browser refresh coordination", () => {
  it("falls back to the existing refresh operation without Web Locks", async () => {
    const refresh = vi.fn(async () => "ok");
    // An explicit absent manager in the test environment.
    await expect(withBrowserRefreshLock(refresh, undefined)).resolves.toBe("ok");
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
