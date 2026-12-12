import { MAX_CATALOG_TAGS } from "~/lib/plants/public-catalog-contract";
import { readPlantsSearchParam } from "~/lib/plants/plants-search-param";
import { flattenTagGroups } from "~/lib/plants/catalog-reference-data";
import { boundaryErrorMessage } from "~/components/errors/boundary-message";
import { createSignal, createMemo, createEffect, Show, Errored, latest, isPending } from "solid-js";
import { useSearchParams, type RouteDefinition } from "@solidjs/router";
import { Title, Meta, Link } from "@solidjs/meta";
import { useI18n } from "~/i18n";
import type { PublicPlantFilter } from "~/lib/api/types/public/plants.types";
import { getPublicPlants } from "~/lib/api/endpoints/public/plants.api";
import { getCategoryTree } from "~/lib/api/endpoints/public/categories.api";
import { getTags } from "~/lib/api/endpoints/public/tags.api";
import { LeafIcon, XIcon } from "~/components/icons";
import { Button } from "~/components/ui";
import { FilterSection } from "./filter-section";
import { FilterToolbar } from "~/components/plants/filter-toolbar";
import { ActiveFilters } from "~/components/plants/active-filters";
import { PlantGrid } from "~/components/plants/plant-grid";
import { Pagination } from "~/components/plants/pagination";
import HreflangLinks from "~/components/seo/HreflangLinks";
import { absoluteUrl, formatPageTitle } from "~/lib/seo/meta";
import {
  canonicalPlantsQueryString,
  parsedPlantsUrlToFilter,
  parsePlantsSearchParams,
  plantsUrlSearchParamsToSetterObject,
  plantsUrlStateFromPageSignals,
  serializePlantsUrlState,
  type ParsedPlantsUrlState,
} from "~/lib/plants/plants-url";

const ITEMS_PER_PAGE = 12;

export const route = {
  preload: () => {
    getCategoryTree();
    getTags();
    getPublicPlants({
      page: 1,
      limit: ITEMS_PER_PAGE,
      sortBy: "name",
      sortOrder: "asc",
    });
  },
} satisfies RouteDefinition;

export default function PlantsPage() {
  const { t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  // Filter state is seeded from the URL with writable derived signals: SSR
  // renders the requested filters/page, local edits stick until their own URL
  // param changes, and back/forward resets them without an effect writing signals.
  const urlState = createMemo(() => parsePlantsSearchParams(searchParams));
  const fromUrl = <K extends Exclude<keyof ParsedPlantsUrlState, "selectedTagIds">>(key: K) =>
    createMemo(() => urlState()[key]);
  const urlSearch = fromUrl("search");
  const urlCategoryId = fromUrl("categoryId");
  const urlTagKey = createMemo(() => [...urlState().selectedTagIds].sort().join(","));
  const urlCareDifficulty = fromUrl("careDifficulty");
  const urlLightRequirement = fromUrl("lightRequirement");
  const urlWateringFrequency = fromUrl("wateringFrequency");
  const urlHumidityLevel = fromUrl("humidityLevel");
  const urlGrowthRate = fromUrl("growthRate");
  const urlMinPrice = fromUrl("minPrice");
  const urlMaxPrice = fromUrl("maxPrice");
  const urlInStockOnly = fromUrl("inStockOnly");
  const urlSortBy = fromUrl("sortBy");
  const urlSortOrder = fromUrl("sortOrder");
  const urlPage = fromUrl("page");

  const [searchQuery, setSearchQuery] = createSignal(() => urlSearch());
  const [debouncedSearch, setDebouncedSearch] = createSignal(() => urlSearch());
  const [categoryId, setCategoryId] = createSignal(() => urlCategoryId());
  const [selectedTagIds, setSelectedTagIds] = createSignal<Set<string>>(
    () => new Set(urlTagKey() ? urlTagKey().split(",") : []),
  );
  const [careDifficulty, setCareDifficulty] = createSignal(() => urlCareDifficulty());
  const [lightRequirement, setLightRequirement] = createSignal(() => urlLightRequirement());
  const [wateringFrequency, setWateringFrequency] = createSignal(() => urlWateringFrequency());
  const [humidityLevel, setHumidityLevel] = createSignal(() => urlHumidityLevel());
  const [growthRate, setGrowthRate] = createSignal(() => urlGrowthRate());
  const [minPrice, setMinPrice] = createSignal(() => urlMinPrice());
  const [maxPrice, setMaxPrice] = createSignal(() => urlMaxPrice());
  const [inStockOnly, setInStockOnly] = createSignal(() => urlInStockOnly());
  const [sortBy, setSortBy] = createSignal<string>(() => urlSortBy());
  const [sortOrder, setSortOrder] = createSignal<"asc" | "desc">(() => urlSortOrder());
  const [currentPage, setCurrentPage] = createSignal(() => urlPage());
  const [sidebarOpen, setSidebarOpen] = createSignal(false);

  createEffect(searchQuery, (query) => {
    const debounceTimer = setTimeout(() => {
      const trimmed = readPlantsSearchParam({ search: query });
      if (trimmed !== debouncedSearch()) {
        setDebouncedSearch(trimmed);
        setCurrentPage(1);
      }
    }, 300);
    return () => clearTimeout(debounceTimer);
  });

  // Push local filter edits to the URL. The current URL is read in the compute
  // so it is consistent with the derived state (equal after back/forward).
  createEffect(() => {
    const state = plantsUrlStateFromPageSignals({
      debouncedSearch: debouncedSearch(),
      categoryId: categoryId(),
      selectedTagIds: selectedTagIds(),
      careDifficulty: careDifficulty(),
      lightRequirement: lightRequirement(),
      wateringFrequency: wateringFrequency(),
      humidityLevel: humidityLevel(),
      growthRate: growthRate(),
      minPrice: minPrice(),
      maxPrice: maxPrice(),
      inStockOnly: inStockOnly(),
      sortBy: sortBy() as NonNullable<PublicPlantFilter["sortBy"]>,
      sortOrder: sortOrder(),
      page: currentPage(),
    });
    return {
      state,
      desired: serializePlantsUrlState(state).toString(),
      current: canonicalPlantsQueryString(searchParams),
    };
  }, ({ state, desired, current }) => {
    if (desired === current) return;
    setSearchParams(plantsUrlSearchParamsToSetterObject(serializePlantsUrlState(state)));
  });

  const filterParams = createMemo<PublicPlantFilter>(() => parsedPlantsUrlToFilter(plantsUrlStateFromPageSignals({
    debouncedSearch: debouncedSearch(), categoryId: categoryId(), selectedTagIds: selectedTagIds(),
    careDifficulty: careDifficulty(), lightRequirement: lightRequirement(), wateringFrequency: wateringFrequency(),
    humidityLevel: humidityLevel(), growthRate: growthRate(), minPrice: minPrice(), maxPrice: maxPrice(),
    inStockOnly: inStockOnly(), sortBy: sortBy() as NonNullable<PublicPlantFilter["sortBy"]>, sortOrder: sortOrder(), page: currentPage(),
  }), ITEMS_PER_PAGE));

  const categoryTree = createMemo(() => getCategoryTree(), { deferStream: true });
  const tagGroups = createMemo(() => getTags(), { deferStream: true });

  const allTags = createMemo(() => flattenTagGroups(tagGroups()));

  const plantsData = createMemo(
    () => getPublicPlants(filterParams()),
    { deferStream: true }
  );

  const stablePlants = () => latest(plantsData);
  const isRefreshing = () => isPending(plantsData) && stablePlants() !== undefined;

  const plants = createMemo(() => stablePlants()?.data ?? []);
  const meta = createMemo(() => stablePlants()?.meta);
  const totalPages = createMemo(() => meta()?.pages ?? 1);
  const totalItems = createMemo(() => meta()?.total ?? 0);

  const activeFilterCount = createMemo(() => {
    let count = 0;
    if (debouncedSearch()) count++;
    if (categoryId()) count++;
    if (selectedTagIds().size > 0) count++;
    if (careDifficulty()) count++;
    if (lightRequirement()) count++;
    if (wateringFrequency()) count++;
    if (humidityLevel()) count++;
    if (growthRate()) count++;
    if (minPrice()) count++;
    if (maxPrice()) count++;
    if (inStockOnly()) count++;
    return count;
  });

  const hasActiveFilters = createMemo(() => activeFilterCount() > 0);

  const clearFilters = () => {
    setSearchQuery("");
    setDebouncedSearch("");
    setCategoryId("");
    setSelectedTagIds(new Set<string>());
    setCareDifficulty("");
    setLightRequirement("");
    setWateringFrequency("");
    setHumidityLevel("");
    setGrowthRate("");
    setMinPrice("");
    setMaxPrice("");
    setInStockOnly(false);
    setSortBy("name");
    setSortOrder("asc");
    setCurrentPage(1);
  };

  const toggleTag = (id: string) => {
    setSelectedTagIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size < MAX_CATALOG_TAGS) {
        next.add(id);
      }
      return next;
    });
    setCurrentPage(1);
  };

  return (
  <>
    <Title>{formatPageTitle(t("seo.plants.title"))}</Title>
    <Meta name="description" content={t("seo.plants.description")} />
    <Meta property="og:title" content={formatPageTitle(t("seo.plants.title"))} />
    <Meta property="og:description" content={t("seo.plants.description")} />
    <Link rel="canonical" href={absoluteUrl("/plants")} />
    <HreflangLinks path="/plants" />
    <Errored
      fallback={(error) => (
        <div class="min-h-screen bg-cream-50 dark:bg-forest-900 flex items-center justify-center p-6">
          <div class="bg-white dark:bg-forest-800 rounded-2xl border border-red-200 dark:border-red-800 p-8 max-w-md w-full text-center">
            <div class="w-16 h-16 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center mx-auto mb-4">
              <LeafIcon class="w-8 h-8 text-red-600 dark:text-red-400" />
            </div>
            <h3 class="text-lg font-semibold text-forest-800 dark:text-cream-50 mb-2">
              {t("public.plants.error.title")}
            </h3>
            <p class="text-sm text-gray-500 dark:text-gray-400 mb-6">
              {boundaryErrorMessage(error()) || t("public.plants.error.message")}
            </p>
            <Button onClick={() => window.location.reload()} variant="primary">
              {t("public.plants.error.retry")}
            </Button>
          </div>
        </div>
      )}
    >
      <div class="min-h-screen bg-cream-50 dark:bg-forest-900">
        <div class="relative">
          <Show when={sidebarOpen()}>
            <div
              class="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          </Show>

          <aside
            class={["w-64 bg-white dark:bg-forest-800 border-r border-cream-200 dark:border-forest-700 overflow-y-auto", sidebarOpen() ? "fixed inset-y-0 left-0 z-50" : "hidden lg:block", "lg:fixed lg:top-16 lg:left-0 lg:z-10 lg:h-[calc(100vh-4rem)]"]}
          >
            <div class="lg:hidden flex items-center justify-between p-4 border-b border-cream-200 dark:border-forest-700 sticky top-0 z-10 bg-white dark:bg-forest-800">
              <h2 class="text-lg font-bold text-forest-800 dark:text-cream-50">{t("public.plants.toolbar.filters")}</h2>
              <button
                onClick={() => setSidebarOpen(false)}
                class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-forest-700 transition-colors"
              >
                <XIcon class="w-5 h-5 text-gray-700 dark:text-gray-300" />
              </button>
            </div>
            <div class="p-4 lg:p-6">
              <FilterSection
                categories={categoryTree}
                selectedCategoryId={categoryId}
                setSelectedCategoryId={setCategoryId}
                tags={allTags}
                selectedTagIds={selectedTagIds}
                toggleTag={toggleTag}
                careDifficulty={careDifficulty}
                setCareDifficulty={setCareDifficulty}
                lightRequirement={lightRequirement}
                setLightRequirement={setLightRequirement}
                wateringFrequency={wateringFrequency}
                setWateringFrequency={setWateringFrequency}
                humidityLevel={humidityLevel}
                setHumidityLevel={setHumidityLevel}
                growthRate={growthRate}
                setGrowthRate={setGrowthRate}
                minPrice={minPrice}
                setMinPrice={setMinPrice}
                maxPrice={maxPrice}
                setMaxPrice={setMaxPrice}
                inStockOnly={inStockOnly}
                setInStockOnly={setInStockOnly}
                hasActiveFilters={hasActiveFilters}
                clearFilters={clearFilters}
                setCurrentPage={setCurrentPage}
              />
            </div>
          </aside>

          <div class="lg:ml-64">
            <div class="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <FilterToolbar
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                hasActiveFilters={hasActiveFilters}
                activeFilterCount={activeFilterCount}
                sidebarOpen={sidebarOpen}
                setSidebarOpen={setSidebarOpen}
                sortBy={sortBy}
                setSortBy={(value) => { setSortBy(value); setCurrentPage(1); }}
                sortOrder={sortOrder}
                setSortOrder={(value) => { setSortOrder(value); setCurrentPage(1); }}
              />

              <div class="flex items-center justify-between mb-4">
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  {t("public.plants.results.showing")}{" "}
                  <span class="font-semibold text-forest-800 dark:text-cream-50">
                    {plants().length}
                  </span>{" "}
                  {t("public.plants.results.of")}{" "}
                  <span class="font-semibold text-forest-800 dark:text-cream-50">
                    {totalItems()}
                  </span>{" "}
                  {t("public.plants.results.plants")}
                </p>
                <Show when={hasActiveFilters()}>
                  <button
                    onClick={clearFilters}
                    class="inline-flex items-center gap-1.5 text-sm text-terracotta-600 dark:text-terracotta-400 hover:underline font-medium"
                  >
                    <XIcon class="w-4 h-4" />
                    {t("public.plants.results.clearAll")}
                  </button>
                </Show>
              </div>

              <ActiveFilters
                hasActiveFilters={hasActiveFilters}
                debouncedSearch={debouncedSearch}
                setSearchQuery={setSearchQuery}
                setDebouncedSearch={setDebouncedSearch}
                categories={categoryTree}
                selectedCategoryId={categoryId}
                setSelectedCategoryId={setCategoryId}
                tags={allTags}
                selectedTagIds={selectedTagIds}
                toggleTag={toggleTag}
                careDifficulty={careDifficulty}
                setCareDifficulty={setCareDifficulty}
                lightRequirement={lightRequirement}
                setLightRequirement={setLightRequirement}
                wateringFrequency={wateringFrequency}
                setWateringFrequency={setWateringFrequency}
                humidityLevel={humidityLevel}
                setHumidityLevel={setHumidityLevel}
                growthRate={growthRate}
                setGrowthRate={setGrowthRate}
                inStockOnly={inStockOnly}
                setInStockOnly={setInStockOnly}
              />

              <PlantGrid
                plants={plants}
                hasData={() => stablePlants() !== undefined}
                hasActiveFilters={hasActiveFilters}
                isRefreshing={isRefreshing}
                clearFilters={clearFilters}
              />

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                setCurrentPage={setCurrentPage}
              />
            </div>
          </div>
        </div>
      </div>
    </Errored>
  </>
  );
}
