import { describe, expect, it, vi } from "vitest";
import { authUserSchema, userProfileSchema } from "~/lib/api/types/auth.types";
import { ApiError } from "~/lib/api/types";
import { confirmLocalLogout } from "./local-logout";

const user = {
  id: "user-1", firstName: "First", lastName: "Last", userName: "first",
  email: null, emailVerified: false,
  createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z",
};

describe("authentication response contracts", () => {
  it("accepts nullable email in the OIDC session projection", () => {
    expect(authUserSchema.parse(user)).toEqual(user);
  });
  it("rejects missing identity or malformed verification state", () => {
    expect(authUserSchema.safeParse({ ...user, id: "" }).success).toBe(false);
    expect(authUserSchema.safeParse({ ...user, emailVerified: "false" }).success).toBe(false);
  });
  it("distinguishes a full user profile from the session projection", () => {
    const profile = { ...user, avatar: null, emailVerifiedAt: null, isActive: true };
    expect(userProfileSchema.parse(profile)).toEqual(profile);
    expect(userProfileSchema.safeParse(user).success).toBe(false);
  });
});

describe("local logout acknowledgement", () => {
  it("confirms an acknowledged backend logout", async () => {
    const logout = vi.fn(async () => {});
    expect(await confirmLocalLogout(logout)).toBe(true);
    expect(logout).toHaveBeenCalledTimes(1);
  });
  it("does not report success for network, CSRF or authentication failures", async () => {
    for (const status of [0, 401, 403, 503]) {
      const logout = vi.fn(async () => { throw new ApiError("Failed", status); });
      expect(await confirmLocalLogout(logout)).toBe(false);
    }
  });
});
