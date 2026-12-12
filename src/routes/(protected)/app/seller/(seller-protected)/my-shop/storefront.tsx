import { Show, createMemo } from "solid-js";
import type { RouteDefinition } from "@solidjs/router";
import RouteRedirect from "~/components/layout/RouteRedirect";
import { getShop } from "~/lib/context/shop-context";

export const route = {
  preload: () => {
    getShop();
  },
} satisfies RouteDefinition;

/**
 * Sends the seller to their public storefront. The redirect is rendered rather
 * than thrown from preload: the router ignores what preload returns, so a
 * thrown redirect there never navigated and its rejection crashed the server.
 * The seller layout's Loading/Errored boundaries cover the pending and error
 * states of getShop.
 */
export default function StorefrontRedirect() {
  const shop = createMemo(() => getShop(), { deferStream: true });
  return (
    <Show when={shop()?.slug} fallback={<RouteRedirect href="/app/seller/my-shop" />}>
      {(slug) => <RouteRedirect href={`/shops/${slug()}`} />}
    </Show>
  );
}
