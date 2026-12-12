import { Show, Loading, type Component, createMemo, createSignal, createEffect, isPending } from "solid-js";

import { useI18n } from "~/i18n";
import { validStorefrontPage } from "~/lib/public-shops/storefront-contract";
import { getShopReviews } from "~/lib/public-shops/public-shop.service";
import { ShopReviewsPreview } from "./ShopReviewsPreview";

function ReviewsTabLoading() {
  return (
    <div class="space-y-4 animate-pulse">
      <div class="h-32 rounded-2xl bg-cream-100 dark:bg-forest-800" />
      <div class="h-24 rounded-2xl bg-cream-100 dark:bg-forest-800" />
      <div class="h-24 rounded-2xl bg-cream-100 dark:bg-forest-800" />
    </div>
  );
}

const ShopReviewsTabContent: Component<{
  slug: string;
  labels: {
    reviews: string;
    verifiedPurchase: string;
  };
}> = (props) => {
  const { t } = useI18n();
  const [page, setPage] = createSignal(1);
  createEffect(() => props.slug, () => { setPage(1); });
  const reviews = createMemo(() => getShopReviews(props.slug, { page: page(), limit: 10 }));
  // page is read in the compute: in apply it would be an untracked snapshot.
  createEffect(
    () => (isPending(reviews) ? undefined : { meta: reviews()?.meta, current: page() }),
    (snapshot) => {
      const meta = snapshot?.meta;
      if (meta && meta.page === snapshot.current) setPage(validStorefrontPage(snapshot.current, meta.pages));
    },
  );

  return (
    <Show when={reviews()}>
      {(data) => (
        <div class="space-y-6">
        <ShopReviewsPreview
          summary={data().summary}
          reviews={data().reviews}
          showAll
          labels={props.labels}
        />
        <Show when={data().meta.pages > 1}>
          <nav class="flex items-center justify-center gap-4" aria-label={props.labels.reviews}>
            <button type="button" class="rounded-lg border px-3 py-2 disabled:opacity-50" disabled={isPending(reviews) || page() <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>{t("common.previous")}</button>
            <span>{page()} / {data().meta.pages}</span>
            <button type="button" class="rounded-lg border px-3 py-2 disabled:opacity-50" disabled={isPending(reviews) || page() >= data().meta.pages} onClick={() => setPage(p => p + 1)}>{t("common.next")}</button>
          </nav>
        </Show>
        </div>
      )}
    </Show>
  );
};

export const ShopReviewsTab: Component<{
  slug: string;
  labels: {
    reviews: string;
    verifiedPurchase: string;
  };
}> = (props) => (
  <Loading fallback={<ReviewsTabLoading />}>
    <ShopReviewsTabContent slug={props.slug} labels={props.labels} />
  </Loading>
);
