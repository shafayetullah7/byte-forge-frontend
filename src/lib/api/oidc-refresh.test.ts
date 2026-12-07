import { describe, expect, it, vi } from "vitest";
import { coordinateRequestRefresh } from "./api-client.server";
import { refreshWithCsrfBootstrap } from "./oidc-refresh";
import { applyRetryCookies, readCookie, USER_XSRF_COOKIE } from "./request-cookies";

function challenge(token: string): Response {
  return Response.json({ message: "Invalid CSRF token" }, {
    status: 403,
    headers: { "Set-Cookie": `${USER_XSRF_COOKIE}=${token}; Path=/` },
  });
}

describe("request-scoped OIDC refresh", () => {
  it("shares one refresh for concurrent and late 401s on the same request", async () => {
    const incoming = new Request("https://store.example/orders");
    const response = new Response(null, { status: 200 });
    const result = { response, responses: [response] };
    const refresh = vi.fn(async () => result);
    const first = coordinateRequestRefresh(incoming, refresh);
    const second = coordinateRequestRefresh(incoming, refresh);
    expect(first).toBe(second);
    expect(await Promise.all([first, second])).toEqual([result, result]);
    expect(await coordinateRequestRefresh(incoming, refresh)).toBe(result);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("isolates distinct requests even if their URLs and cookies match", async () => {
    const a = new Request("https://store.example/orders", { headers: { cookie: "bfRefreshToken=a" } });
    const b = new Request("https://store.example/orders", { headers: { cookie: "bfRefreshToken=a" } });
    const responseA = new Response(null, { headers: { "Set-Cookie": "bfAccessToken=one" } });
    const responseB = new Response(null, { headers: { "Set-Cookie": "bfAccessToken=two" } });
    const refreshA = vi.fn(async () => ({ response: responseA, responses: [responseA] }));
    const refreshB = vi.fn(async () => ({ response: responseB, responses: [responseB] }));
    const results = await Promise.all([coordinateRequestRefresh(a, refreshA), coordinateRequestRefresh(b, refreshB)]);
    expect(results[0]?.response).toBe(responseA);
    expect(results[1]?.response).toBe(responseB);
    expect(refreshA).toHaveBeenCalledTimes(1);
    expect(refreshB).toHaveBeenCalledTimes(1);
  });

  it("does not issue another refresh after a failed attempt on the same request", async () => {
    const incoming = {};
    const refresh = vi.fn(async () => { throw new Error("Offline"); });
    await expect(coordinateRequestRefresh(incoming, refresh)).rejects.toThrow("Offline");
    await expect(coordinateRequestRefresh(incoming, refresh)).rejects.toThrow("Offline");
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("applies bootstrap and rotation cookies in order on the SSR refresh request", async () => {
    const headers = new Headers({ cookie: "bfRefreshToken=old-refresh" });
    const first = challenge("bootstrap");
    const second = new Response(null, { headers: { "Set-Cookie": "bf-xsrf-token=rotated; Path=/" } });
    second.headers.append("Set-Cookie", "bfRefreshToken=new-refresh; Path=/; HttpOnly");
    const post = vi.fn<(token: string | undefined) => Promise<Response>>()
      .mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    const result = await refreshWithCsrfBootstrap({
      readToken: () => readCookie(headers.get("cookie") ?? "", USER_XSRF_COOKIE),
      post,
      receive: response => applyRetryCookies(headers, response),
    });
    expect(post.mock.calls).toEqual([[undefined], ["bootstrap"]]);
    expect(result.responses).toEqual([first, second]);
    expect(readCookie(headers.get("cookie") ?? "", USER_XSRF_COOKIE)).toBe("rotated");
    expect(readCookie(headers.get("cookie") ?? "", "bfRefreshToken")).toBe("new-refresh");
  });

  it("does not retry unchanged tokens or repeat bootstrap after a second challenge", async () => {
    let token = "same";
    const post = vi.fn<(token: string | undefined) => Promise<Response>>()
      .mockResolvedValueOnce(challenge("same"));
    const receive = (response: Response) => { token = readCookie(response.headers.getSetCookie()[0] ?? "", USER_XSRF_COOKIE) ?? token; };
    await refreshWithCsrfBootstrap({ readToken: () => token, post, receive });
    expect(post).toHaveBeenCalledTimes(1);
    post.mockReset().mockResolvedValueOnce(challenge("first")).mockResolvedValueOnce(challenge("second"));
    const result = await refreshWithCsrfBootstrap({ readToken: () => token, post, receive });
    expect(result.response.status).toBe(403);
    expect(post).toHaveBeenCalledTimes(2);
  });
});
