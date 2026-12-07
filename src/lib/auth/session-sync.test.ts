import { describe, expect, it, vi } from "vitest";
import { createSessionRecheck, isSessionChangeEvent } from "./session-sync";

describe("cross-tab session notifications", () => {
  it("only recognizes nonempty session-change notifications", () => {
    expect(isSessionChangeEvent({ key: "byte-forge:session-change", newValue: "nonce" })).toBe(true);
    expect(isSessionChangeEvent({ key: "theme", newValue: "dark" })).toBe(false);
    expect(isSessionChangeEvent({ key: "byte-forge:session-change", newValue: null })).toBe(false);
    expect(isSessionChangeEvent({ key: null, newValue: null })).toBe(false);
  });

  it("coalesces notifications and retains an event during verification", async () => {
    let release = () => {};
    const check = vi.fn<() => Promise<void>>()
      .mockImplementationOnce(() => new Promise<void>(resolve => { release = resolve; }))
      .mockResolvedValue(undefined);
    const recheck = createSessionRecheck(check);
    const first = recheck.request();
    await Promise.resolve();
    expect(check).toHaveBeenCalledTimes(1);
    expect(recheck.request()).toBe(first);
    expect(recheck.request()).toBe(first);
    release();
    await first;
    expect(check).toHaveBeenCalledTimes(2);
  });

  it("recovers from a failed verification and stops after disposal", async () => {
    const check = vi.fn<() => Promise<void>>().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    const recheck = createSessionRecheck(check);
    await recheck.request();
    await recheck.request();
    recheck.dispose();
    await recheck.request();
    expect(check).toHaveBeenCalledTimes(2);
  });
});
