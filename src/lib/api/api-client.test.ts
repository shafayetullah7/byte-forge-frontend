import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetcher } from "./api-client";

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
});
