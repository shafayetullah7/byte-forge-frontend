import { describe, expect, it, vi } from "vitest";
import { ApiError } from "~/lib/api/types";
import type { AuthUser } from "~/lib/api/types/auth.types";
import { verifySession, readOptionalSession } from "./session-verification";

const user: AuthUser = { id: "user-1", firstName: "First", lastName: "Last", userName: "first", email: null, emailVerified: false, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" };
const fail = (status: number) => async () => { throw new ApiError("upstream sensitive detail", status); };

describe("session verification", () => {
  it("returns the verified identity and treats only 401 as anonymous", async () => {
    expect(await verifySession(async () => user)).toEqual(user);
    expect(await verifySession(fail(401))).toBeNull();
  });
  it("distinguishes account denial from transient or malformed upstream failures", async () => {
    await expect(verifySession(fail(403))).rejects.toMatchObject({ statusCode: 403, message: "Access to this account is forbidden." });
    for (const status of [0, 400, 429, 500, 502, 503]) {
      await expect(verifySession(fail(status))).rejects.toMatchObject({ statusCode: 503, message: "Session verification is temporarily unavailable. Please try again." });
    }
    await expect(verifySession(async () => { throw new Error("private connection detail"); })).rejects.toMatchObject({ statusCode: 503 });
  });
  it("preserves framework redirect responses", async () => {
    const redirect = new Response(null, { status: 302, headers: { Location: "/" } });
    const check = vi.fn(async () => { throw redirect; });
    await expect(verifySession(check)).rejects.toBe(redirect);
    await expect(readOptionalSession(check)).rejects.toBe(redirect);
  });
  it("allows public presentation without granting an identity on verification failure", async () => {
    expect(await readOptionalSession(async () => user)).toEqual(user);
    expect(await readOptionalSession(fail(503))).toBeNull();
    expect(await readOptionalSession(fail(403))).toBeNull();
  });
});
