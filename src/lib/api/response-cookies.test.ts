import { describe, expect, it, vi } from "vitest";
import { getSetCookies } from "./response-cookies";

describe("response cookie extraction", () => {
  it("preserves individual cookies and the comma in Expires", () => {
    const access = "access=one; Path=/; HttpOnly";
    const refresh = "refresh=two; Expires=Wed, 01 Jan 2031 00:00:00 GMT; Path=/";
    const response = new Response(null);
    response.headers.append("Set-Cookie", access);
    response.headers.append("Set-Cookie", refresh);
    expect(getSetCookies(response)).toEqual([access, refresh]);
  });

  it("returns no cookies for a response without Set-Cookie", () => {
    expect(getSetCookies(new Response(null))).toEqual([]);
  });

  it("does not reconstruct cookies when the individual-header API is absent", () => {
    const response = new Response(null, {
      headers: { "Set-Cookie": "refresh=two; Expires=Wed, 01 Jan 2031 00:00:00 GMT" },
    });
    Object.defineProperty(response.headers, "getSetCookie", { value: undefined });
    const get = vi.spyOn(response.headers, "get");
    expect(getSetCookies(response)).toEqual([]);
    expect(get).not.toHaveBeenCalled();
  });
});
