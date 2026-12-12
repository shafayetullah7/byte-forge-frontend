import { Loading, Show, type Component, createMemo, createSignal, createEffect, isPending } from "solid-js";

import { useI18n } from "~/i18n";
import { getPublicPlantReviews } from "~/lib/api/endpoints/public/reviews.api";
import { validStorefrontPage } from "~/lib/public-shops/storefront-contract";
import ReviewsSection from "./ReviewsSection";

function ReviewsLoadingFallback() {
  const { t } = useI18n();
  return (
    <div class="mt-12 mb-12">
      <div class="bg-white dark:bg-forest-800 rounded-2xl border border-cream-200 dark:border-forest-700 p-6 animate-pulse">
        <div class="h-6 w-48 bg-cream-200 dark:bg-forest-700 rounded mb-4" />
        <div class="h-24 bg-cream-100 dark:bg-forest-900/30 rounded-xl mb-6" />
        <div class="space-y-4">
          <div class="h-20 bg-cream-100 dark:bg-forest-900/30 rounded-xl" />
          <div class="h-20 bg-cream-100 dark:bg-forest-900/30 rounded-xl" />
        </div>
        <p class="sr-only">{t("common.loading")}</p>
      </div>
    </div>
  );
}

const PlantReviewsContent: Component<{ slug: string }> = (props) => {
  const { t } = useI18n();
  const [page, setPage] = createSignal(1);
  createEffect(() => props.slug, () => { setPage(1); });
  const reviewData = createMemo(() => getPublicPlantReviews(props.slug, { page: page(), limit: 10 }));
  // page is read in the compute: in apply it would be an untracked snapshot.
  createEffect(
    () => (isPending(reviewData) ? undefined : { meta: reviewData()?.meta, current: page() }),
    (snapshot) => {
      const meta = snapshot?.meta;
      if (meta && meta.page === snapshot.current) setPage(validStorefrontPage(snapshot.current, meta.pages));
    },
  );

  return (
    <>
    <ReviewsSection
      summary={reviewData()?.summary}
      reviews={
        reviewData()?.reviews.map((review) => ({
          id: review.id,
          author: review.customerName,
          rating: review.rating,
          date: review.createdAt,
          title: review.title ?? t("public.plants.detail.verifiedPurchaseReview"),
          content: review.comment ?? "",
          verified: review.isVerifiedPurchase,
        })) ?? []
      }
    />
    <Show when={(reviewData()?.meta.pages ?? 0) > 1}>
      <nav class="flex items-center justify-center gap-4 mb-12" aria-label={t("public.plants.detail.reviewsTitle")}>
        <button type="button" class="rounded-lg border px-3 py-2 disabled:opacity-50" disabled={isPending(reviewData) || page() <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>{t("common.previous")}</button>
        <span>{page()} / {reviewData()?.meta.pages}</span>
        <button type="button" class="rounded-lg border px-3 py-2 disabled:opacity-50" disabled={isPending(reviewData) || page() >= (reviewData()?.meta.pages ?? 1)} onClick={() => setPage(p => p + 1)}>{t("common.next")}</button>
      </nav>
    </Show>
    </>
  );
};

const PlantReviews: Component<{ slug: string }> = (props) => (
  <Loading fallback={<ReviewsLoadingFallback />}>
    <PlantReviewsContent slug={props.slug} />
  </Loading>
);

export default PlantReviews;
