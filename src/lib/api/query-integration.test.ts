import { beforeEach, describe, expect, it, vi } from "vitest";
import { invalidateAllCart, getCart, getCartCount, validateCart } from "./endpoints/buyer/cart.api";
import { calculatePriceBreakdown } from "./endpoints/buyer/checkout.api";
import { invalidateAllOrders, getOrders, getOrdersStats, getOrderGroup } from "./endpoints/buyer/orders.api";
import { refreshShippingRateCaches, getShippingRates } from "./endpoints/seller/shipping-rates.api";
import { getPublicShippingRate } from "./endpoints/public/shops.api";
import { refreshSellerEntitlementCaches } from "~/lib/subscription/subscription-cache";
import { refreshContentCaches } from "~/lib/seller/content-cache";
import { getPublicPlants } from "./endpoints/public/plants.api";
import { getShopProducts } from "~/lib/public-shops/public-shop.service";
import { listHomeCampaigns, listOffersCampaigns } from "~/lib/public-shops/home-campaigns";

const { refresh } = vi.hoisted(() => ({ refresh: vi.fn<(keys: string[]) => Promise<void>>(async () => undefined) }));
vi.mock("@solidjs/router", async (importOriginal) => ({
  ...await importOriginal<typeof import("@solidjs/router")>(),
  revalidate: refresh,
}));

describe("cross-module query invalidation", () => {
  beforeEach(() => { refresh.mockClear(); });

  it("refreshes cart data, count, validation and all checkout quotes together", async () => {
    await invalidateAllCart();
    expect(refresh).toHaveBeenCalledExactlyOnceWith([
      getCart.key, getCartCount.key, validateCart.key, calculatePriceBreakdown.key,
    ]);
  });

  it("refreshes filtered order lists and exact detail or all details", async () => {
    await invalidateAllOrders("order-1");
    expect(refresh).toHaveBeenLastCalledWith([
      getOrders.key, getOrdersStats.key, getOrderGroup.keyFor("order-1"),
    ]);
    await invalidateAllOrders();
    expect(refresh).toHaveBeenLastCalledWith([
      getOrders.key, getOrdersStats.key, getOrderGroup.key,
    ]);
  });

  it("refreshes shipping previews and existing checkout quotes", async () => {
    await refreshShippingRateCaches();
    expect(refresh).toHaveBeenCalledExactlyOnceWith([
      getShippingRates.key, getPublicShippingRate.key, calculatePriceBreakdown.key,
    ]);
  });

  it("refreshes public catalog and campaign feeds when subscription entitlement changes", async () => {
    await refreshSellerEntitlementCaches();
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledWith(expect.arrayContaining([
      getPublicPlants.key, getShopProducts.key, listHomeCampaigns.key,
      listOffersCampaigns.key, calculatePriceBreakdown.key,
    ]));
  });

  it("refreshes campaign feeds only for campaign mutations", async () => {
    await refreshContentCaches("campaign");
    expect(refresh).toHaveBeenLastCalledWith(expect.arrayContaining([
      listHomeCampaigns.key, listOffersCampaigns.key,
    ]));
    await refreshContentCaches("article");
    expect(refresh).toHaveBeenLastCalledWith(expect.not.arrayContaining([
      listHomeCampaigns.key,
    ]));
  });
});
