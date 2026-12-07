import { refreshQueryKeys } from "~/lib/api/refresh-query-keys";
import { publicCatalogKeys } from "~/lib/plants/public-catalog-cache";
import { listHomeCampaigns, listOffersCampaigns } from "~/lib/public-shops/home-campaigns";
import { getSellerSubscription, getSellerSubscriptionInvoices } from "~/lib/api/endpoints/seller/subscription.api";
import { getSellerOrder, getSellerOrders } from "~/lib/api/endpoints/seller/orders.api";

/** Fulfillment descriptors depend on the current subscription entitlement. */
export function refreshSellerEntitlementCaches() {
  return refreshQueryKeys([
    getSellerSubscription.key,
    getSellerSubscriptionInvoices.key,
    getSellerOrder.key,
    getSellerOrders.key,
    ...publicCatalogKeys(), listHomeCampaigns.key, listOffersCampaigns.key,
  ]);
}
