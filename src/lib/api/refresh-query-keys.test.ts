import { describe, expect, it, vi } from "vitest";
import { clearAfterConfirmedLogout } from "~/lib/auth/local-logout";
import { refreshQueryKeys } from "./refresh-query-keys";
const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("@solidjs/router", () => ({ revalidate: refresh }));

describe("client cache refresh", () => {
  it("refreshes base keys in a single transition without duplicates", async () => {
    refresh.mockResolvedValueOnce(undefined);
    await refreshQueryKeys(["buyer-cart", "buyer-checkout-price-breakdown", "buyer-cart"]);
    expect(refresh).toHaveBeenLastCalledWith(["buyer-cart", "buyer-checkout-price-breakdown"]);
  });
  it("does not turn an acknowledged write into a failed write when refresh fails", async () => {
    refresh.mockRejectedValueOnce(new Error("Read failed"));
    await expect(refreshQueryKeys(["buyer-orders"])).resolves.toBeUndefined();
  });
  it("clears all client query entries only after logout acknowledgment", () => {
    const clear = vi.fn();
    expect(clearAfterConfirmedLogout(false, clear)).toBe(false);
    expect(clear).not.toHaveBeenCalled();
    expect(clearAfterConfirmedLogout(true, clear)).toBe(true);
    expect(clear).toHaveBeenCalledTimes(1);
  });
});
