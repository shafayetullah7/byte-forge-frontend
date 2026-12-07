import { revalidate } from "@solidjs/router";
import { getSellerSubscription, getSellerSubscriptionInvoices } from "~/lib/api/endpoints/seller/subscription.api";
import { getSellerOrder, getSellerOrders } from "~/lib/api/endpoints/seller/orders.api";

/** Fulfillment descriptors depend on the current subscription entitlement. */
export function refreshSellerEntitlementCaches() {
  return Promise.allSettled([
    getSellerSubscription.key,
    getSellerSubscriptionInvoices.key,
    getSellerOrder.key,
    getSellerOrders.key,
  ].map(key => Promise.resolve().then(() => revalidate(key))));
}
