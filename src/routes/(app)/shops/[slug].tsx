import { createEffect, Show, createMemo , createSignal } from "solid-js";
import { useParams, useSearchParams, useNavigate, useAction, type RouteSectionProps, type RouteDefinition } from "@solidjs/router";
import { Title, Meta, Link } from "@solidjs/meta";
import { NotFoundStatus } from "~/components/seo/NotFoundStatus";
import { httpStatus } from "@solidjs/web";
import { useI18n } from "~/i18n";
import { getShopBySlug } from "~/lib/public-shops/public-shop.service";
import type { PublicShopDetailSection } from "~/lib/types/public/shops.types";
import { ShopHero, ShopDetailNav } from "~/components/shops/public";
import { SafeErrorBoundary, InlineErrorFallback } from "~/components/errors";
import { config } from "~/lib/config";
import HreflangLinks from "~/components/seo/HreflangLinks";
import { absoluteUrl, formatPageTitle } from "~/lib/seo/meta";
import { cloudinaryUrl } from "~/lib/media/cloudinary-url";
import { invalidateShopFollow } from "~/lib/api/endpoints/buyer/shop-follow.api";
import { toggleShopFollowAction } from "~/lib/api/endpoints/buyer/shop-follow.actions";
import { toaster } from "~/components/ui/Toast";
import { useSession, goToLogin } from "~/lib/auth";

const TAB_TO_SECTION: Record<string, PublicShopDetailSection> = {
  overview: "",
  products: "products",
  reviews: "reviews",
  campaigns: "campaigns",
  articles: "articles",
};

export const route = {
  preload: ({ params }) => getShopBySlug(params.slug as string),
} satisfies RouteDefinition;

export default function ShopDetailLayout(props: RouteSectionProps) {
  const params = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useI18n();

  const slug = () => params.slug;

  const shop = createMemo(() => getShopBySlug(slug()), { deferStream: true });
  const session = useSession();

  const followTriggerAction = useAction(toggleShopFollowAction);
  const [followPending, setFollowPending] = createSignal(false);
  const followTrigger = async (input: { slug: string; follow: boolean }) => {
    if (followPending()) return;
    setFollowPending(true);
    try {
      const result = await followTriggerAction(input);
      if (!result) { toaster.error(t("common.error")); return; }
      if (result.success) {
        await invalidateShopFollow(input.slug);
        toaster.success(
          result.following ? t("public.shops.detail.followSuccess") : t("public.shops.detail.unfollowSuccess"),
        );
      } else {
        if (result.error.statusCode === 401) { goToLogin(`/shops/${input.slug}`); return; }
        toaster.error(result.error.message || t("common.error"));
      }
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setFollowPending(false);
    }
  };


  const handleFollow = () => {
    const current = shop();
    if (!current || !config.followEnabled || followPending()) return;
    if (!session()) {
      goToLogin(`/shops/${slug()}`);
      return;
    }
    followTrigger({ slug: slug(), follow: !current.isFollowedByViewer });
  };

  const handleShare = async () => {
    const url = absoluteUrl(`/shops/${slug()}`);
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({ title: shop()?.name, url });
    } else if (typeof navigator !== "undefined") {
      await navigator.clipboard.writeText(url);
      toaster.success(t("public.shops.detail.linkCopied"));
    }
  };

  createEffect(() => [searchParams.tab, slug()] as const, ([tab, currentSlug]) => {
    if (!tab || typeof tab !== "string" || !Object.hasOwn(TAB_TO_SECTION, tab)) return;
    const section = TAB_TO_SECTION[tab];
    if (section === undefined) return;
    const target = section === "" ? `/shops/${currentSlug}` : `/shops/${currentSlug}/${section}`;
    navigate(target, { replace: true });
  });

  const sections = (): Array<{ path: PublicShopDetailSection; label: string }> => {
    const base: Array<{ path: PublicShopDetailSection; label: string }> = [
      { path: "" as const, label: t("public.shops.detail.tabs.overview") },
      { path: "products" as const, label: t("public.shops.detail.tabs.products") },
      { path: "reviews" as const, label: t("public.shops.detail.tabs.reviews") },
    ];
    if (config.campaignsEnabled) {
      base.push({ path: "campaigns" as const, label: t("public.shops.detail.tabs.campaigns") });
    }
    if (config.articlesEnabled) {
      base.push({ path: "articles" as const, label: t("public.shops.detail.tabs.articles") });
    }
    return base;
  };

  const heroLabels = () => ({
    verified: t("public.shops.directory.verified"),
    active: t("public.shops.directory.active"),
    follow: t("public.shops.detail.follow"),
    share: t("public.shops.detail.share"),
    followSoon: t("public.shops.detail.followSoon"),
    following: t("public.shops.detail.following"),
    products: t("public.shops.detail.productsKpi"),
    orders: t("public.shops.detail.ordersKpi"),
    rating: t("public.shops.detail.ratingKpi"),
    reviews: t("public.shops.detail.reviewsKpi"),
    followers: t("public.shops.detail.followersKpi"),
    deliverySuccess: t("public.shops.detail.deliverySuccess"),
    responseRate: t("public.shops.detail.responseRate"),
    campaigns: t("public.shops.detail.campaignsKpi"),
    campaignParticipants: t("public.shops.detail.campaignParticipantsKpi"),
    articles: t("public.shops.detail.articlesKpi"),
    shopAge: t("public.shops.detail.shopAge"),
    years: t("public.shops.detail.years"),
    satisfaction: t("public.shops.detail.satisfactionKpi"),
  });

  return (
    <SafeErrorBoundary
      fallback={(err, reset) => {
        httpStatus(500);
        return <><Meta name="robots" content="noindex, nofollow" /><InlineErrorFallback error={err} reset={reset} label="shop detail" /></>;
      }}
    >
      <Show
        when={shop() !== undefined && shop()}
        fallback={
          <div class="min-h-screen bg-cream-50 dark:bg-forest-900">
            <div class="h-64 bg-cream-200 dark:bg-forest-800 animate-pulse" />
            <div class="max-w-7xl mx-auto px-4 py-8 space-y-4">
              <div class="h-8 w-64 bg-cream-200 dark:bg-forest-800 rounded animate-pulse" />
              <div class="h-32 bg-cream-200 dark:bg-forest-800 rounded animate-pulse" />
            </div>
          </div>
        }
      >
        {(shopData) => (
          <>
            <Title>{formatPageTitle(shopData().name)}</Title>
            <Meta name="description" content={shopData().tagline || shopData().description || ""} />
            <Meta property="og:title" content={formatPageTitle(shopData().name)} />
            <Meta property="og:description" content={shopData().tagline || shopData().description || ""} />
            <Link rel="canonical" href={absoluteUrl(`/shops/${slug()}`)} />
            <HreflangLinks path={`/shops/${slug()}`} />
            <Show when={shopData().banner?.url}>
              {(url) => <Meta property="og:image" content={cloudinaryUrl(url(), "og")} />}
            </Show>

            <div class="min-h-screen bg-cream-50 dark:bg-forest-900 pb-16">
              <div class="max-w-7xl mx-auto px-4 pt-4">
                <a
                  href="/shops"
                  class="inline-flex items-center text-sm text-forest-600 dark:text-cream-200 hover:underline"
                >
                  ← {t("public.shops.directory.backToShops")}
                </a>
              </div>

              <ShopHero
                shop={shopData()}
                labels={heroLabels()}
                followEnabled={config.followEnabled}
                isFollowing={shopData().isFollowedByViewer ?? false}
                isFollowPending={followPending()}
                onFollow={handleFollow}
                onShare={handleShare}
              />
              <ShopDetailNav slug={slug()} sections={sections()} />

              <div class="max-w-7xl mx-auto px-4 py-8">
                {props.children}
              </div>
            </div>
          </>
        )}
      </Show>

      <Show when={shop() !== undefined && !shop()}>
        <NotFoundStatus />
        <Meta name="robots" content="noindex, nofollow" />
        <div class="min-h-screen bg-cream-50 dark:bg-forest-900 flex items-center justify-center px-4">
          <div class="text-center">
            <h1 class="text-2xl font-bold text-forest-800 dark:text-cream-50">
              {t("public.shops.directory.notFound")}
            </h1>
            <p class="text-gray-500 mt-2">{t("public.shops.directory.notFoundDescription")}</p>
            <a href="/shops" class="inline-block mt-4 text-forest-600 hover:underline">
              {t("public.shops.directory.backToShops")}
            </a>
          </div>
        </div>
      </Show>
    </SafeErrorBoundary>
  );
}
