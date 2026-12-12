import { formatCampaignDate } from "~/lib/seller/campaign-dates";
import RouteRedirect from "~/components/layout/RouteRedirect";
import { For, Show, createMemo } from "solid-js";
import { useParams, type RouteDefinition } from "@solidjs/router";
import { Meta, Title } from "@solidjs/meta";
import { NotFoundStatus } from "~/components/seo/NotFoundStatus";
import { useI18n } from "~/i18n";
import { config } from "~/lib/config";
import { getCampaignDetail } from "~/lib/api/endpoints/public/shops.api";
import { mapApiCampaign } from "~/lib/public-shops/content.mappers";
import { unwrapSuccess } from "~/lib/public-shops/shop.mappers";
import { formatPageTitle } from "~/lib/seo/meta";
import { ApiError } from "~/lib/api/types";
import { formatPrice } from "~/lib/plants/plant-display";
import { cloudinaryUrl } from "~/lib/media/cloudinary-url";

export const route = {
  preload: ({ params }) =>
    getCampaignDetail(params.slug as string, params.campaignSlug as string),
} satisfies RouteDefinition;

export default function ShopCampaignDetailPage() {
  const params = useParams<{ slug: string; campaignSlug: string }>();
  return (
    <Show when={config.campaignsEnabled} fallback={<>
        <Meta name="robots" content="noindex, nofollow" />
        <RouteRedirect href={`/shops/${params.slug}`} />
      </>}>
      <CampaignDetailContent />
    </Show>
  );
}

function CampaignDetailContent() {
  const params = useParams<{ slug: string; campaignSlug: string }>();
  const { t } = useI18n();

  const campaignQuery = createMemo(async () => {
    try {
      const envelope = await getCampaignDetail(params.slug, params.campaignSlug);
      return mapApiCampaign(unwrapSuccess(envelope));
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) return null;
      throw error;
    }
  }, { deferStream: true });

  return (
    <Show
      when={campaignQuery() !== undefined}
      fallback={<div class="h-64 bg-cream-200 dark:bg-forest-800 rounded-xl animate-pulse" />}
    >
      <Show
        when={campaignQuery()}
        fallback={
          <>
            <NotFoundStatus />
            <Meta name="robots" content="noindex, nofollow" />
            <p class="text-center text-gray-500 py-12">{t("public.shops.detail.campaignNotFound")}</p>
          </>
        }
      >
        {(campaign) => (
          <>
            <Title>{formatPageTitle(campaign().title)}</Title>
            <article class="max-w-3xl mx-auto space-y-6">
              <a
                href={`/shops/${params.slug}/campaigns`}
                class="text-sm text-forest-600 dark:text-forest-400 hover:underline"
              >
                ← {t("public.shops.detail.backToCampaigns")}
              </a>
              <Show when={campaign().bannerUrl}>
                <img
                  src={cloudinaryUrl(campaign().bannerUrl, "hero")}
                  alt=""
                  class="w-full h-56 object-cover rounded-2xl"
                  loading="lazy"
                  decoding="async"
                />
              </Show>
              <div>
                <span class="text-xs font-medium uppercase tracking-wide text-forest-600">
                  {campaign().type.replace(/_/g, " ")}
                </span>
                <h1 class="text-2xl font-bold text-forest-800 dark:text-cream-50 mt-2">
                  {campaign().title}
                </h1>
                <Show when={campaign().discountPercent}>
                  <p class="text-terracotta-600 font-semibold mt-2">
                    {campaign().discountPercent}% {t("public.shops.detail.off")}
                  </p>
                </Show>
              </div>
              <p class="text-gray-600 dark:text-gray-300 whitespace-pre-line">
                {campaign().description}
              </p>
              <p class="text-sm text-gray-500">
                {formatCampaignDate(campaign().startDate)} –{" "}
                {formatCampaignDate(campaign().endDate)}
              </p>

              <Show when={(campaign().products?.length ?? 0) > 0}>
                <div>
                  <h2 class="text-lg font-semibold text-forest-800 dark:text-cream-50 mb-3">
                    {t("public.shops.detail.linkedProducts")}
                  </h2>
                  <div class="grid sm:grid-cols-2 gap-4">
                    <For each={campaign().products}>
                      {(product) => (
                        <a
                          href={`/plants/${product.slug}`}
                          class="flex gap-3 p-3 rounded-xl border border-cream-200 dark:border-forest-700 bg-white dark:bg-forest-800 hover:border-forest-300 dark:hover:border-forest-600 transition-colors"
                        >
                          <Show when={product.thumbnailUrl}>
                            <img
                              src={cloudinaryUrl(product.thumbnailUrl, "thumb")}
                              alt=""
                              class="w-16 h-16 rounded-lg object-cover shrink-0"
                              loading="lazy"
                              decoding="async"
                            />
                          </Show>
                          <div class="min-w-0">
                            <p class="font-medium text-forest-800 dark:text-cream-50 truncate">
                              {product.name}
                            </p>
                            <p class="text-sm font-semibold text-terracotta-600 mt-1">
                              {formatPrice(product.price)}
                            </p>
                          </div>
                        </a>
                      )}
                    </For>
                  </div>
                </div>
              </Show>
            </article>
          </>
        )}
      </Show>
    </Show>
  );
}
