import { describe, expect, it } from "vitest";
import { ApiError } from "~/lib/api/types";
import type { AuthUser } from "~/lib/api/types/auth.types";
import { createSessionIdentityObserver, readSessionIdentity } from "./session-identity";

const user: AuthUser = {
  id: "a", firstName: "First", lastName: "Last", userName: "first",
  email: null, emailVerified: false, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
};

describe("verified session identity", () => {
  it("distinguishes confirmed anonymous, authenticated and denied states", async () => {
    expect(await readSessionIdentity(async () => user)).toBe("user:a");
    expect(await readSessionIdentity(async () => null)).toBe("anonymous");
    expect(await readSessionIdentity(async () => { throw new ApiError("denied", 403); })).toBe("denied");
  });

  it("does not project transient failures as a logout", async () => {
    expect(await readSessionIdentity(async () => { throw new ApiError("unavailable", 503); })).toBeUndefined();
    expect(await readSessionIdentity(async () => { throw new Error("network"); })).toBeUndefined();
  });

  it("resets on login, account switching, logout and denial, but not initial verification or refresh", () => {
    const observe = createSessionIdentityObserver();
    expect(observe(undefined)).toBe(false);
    expect(observe("anonymous")).toBe(false);
    expect(observe("user:a")).toBe(true);
    expect(observe("user:a")).toBe(false);
    expect(observe("user:b")).toBe(true);
    expect(observe("anonymous")).toBe(true);
    expect(observe("user:b")).toBe(true);
    expect(observe("denied")).toBe(true);
  });

  it("keeps the prior confirmed identity through temporary verification failures", () => {
    const observe = createSessionIdentityObserver();
    expect(observe("user:a")).toBe(false);
    expect(observe(undefined)).toBe(false);
    expect(observe("user:a")).toBe(false);
    expect(observe(undefined)).toBe(false);
    expect(observe("user:b")).toBe(true);
  });
});
