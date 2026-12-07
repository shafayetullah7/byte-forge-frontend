import { describe, expect, it } from "vitest";
import { applyRetryCookies, filterStorefrontRequestCookies, readCookie, USER_XSRF_COOKIE } from "./request-cookies";
import { propagateSetCookies } from "./api-client.server";

function responseWithCookies(...cookies: string[]): Response {
  const response = new Response(null);
  for (const cookie of cookies) response.headers.append("Set-Cookie", cookie);
  return response;
}

describe("storefront retry cookies", () => {
  it("forwards only storefront credentials and locale", () => {
    expect(filterStorefrontRequestCookies("adminAccessToken=admin; userAccessToken=sso; bfAccessToken=user; bfRefreshToken=refresh; bf-xsrf-token=x; guestToken=guest; locale=bn; theme=dark; bfOidcVerifier=secret"))
      .toBe("bfAccessToken=user; bfRefreshToken=refresh; bf-xsrf-token=x; guestToken=guest; locale=bn");
    expect(filterStorefrontRequestCookies("adminSessionId=admin; unknown=value")).toBe("");
  });

  it("replaces the canonical CSRF token rather than a legacy cookie and preserves guest identity", () => {
    const headers = new Headers({ cookie: "locale=bn; bf-xsrf-token=old; userXsrfToken=legacy; guestToken=old-guest" });
    applyRetryCookies(headers, responseWithCookies(
      "bf-xsrf-token=fresh; Path=/; Secure",
      "guestToken=new-guest; Path=/; HttpOnly",
      "xsrf-token=admin; Path=/",
    ));
    expect(readCookie(headers.get("cookie") ?? "", USER_XSRF_COOKIE)).toBe("fresh");
    expect(headers.get("cookie")).toBe("locale=bn; userXsrfToken=legacy; bf-xsrf-token=fresh; guestToken=new-guest");
  });

  it("applies rotated access, refresh and CSRF cookies without changing a second request", () => {
    const first = new Headers({ cookie: "bfAccessToken=a; bfRefreshToken=r; bf-xsrf-token=x" });
    const second = new Headers({ cookie: "bfAccessToken=b; bfRefreshToken=s; bf-xsrf-token=y" });
    applyRetryCookies(first, responseWithCookies(
      "bfAccessToken=new-a; HttpOnly; Path=/",
      "bfRefreshToken=new-r; HttpOnly; Path=/",
      "bf-xsrf-token=new-x; Path=/",
    ));
    expect(first.get("cookie")).toBe("bfAccessToken=new-a; bfRefreshToken=new-r; bf-xsrf-token=new-x");
    expect(second.get("cookie")).toBe("bfAccessToken=b; bfRefreshToken=s; bf-xsrf-token=y");
  });

  it("removes cleared session cookies and does not confuse names or decode values", () => {
    const headers = new Headers({ cookie: "bfRefreshToken=old; bf-xsrf-token=old; locale=en" });
    applyRetryCookies(headers, responseWithCookies(
      "bfRefreshToken=; Max-Age=0; Path=/",
      "bf-xsrf-token=opaque%2Bvalue; Path=/",
    ));
    expect(readCookie(headers.get("cookie") ?? "", "bfRefreshToken")).toBeUndefined();
    expect(readCookie(headers.get("cookie") ?? "", USER_XSRF_COOKIE)).toBe("opaque%2Bvalue");
    expect(readCookie("userXsrfToken=legacy; xsrf-token=admin", USER_XSRF_COOKIE)).toBeUndefined();
  });

  it("forwards rotated or cleared cookies only while the SSR response is writable", async () => {
    const cookies = ["bfAccessToken=; Max-Age=0; Path=/", "bf-xsrf-token=; Max-Age=0; Path=/"];
    const response = responseWithCookies(...cookies, "adminAccessToken=unexpected; Path=/", "otherCookie=unexpected; Path=/");
    const writable = { response: { committed: false, headers: new Headers() } };
    const committed = { response: { committed: true, headers: new Headers() } };
    await propagateSetCookies(writable, response);
    await propagateSetCookies(committed, response);
    expect(writable.response.headers.getSetCookie()).toEqual(cookies);
    expect(committed.response.headers.getSetCookie()).toEqual([]);
  });
});
