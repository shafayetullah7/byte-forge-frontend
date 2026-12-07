import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildURL, fetcher, refreshSessionTokens } from "./api-client";

function failure(status: number, message: string): Response {
  return Response.json({ success: false, message }, { status });
}

function headersAt(mock: ReturnType<typeof vi.fn<typeof fetch>>, index: number): Headers {
  return new Headers(mock.mock.calls[index]?.[1]?.headers);
}

describe("API transport requests", () => {
  const request = vi.fn<typeof fetch>();

  beforeEach(() => {
    request.mockReset();
    vi.stubGlobal("fetch", request);
    document.cookie = "bf-xsrf-token=old; Path=/";
  });

  afterEach(() => {
    document.cookie = "bf-xsrf-token=; Max-Age=0; Path=/";
    vi.unstubAllGlobals();
  });

  it("unwraps success and preserves query values and credential options", async () => {
    request.mockResolvedValueOnce(Response.json({ success: true, data: [1] }));
    expect(await fetcher<number[]>("/api/v1/plants", { params: { page: 2, active: false, empty: undefined } })).toEqual([1]);
    const url = new URL(String(request.mock.calls[0]?.[0]));
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("active")).toBe("false");
    expect(url.searchParams.has("empty")).toBe(false);
    expect(request.mock.calls[0]?.[1]?.credentials).toBe("include");
    expect(request.mock.calls[0]?.[1]?.redirect).toBe("error");
  });

  it("rejects external or malformed destinations before sending credentials", async () => {
    for (const endpoint of ["https://other.example/path", "//other.example/path", "/\\other.example/path", "/https://other.example/path", "data:text/plain,hello"]) {
      await expect(fetcher(endpoint)).rejects.toMatchObject({ statusCode: 400 });
    }
    expect(request).not.toHaveBeenCalled();
    expect(() => buildURL("https://api.example/base", "../outside")).toThrow("Invalid API destination");
    expect(() => buildURL("https://user:pass@api.example", "/api/v1/plants")).toThrow("Invalid API destination");
    expect(buildURL("https://api.example/base", "/api/v1/plants")).toBe("https://api.example/base/api/v1/plants");
  });

  it("disables redirect following even when caller options request it", async () => {
    request.mockRejectedValueOnce(new TypeError("Redirect rejected"));
    await expect(fetcher("/api/v1/orders", { redirect: "follow" })).rejects.toMatchObject({ statusCode: 0 });
    expect(request.mock.calls[0]?.[1]?.redirect).toBe("error");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("disables redirect following during token refresh", async () => {
    request.mockRejectedValueOnce(new TypeError("Redirect rejected"));
    await expect(refreshSessionTokens()).rejects.toMatchObject({ statusCode: 503 });
    expect(request.mock.calls[0]?.[1]?.redirect).toBe("error");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("retries a CSRF challenge once with the changed canonical token", async () => {
    const onError = vi.fn();
    request.mockImplementationOnce(async () => {
      document.cookie = "bf-xsrf-token=fresh; Path=/";
      return failure(403, "Invalid CSRF token");
    }).mockResolvedValueOnce(Response.json({ success: true, data: "ok" }));
    expect(await fetcher<string>("/api/v1/cart", { method: "POST", body: "{}", onError })).toBe("ok");
    expect(headersAt(request, 0).get("X-XSRF-TOKEN")).toBe("old");
    expect(headersAt(request, 1).get("X-XSRF-TOKEN")).toBe("fresh");
    expect(request).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();
  });

  it("does not retry unchanged CSRF or unrelated forbidden responses", async () => {
    const onError = vi.fn();
    request.mockResolvedValueOnce(failure(403, "Invalid CSRF token"));
    await expect(fetcher("/api/v1/cart", { method: "POST", onError })).rejects.toMatchObject({ statusCode: 403 });
    expect(request).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
    request.mockResolvedValueOnce(failure(403, "Forbidden"));
    await expect(fetcher("/api/v1/cart", { method: "POST" })).rejects.toMatchObject({ statusCode: 403 });
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("refreshes once after 401 and retries with the new CSRF token", async () => {
    const onError = vi.fn();
    const onAuthError = vi.fn();
    request.mockResolvedValueOnce(failure(401, "Expired"))
      .mockImplementationOnce(async () => {
        document.cookie = "bf-xsrf-token=rotated; Path=/";
        return Response.json({ success: true, data: null });
      }).mockResolvedValueOnce(Response.json({ success: true, data: "ok" }));
    expect(await fetcher<string>("/api/v1/orders", { method: "POST", strict: false, onError, onAuthError })).toBe("ok");
    expect(String(request.mock.calls[1]?.[0])).toContain("/api/v1/user/auth/oidc/refresh");
    expect(headersAt(request, 1).get("X-XSRF-TOKEN")).toBe("old");
    expect(headersAt(request, 2).get("X-XSRF-TOKEN")).toBe("rotated");
    expect(request).toHaveBeenCalledTimes(3);
    expect(onError).not.toHaveBeenCalled();
    expect(onAuthError).not.toHaveBeenCalled();
  });

  it("bootstraps CSRF for the refresh endpoint before retrying the original request", async () => {
    request.mockResolvedValueOnce(failure(401, "Expired"))
      .mockImplementationOnce(async () => {
        document.cookie = "bf-xsrf-token=bootstrap; Path=/";
        return failure(403, "Invalid CSRF token");
      })
      .mockImplementationOnce(async () => {
        document.cookie = "bf-xsrf-token=rotated; Path=/";
        return Response.json({ success: true, data: null });
      })
      .mockResolvedValueOnce(Response.json({ success: true, data: "ok" }));
    expect(await fetcher<string>("/api/v1/orders", { method: "POST", strict: false })).toBe("ok");
    expect(request).toHaveBeenCalledTimes(4);
    expect(headersAt(request, 1).get("X-XSRF-TOKEN")).toBe("old");
    expect(headersAt(request, 2).get("X-XSRF-TOKEN")).toBe("bootstrap");
    expect(headersAt(request, 3).get("X-XSRF-TOKEN")).toBe("rotated");
  });

  it("rejects terminal 401 once with both callbacks when redirect is disabled", async () => {
    const onError = vi.fn();
    const onAuthError = vi.fn(() => false);
    request.mockResolvedValueOnce(failure(401, "Expired"))
      .mockResolvedValueOnce(Response.json({ success: true, data: null }))
      .mockResolvedValueOnce(failure(401, "Still unauthorized"));
    await expect(fetcher("/api/v1/orders", { onError, onAuthError })).rejects.toMatchObject({ statusCode: 401, message: "Still unauthorized" });
    expect(request).toHaveBeenCalledTimes(3);
    expect(onAuthError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("does not refresh excluded auth checks", async () => {
    const onError = vi.fn();
    const onAuthError = vi.fn();
    request.mockResolvedValueOnce(failure(401, "Anonymous"));
    await expect(fetcher("/api/v1/user/auth/oidc-check", { onError, onAuthError })).rejects.toMatchObject({ statusCode: 401 });
    expect(request).toHaveBeenCalledTimes(1);
    expect(onAuthError).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("reports decoding and network failures exactly once", async () => {
    const onError = vi.fn();
    request.mockResolvedValueOnce(new Response("not JSON"));
    await expect(fetcher("/api/v1/plants", { onError })).rejects.toMatchObject({ statusCode: 200 });
    request.mockRejectedValueOnce(new Error("Offline"));
    await expect(fetcher("/api/v1/plants", { onError })).rejects.toMatchObject({ statusCode: 0, message: "Offline" });
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it("shares proactive and request-triggered refresh in the same browser context", async () => {
    let complete!: (value: Response) => void;
    const pending = new Promise<Response>(resolve => { complete = resolve; });
    request.mockReturnValueOnce(pending)
      .mockResolvedValueOnce(failure(401, "Expired"))
      .mockResolvedValueOnce(Response.json({ success: true, data: "ok" }));
    const proactive = refreshSessionTokens();
    // The shared lock may queue the refresh before starting its fetch.
    await vi.waitFor(() => {
      expect(request).toHaveBeenCalledTimes(1);
      expect(String(request.mock.calls[0]?.[0])).toContain("/oidc/refresh");
    });
    const protectedRead = fetcher<string>("/api/v1/orders", { strict: false });
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    complete(Response.json({ success: true, data: null }));
    expect(await proactive).toBeNull();
    expect(await protectedRead).toBe("ok");
    expect(request.mock.calls.filter(call => String(call[0]).includes("/oidc/refresh"))).toHaveLength(1);
  });

  it("does not convert an ambient cookie into an explicit bearer credential", async () => {
    document.cookie = "bfAccessToken=fixture-access; Path=/";
    try {
      request.mockResolvedValueOnce(Response.json({ success: true, data: "ok" }));
      await expect(fetcher("/api/v1/orders", { method: "POST" })).resolves.toBe("ok");
      expect(headersAt(request, 0).has("Authorization")).toBe(false);
      expect(headersAt(request, 0).get("X-XSRF-TOKEN")).toBe("old");
    } finally {
      document.cookie = "bfAccessToken=; Max-Age=0; Path=/";
    }
  });

  it("does not refresh or replace an explicitly supplied bearer credential", async () => {
    request.mockResolvedValueOnce(failure(401, "Expired bearer"));
    await expect(fetcher("/api/v1/orders", {
      headers: { Authorization: "Bearer explicit" },
      strict: false,
    })).rejects.toMatchObject({ statusCode: 401 });
    expect(request).toHaveBeenCalledTimes(1);
    expect(headersAt(request, 0).get("Authorization")).toBe("Bearer explicit");
  });

  it("does not report an expired session for a refresh outage", async () => {
    const onAuthError = vi.fn();
    const onError = vi.fn();
    request.mockResolvedValueOnce(failure(401, "Expired")).mockRejectedValueOnce(new Error("Offline"));
    await expect(fetcher("/api/v1/orders", { strict: false, onAuthError, onError })).rejects.toMatchObject({ statusCode: 503 });
    expect(onAuthError).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("keeps rate-limit, CSRF and upstream refresh failures distinct from 401", async () => {
    for (const status of [403, 429, 503]) {
      const onAuthError = vi.fn();
      request.mockResolvedValueOnce(failure(401, "Expired")).mockResolvedValueOnce(failure(status, "Refresh failed"));
      await expect(fetcher("/api/v1/orders", { strict: false, onAuthError })).rejects.toMatchObject({ statusCode: status === 403 ? 403 : 503 });
      expect(onAuthError).not.toHaveBeenCalled();
    }
  });

  it("releases a failed refresh operation so subsequent attempts can recover", async () => {
    request.mockRejectedValueOnce(new Error("Offline")).mockResolvedValueOnce(Response.json({ success: true, data: null }));
    await expect(refreshSessionTokens()).rejects.toMatchObject({ statusCode: 503 });
    await expect(refreshSessionTokens()).resolves.toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("recovers a session check explicitly without enabling automatic auth redirects", async () => {
    const onAuthError = vi.fn();
    request.mockResolvedValueOnce(failure(401, "Expired"))
      .mockResolvedValueOnce(Response.json({ success: true, data: null }))
      .mockResolvedValueOnce(Response.json({ success: true, data: "identity" }));
    await expect(fetcher("/api/v1/user/auth/oidc-check", { recoverSession: true, strict: false, onAuthError })).resolves.toBe("identity");
    expect(request).toHaveBeenCalledTimes(3);
    expect(onAuthError).not.toHaveBeenCalled();
  });

  it("does not loop when session verification still rejects after refresh", async () => {
    const onAuthError = vi.fn();
    request.mockResolvedValueOnce(failure(401, "Expired"))
      .mockResolvedValueOnce(Response.json({ success: true, data: null }))
      .mockResolvedValueOnce(failure(401, "Unauthorized"));
    await expect(fetcher("/api/v1/user/auth/oidc-check", { recoverSession: true, onAuthError })).rejects.toMatchObject({ statusCode: 401 });
    expect(request).toHaveBeenCalledTimes(3);
    expect(onAuthError).not.toHaveBeenCalled();
  });

  it("keeps a session recovery outage distinct from anonymous access", async () => {
    request.mockResolvedValueOnce(failure(401, "Expired")).mockResolvedValueOnce(failure(503, "Unavailable"));
    await expect(fetcher("/api/v1/user/auth/oidc-check", { recoverSession: true, strict: false })).rejects.toMatchObject({ statusCode: 503 });
  });
});
