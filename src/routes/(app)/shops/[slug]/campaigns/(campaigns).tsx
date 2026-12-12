import RouteRedirect from "~/components/layout/RouteRedirect";
import { Meta } from "@solidjs/meta";
import { useParams, type RouteDefinition } from "@solidjs/router";
import { Show, createMemo } from "solid-js";
import { useI18n } from "~/i18n";
import { config } from "~/lib/config";
import {
  getShopBySlug,
  getShopCampaigns,
  getShopCampaignHighlights,
} from "~/lib/public-shops/public-shop.service";
import { ShopCampaignHistory } from "~/components/shops/public";

export const route = {
  // Warm the queries only: returning Promise.all would leave its rejection
  // unhandled (the router ignores preload's return) and exit the server.
  preload: ({ params }) => {
    getShopBySlug(params.slug as string);
    getShopCampaigns(params.slug as string);
    getShopCampaignHighlights(params.slug as string);
  },
} satisfies RouteDefinition;

export default function ShopCampaignsPage() {
  const params = useParams<{ slug: string }>();
  return (
    <Show when={config.campaignsEnabled} fallback={<>
        <Meta name="robots" content="noindex, nofollow" />
        <RouteRedirect href={`/shops/${params.slug}`} />
      </>}>
      <CampaignsContent />
    </Show>
  );
}

function CampaignsContent() {
  const params = useParams<{ slug: string }>();
  const { t } = useI18n();

  const campaigns = createMemo(() => getShopCampaigns(params.slug), { deferStream: true });
  const highlights = createMemo(() => getShopCampaignHighlights(params.slug), { deferStream: true });

  const labels = () => ({
    highlightPrefix: t("public.shops.detail.highlightPrefix"),
    highlightCampaigns: t("public.shops.detail.highlightCampaigns"),
    totalSavings: t("public.shops.detail.totalSavings"),
    totalParticipants: t("public.shops.detail.totalParticipants"),
    mostSuccessful: t("public.shops.detail.mostSuccessful"),
    off: t("public.shops.detail.off"),
    participants: t("public.shops.detail.participants"),
    views: t("public.shops.detail.views"),
    orders: t("public.shops.detail.orders"),
    savings: t("public.shops.detail.savings"),
    likes: t("public.shops.detail.likes"),
    bookmarks: t("public.shops.detail.bookmarks"),
    status_active: t("public.shops.detail.statusActive"),
    status_upcoming: t("public.shops.detail.statusUpcoming"),
    status_completed: t("public.shops.detail.statusCompleted"),
    productsIncluded: t("public.shops.detail.productsIncluded"),
  });

  return (
    <Show
      when={campaigns() && highlights()}
      fallback={<div class="h-48 bg-cream-200 dark:bg-forest-800 rounded-xl animate-pulse" />}
    >
      {(campaignHighlights) => (
        <ShopCampaignHistory
          shopSlug={params.slug}
          campaigns={campaigns() ?? []}
          highlights={campaignHighlights()}
          labels={labels()}
        />
      )}
    </Show>
  );
}
