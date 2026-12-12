import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../config", () => ({
  config: { api: { baseUrl: "http://localhost:3005", timeout: { server: 10000, client: 10000 } } },
}));
vi.mock("../auth/login-redirect", () => ({ getOidcLoginUrlFromLocation: () => "/login" }));

import { fetcher } from "./api-client";
import { placeOrder } from "./endpoints/buyer/checkout.api";

const json = (status: number, data: unknown) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json" },
});

describe("storefront API contract", () => {
  beforeEach(() => {
    document.cookie = "bf-xsrf-token=canonical; Path=/";
    document.cookie = "userXsrfToken=legacy; Path=/";
  });
  afterEach(() => {
    document.cookie = "bf-xsrf-token=; Max-Age=0; Path=/";
    document.cookie = "userXsrfToken=; Max-Age=0; Path=/";
    vi.unstubAllGlobals();
  });

  it("submits checkout with the canonical CSRF header and preserves result data", async () => {
    const orderGroup = {
      orderGroupId: "group", orderNumbers: ["order"], totalAmount: "100.00",
      orders: [{ orderId: "id", orderNumber: "order", shopId: "shop", shopName: "Shop", total: "100.00", itemCount: 1 }],
    };
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(json(200, { success: true, data: { orderGroup } }));
    vi.stubGlobal("fetch", mockFetch);
    const input = { addressId: "address", itemIds: ["item"], paymentMethod: "COD" as const };
    expect(await placeOrder(input)).toEqual({ orderGroup });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0]!;
    expect(url).toBe("http://localhost:3005/api/v1/user/buyer/checkout/place-order");
    expect(new Headers(init?.headers).get("X-XSRF-TOKEN")).toBe("canonical");
    expect(JSON.parse(String(init?.body))).toEqual(input);
  });

  it("does not refresh an anonymous session without the canonical cookie", async () => {
    document.cookie = "bf-xsrf-token=; Max-Age=0; Path=/";
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(json(401, { message: "Unauthorized" }));
    vi.stubGlobal("fetch", mockFetch);
    await expect(fetcher("/api/v1/user/auth/oidc-check", { strict: false })).rejects.toMatchObject({ statusCode: 401 });
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
});
