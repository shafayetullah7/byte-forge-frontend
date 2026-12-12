import { type RouteDefinition } from "@solidjs/router";
import { Show, For, createMemo } from "solid-js";
import { SubscriptionDashboardBanner } from "~/components/seller/SubscriptionDashboardBanner";
import { useI18n } from "~/i18n";
import { getSellerAnalyticsOverview } from "~/lib/api/endpoints/seller/analytics.api";
import { getShopStatus } from "~/lib/context/shop-context";
import { formatAnalyticsRevenue } from "~/lib/seller/analytics-display";

export const route = {
  // Not async: the router ignores preload's return value, so a rejected
  // promise from here would be unhandled and exit the server.
  preload: () => {
    getShopStatus()
      .then((shop) => (shop ? getSellerAnalyticsOverview() : undefined))
      .catch(() => {});
  },
} satisfies RouteDefinition;

export default function SellerDashboard() {
  const { t } = useI18n();
  const analytics = createMemo(() => getSellerAnalyticsOverview(), { deferStream: true });

  return (
    <div class="p-6">
      <SubscriptionDashboardBanner />

      <h1 class="text-3xl font-bold text-gray-900 dark:text-white mb-6">
        {t("common.dashboard")}
      </h1>

      <Show
        when={analytics()}
        fallback={
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="h-28 bg-cream-200 dark:bg-forest-800 rounded-xl animate-pulse" />
            <div class="h-28 bg-cream-200 dark:bg-forest-800 rounded-xl animate-pulse" />
            <div class="h-28 bg-cream-200 dark:bg-forest-800 rounded-xl animate-pulse" />
          </div>
        }
      >
        {(data) => (
          <div class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div class="bg-white dark:bg-forest-800 p-6 rounded-xl border border-gray-200 dark:border-forest-700 shadow-sm">
              <h3 class="text-sm font-medium text-gray-500 mb-2">{t("seller.dashboard.orders30d")}</h3>
              <p class="text-3xl font-bold text-terracotta-600 dark:text-terracotta-400">
                {data().ordersLast30Days.count}
              </p>
              <p class="text-sm text-gray-500 mt-1">
                {t("seller.dashboard.completedRevenue")}: {formatAnalyticsRevenue(data().ordersLast30Days.revenue)}
              </p>
            </div>
            <div class="bg-white dark:bg-forest-800 p-6 rounded-xl border border-gray-200 dark:border-forest-700 shadow-sm">
              <h3 class="text-sm font-medium text-gray-500 mb-2">{t("seller.dashboard.followers")}</h3>
              <p class="text-3xl font-bold text-terracotta-600 dark:text-terracotta-400">
                {data().followerCount.toLocaleString()}
              </p>
            </div>
            <div class="bg-white dark:bg-forest-800 p-6 rounded-xl border border-gray-200 dark:border-forest-700 shadow-sm">
              <h3 class="text-sm font-medium text-gray-500 mb-2">{t("seller.dashboard.campaigns")}</h3>
              <p class="text-3xl font-bold text-terracotta-600 dark:text-terracotta-400">
                {data().publishedCampaignsCount}
              </p>
            </div>
            <div class="bg-white dark:bg-forest-800 p-6 rounded-xl border border-gray-200 dark:border-forest-700 shadow-sm">
              <h3 class="text-sm font-medium text-gray-500 mb-2">{t("seller.dashboard.articles")}</h3>
              <p class="text-3xl font-bold text-terracotta-600 dark:text-terracotta-400">
                {data().publishedArticlesCount}
              </p>
            </div>
          </div>
          <section class="rounded-xl border border-gray-200 dark:border-forest-700 bg-white dark:bg-forest-800 p-6 shadow-sm">
            <h2 class="text-lg font-semibold mb-1">{t("seller.dashboard.topProducts")}</h2>
            <p class="text-sm text-gray-500 mb-4">{t("seller.dashboard.topProductsHint")}</p>
            <For each={data().topProducts} fallback={<p class="text-sm text-gray-500">{t("seller.dashboard.noProductSales")}</p>}>
              {(product) => (
                <div class="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 dark:border-forest-700 py-3">
                  <span class="font-medium">{product.name}</span>
                  <div class="flex flex-wrap gap-4 text-sm tabular-nums">
                    <span>{t("seller.dashboard.unitsSold")}: {product.unitsSold.toLocaleString()}</span>
                    <span>{formatAnalyticsRevenue(product.revenue)}</span>
                  </div>
                </div>
              )}
            </For>
          </section>
          </div>
        )}
      </Show>
    </div>
  );
}
