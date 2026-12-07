import RouteRedirect from "~/components/layout/RouteRedirect";
import { Meta } from "@solidjs/meta";
import { useParams, type RouteDefinition } from "@solidjs/router";
import { Show, createMemo } from "solid-js";
import { config } from "~/lib/config";
import { useI18n } from "~/i18n";
import { getShopArticles } from "~/lib/public-shops/public-shop.service";
import { ShopEducationalContent } from "~/components/shops/public";

export const route = {
  preload: ({ params }) => getShopArticles(params.slug as string),
} satisfies RouteDefinition;

export default function ShopArticlesPage() {
  const params = useParams<{ slug: string }>();
  return (
    <Show when={config.articlesEnabled} fallback={<>
        <Meta name="robots" content="noindex, nofollow" />
        <RouteRedirect href={`/shops/${params.slug}`} />
      </>}>
      <ArticlesContent />
    </Show>
  );
}

function ArticlesContent() {
  const params = useParams<{ slug: string }>();
  const { t } = useI18n();

  const articles = createMemo(() => getShopArticles(params.slug), { deferStream: true });

  const labels = () => ({
    totalArticles: t("public.shops.detail.totalArticles"),
    totalViews: t("public.shops.detail.totalViews"),
    totalLikes: t("public.shops.detail.totalLikes"),
    editorsPick: t("public.shops.detail.editorsPick"),
    popular: t("public.shops.detail.popular"),
    allArticles: t("public.shops.detail.allArticles"),
  });

  return (
    <Show
      when={articles()}
      fallback={<div class="h-48 bg-cream-200 dark:bg-forest-800 rounded-xl animate-pulse" />}
    >
      <ShopEducationalContent
        shopSlug={params.slug}
        articles={articles() ?? []}
        labels={labels()}
      />
    </Show>
  );
}
