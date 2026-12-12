import { normalizeShopSearch, validStorefrontPage } from "~/lib/public-shops/storefront-contract";
import { createSignal, createMemo, createEffect, Show, isPending } from "solid-js";
import { useParams } from "@solidjs/router";
import { Title } from "@solidjs/meta";
import { useI18n } from "~/i18n";
import { getShopBySlug, getShopProducts } from "~/lib/public-shops/public-shop.service";
import type { PublicProductSortOption } from "~/lib/types/public/shops.types";
import { ShopFeaturedProducts, ShopProductCatalog } from "~/components/shops/public";

export default function ShopProductsPage() {
  const params = useParams<{ slug: string }>();
  const { t } = useI18n();

  const slug = () => params.slug;

  const shop = createMemo(() => getShopBySlug(slug()), { deferStream: true });
  const [productSearch, setProductSearch] = createSignal("");
  const [page, setPage] = createSignal(1);
  const [debouncedSearch, setDebouncedSearch] = createSignal("");
  createEffect(productSearch, (value) => {
    const timer = setTimeout(() => { setDebouncedSearch(normalizeShopSearch(value)); setPage(1); }, 300);
    return () => clearTimeout(timer);
  });
  createEffect(slug, () => { setPage(1); });
  const [productSort, setProductSort] = createSignal<PublicProductSortOption>("popular");

  const productParams = createMemo(() => ({
    slug: slug(),
    search: debouncedSearch(),
    page: page(),
    sort: productSort(),
  }));

  const products = createMemo(
    () =>
      getShopProducts(productParams().slug, {
        search: productParams().search,
        page: productParams().page,
        sort: productParams().sort,
        limit: 20,
      }),
    { deferStream: true },
  );

  // page is read in the compute: in apply it would be an untracked snapshot.
  createEffect(
    () => (isPending(products) ? undefined : { meta: products()?.meta, current: page() }),
    (snapshot) => {
      const meta = snapshot?.meta;
      if (meta && meta.page === snapshot.current) setPage(validStorefrontPage(snapshot.current, meta.pages));
    },
  );

  const catalogLabels = () => ({
    searchProducts: t("public.shops.detail.searchProducts"),
    allCategories: t("public.shops.detail.allCategories"),
    sortPopular: t("public.shops.detail.sortPopular"),
    sortNewest: t("public.shops.detail.sortNewest"),
    sortPriceAsc: t("public.shops.detail.sortPriceAsc"),
    sortPriceDesc: t("public.shops.detail.sortPriceDesc"),
    sortRating: t("public.shops.detail.sortRating"),
    noProducts: t("public.shops.detail.noProducts"),
    noProductsDescription: t("public.shops.detail.noProductsDescription"),
  });

  return (
    <Show when={shop()}>
      {(shopData) => (
        <>
          <Title>
            {t("public.shops.detail.tabs.products")} | {shopData().name} | Byte Forge
          </Title>
          <div class="space-y-10">
            <ShopFeaturedProducts
              products={products()?.data ?? []}
              title={t("public.shops.detail.featuredProducts")}
              outOfStockLabel={t("public.shops.detail.outOfStock")}
            />
            <ShopProductCatalog
              products={products()?.data ?? []}
              search={productSearch()}
              category=""
              sort={productSort()}
              categories={[]}
              labels={catalogLabels()}
              outOfStockLabel={t("public.shops.detail.outOfStock")}
              onSearchChange={setProductSearch}
              onCategoryChange={() => undefined}
              onSortChange={(v) => { setProductSort(v as PublicProductSortOption); setPage(1); }}
            />
            <Show when={(products()?.meta.pages ?? 0) > 1}>
              <nav class="flex items-center justify-center gap-4" aria-label={t("public.shops.detail.tabs.products")}>
                <button type="button" class="rounded-lg border px-3 py-2 disabled:opacity-50" disabled={isPending(products) || page() <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>{t("common.previous")}</button>
                <span>{page()} / {products()?.meta.pages}</span>
                <button type="button" class="rounded-lg border px-3 py-2 disabled:opacity-50" disabled={isPending(products) || page() >= (products()?.meta.pages ?? 1)} onClick={() => setPage(p => p + 1)}>{t("common.next")}</button>
              </nav>
            </Show>
          </div>
        </>
      )}
    </Show>
  );
}
