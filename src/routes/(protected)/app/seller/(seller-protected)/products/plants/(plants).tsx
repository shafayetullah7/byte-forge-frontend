import { For, Show } from "solid-js";
import { useNavigate } from "@solidjs/router";
import { useI18n } from "~/i18n";
import type { PlantStatus } from "~/lib/api/types/seller.types";
import { ChevronLeftIcon, ChevronRightIcon, PackageIcon, PlusIcon, XIcon, FolderIcon, DollarSignIcon, CubeIcon, ClockIcon, TagIcon } from "~/components/icons";
import Badge from "~/components/ui/Badge";
import {
  getPageNumbers,
  getInventoryLabel,
  getStatusVariant,
  formatPrice,
  formatDateTime,
} from "../components/utils";
import { getStatusLabel } from "./[plantId]/utils";

import { useSellerPlantListing } from "./components/useSellerPlantListing";
import { SellerPlantFilters } from "./components/SellerPlantFilters";
import { SellerPlantStats } from "./components/SellerPlantStats";

export default function PlantsPage() {
  const { t } = useI18n();
  const navigate = useNavigate();

  const listing = useSellerPlantListing(t);
  const { currentPage, setCurrentPage, ITEMS_PER_PAGE, stablePlants, isRefetching, products, totalPages, totalItems, clearFilters, hasActiveFilters } = listing;

  return (
    <div class="mx-auto max-w-[1400px]">
      {/* Page Header */}
      <div class="mb-8">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-forest-600 flex items-center justify-center shadow-sm">
              <PackageIcon class="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 class="text-2xl md:text-3xl font-bold text-forest-800 dark:text-cream-50">
                {t("seller.products.types.plants")}
              </h1>
              <p class="text-base text-gray-600 dark:text-gray-400">
                {t("seller.products.managePlantProducts")}
              </p>
            </div>
          </div>
          <a
            href="/app/seller/products/plants/new"
            class="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-600 hover:bg-forest-700 text-white rounded-lg font-semibold shadow-sm hover:shadow-md transition-colors"
          >
            <PlusIcon class="w-5 h-5" />
            {t("seller.products.addPlant")}
          </a>
        </div>
      </div>

      <SellerPlantStats stats={listing.stats} t={t} />
      <SellerPlantFilters listing={listing} t={t} />

      {/* Results Count */}
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500 dark:text-gray-400">
          {t("seller.products.plantsResultsCount", products().length, totalItems())}
        </p>
        <Show when={hasActiveFilters()}>
          <button
            onClick={clearFilters}
            class="inline-flex items-center gap-1.5 text-sm text-terracotta-600 dark:text-terracotta-400 hover:underline font-medium"
          >
            <XIcon class="w-4 h-4" />
            {t("seller.products.clearAllFilters")}
          </button>
        </Show>
      </div>

      {/* Products Table / Cards - with loading overlay during refetch */}
      <Show
        when={stablePlants()}
        fallback={
          <div class="bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 py-12 px-4 text-center shadow-sm">
            <PackageIcon class="w-10 h-10 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <h3 class="text-lg font-semibold text-forest-800 dark:text-cream-50 mb-2">
              {t("seller.products.loadingPlants")}
            </h3>
            <p class="text-gray-500 dark:text-gray-400">{t("seller.products.loadingPlantsDescription")}</p>
          </div>
        }
      >
        <div class="relative">
          <Show
            when={products().length > 0}
            fallback={
              <div class="bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 py-12 px-4 text-center shadow-sm">
                <PackageIcon class="w-10 h-10 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <h3 class="text-lg font-semibold text-forest-800 dark:text-cream-50 mb-2">
                  {t("seller.products.noPlantsFound")}
                </h3>
                <p class="text-gray-500 dark:text-gray-400 mb-6">
                  {hasActiveFilters()
                    ? t("seller.products.noProductsAdjustFilters")
                    : t("seller.products.startSellingPlants")}
                </p>
                <Show
                  when={!hasActiveFilters()}
                  fallback={
                    <button
                      onClick={clearFilters}
                      class="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-600 hover:bg-forest-700 text-white rounded-lg font-semibold shadow-sm hover:shadow-md transition-colors"
                    >
                      {t("seller.products.clearFilters")}
                    </button>
                  }
                >
                  <a
                    href="/app/seller/products/plants/new"
                    class="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-600 hover:bg-forest-700 text-white rounded-lg font-semibold shadow-sm hover:shadow-md transition-colors"
                  >
                    <PlusIcon class="w-5 h-5" />
                    {t("seller.products.addPlant")}
                  </a>
                </Show>
              </div>
            }
          >
            {/* Desktop Table */}
            <div class="hidden lg:block bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 shadow-sm overflow-x-auto">
              <table class="w-full">
                <thead>
                  <tr class="border-b border-cream-200 dark:border-forest-700 bg-cream-50 dark:bg-forest-900/50">
                    <th class="text-left px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      <div class="flex items-center gap-2">
                        <PackageIcon class="w-4 h-4 text-gray-400" />
                        {t("seller.products.tableHeaders.product")}
                      </div>
                    </th>
                    <th class="text-left px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      <div class="flex items-center gap-2">
                        <FolderIcon class="w-4 h-4 text-gray-400" />
                        {t("seller.products.tableHeaders.category")}
                      </div>
                    </th>
                    <th class="text-left px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      <div class="flex items-center gap-2">
                        <TagIcon class="w-4 h-4 text-gray-400" />
                        {t("seller.products.tableHeaders.tags")}
                      </div>
                    </th>
                    <th class="text-left px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      <div class="flex items-center gap-2">
                        <DollarSignIcon class="w-4 h-4 text-gray-400" />
                        {t("seller.products.tableHeaders.price")}
                      </div>
                    </th>
                    <th class="text-left px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      <div class="flex items-center gap-2">
                        <CubeIcon class="w-4 h-4 text-gray-400" />
                        {t("seller.products.tableHeaders.inventory")}
                      </div>
                    </th>
                    <th class="text-left px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">{t("seller.products.tableHeaders.status")}</th>
                    <th class="text-left px-4 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      <div class="flex items-center gap-2">
                        <ClockIcon class="w-4 h-4 text-gray-400" />
                        {t("seller.products.tableHeaders.updated")}
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <For each={products()}>
                    {(product) => {
                      const inventory = getInventoryLabel(product.inventoryCount, t);
                      return (
                        <tr
                          class="border-b border-cream-100 dark:border-forest-700/50 hover:bg-cream-50 dark:hover:bg-forest-900/30 transition-colors cursor-pointer"
                          onClick={() => navigate(`/app/seller/products/plants/${product.id}`)}
                        >
                          <td class="px-4 py-3">
                            <div>
                              <p class="font-semibold text-forest-800 dark:text-cream-50">
                                {product.name}
                              </p>
                              <p class="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                                {product.shortDescription}
                              </p>
                            </div>
                          </td>
                          <td class="px-4 py-3">
                            <Show
                              when={product.category}
                              fallback={<span class="text-gray-400 dark:text-gray-500 text-sm">—</span>}
                            >
                              {(category) => (
                                <span class="text-sm text-gray-700 dark:text-gray-300">
                                  {category().name}
                                </span>
                              )}
                            </Show>
                          </td>
                          <td class="px-4 py-3">
                            <div class="flex flex-wrap gap-1 max-w-[200px]">
                              <For each={product.tags.slice(0, 3)}>
                                {(tag) => (
                                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-cream-200 text-cream-800 dark:bg-cream-900/40 dark:text-cream-300">
                                    {tag.name}
                                  </span>
                                )}
                              </For>
                              <Show when={product.tags.length > 3}>
                                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-cream-100 text-cream-700 dark:bg-forest-700 dark:text-gray-400">
                                  +{product.tags.length - 3}
                                </span>
                              </Show>
                            </div>
                          </td>
                          <td class="px-4 py-3">
                            <span class="font-semibold text-forest-800 dark:text-cream-50">
                              {formatPrice(product.price)}
                            </span>
                          </td>
                          <td class="px-4 py-3">
                            <Badge variant={inventory.variant}>
                              {inventory.label}
                            </Badge>
                          </td>
                          <td class="px-4 py-3">
                            <Badge variant={getStatusVariant(product.status)}>
                              {getStatusLabel(product.status as PlantStatus, t)}
                            </Badge>
                          </td>
                          <td class="px-4 py-3">
                            <span class="text-sm text-gray-500 dark:text-gray-400">
                              {formatDateTime(product.updatedAt)}
                            </span>
                          </td>
                        </tr>
                      );
                    }}
                  </For>
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div class="lg:hidden space-y-4">
              <For each={products()}>
                {(product) => {
                  const inventory = getInventoryLabel(product.inventoryCount, t);
                  return (
                    <div
                      class="bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 shadow-sm p-5 hover:bg-cream-50 dark:hover:bg-forest-900/30 transition-colors cursor-pointer"
                      onClick={() => navigate(`/app/seller/products/plants/${product.id}`)}
                    >
                      <div class="flex items-start justify-between mb-3">
                        <div class="flex-1 min-w-0">
                          <div class="flex items-center gap-2 mb-1">
                            <h3 class="font-semibold text-forest-800 dark:text-cream-50 truncate">
                              {product.name}
                            </h3>
                            <Badge variant={getStatusVariant(product.status)} class="flex-shrink-0">
                              {getStatusLabel(product.status as PlantStatus, t)}
                            </Badge>
                          </div>
                          <p class="text-sm text-gray-500 dark:text-gray-400 truncate">
                            {product.shortDescription}
                          </p>
                        </div>
                      </div>

                      <div class="grid grid-cols-2 gap-3 text-sm mb-3">
                        <div class="flex items-center gap-2">
                          <FolderIcon class="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <div>
                            <p class="text-gray-500 dark:text-gray-400">{t("seller.products.mobileLabels.category")}</p>
                            <p class="font-medium text-forest-800 dark:text-cream-50">
                              {product.category?.name || "—"}
                            </p>
                          </div>
                        </div>
                        <div class="flex items-center gap-2">
                          <DollarSignIcon class="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <div>
                            <p class="text-gray-500 dark:text-gray-400">{t("seller.products.mobileLabels.price")}</p>
                            <p class="font-semibold text-forest-800 dark:text-cream-50">
                              {formatPrice(product.price)}
                            </p>
                          </div>
                        </div>
                        <div class="flex items-center gap-2">
                          <CubeIcon class="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <div>
                            <p class="text-gray-500 dark:text-gray-400">{t("seller.products.mobileLabels.inventory")}</p>
                            <Badge variant={inventory.variant} class="mt-0.5">
                              {inventory.label}
                            </Badge>
                          </div>
                        </div>
                        <div class="flex items-center gap-2">
                          <ClockIcon class="w-4 h-4 text-gray-400 flex-shrink-0" />
                          <div>
                            <p class="text-gray-500 dark:text-gray-400">{t("seller.products.updated")}</p>
                            <p class="font-medium text-forest-800 dark:text-cream-50">
                              {formatDateTime(product.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Tags */}
                      <div class="flex flex-wrap gap-1">
                        <For each={product.tags}>
                          {(tag) => (
                            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-cream-200 text-cream-800 dark:bg-cream-900/40 dark:text-cream-300">
                              {tag.name}
                            </span>
                          )}
                        </For>
                      </div>
                    </div>
                  );
                }}
              </For>
            </div>

            {/* Pagination */}
            <div class="bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 shadow-sm px-6 py-4 mt-6">
              <div class="flex items-center justify-between">
                <p class="text-sm text-gray-500 dark:text-gray-400">
                  {t(
                    "seller.products.pagination.showing",
                    (currentPage() - 1) * ITEMS_PER_PAGE + 1,
                    Math.min(currentPage() * ITEMS_PER_PAGE, totalItems()),
                    totalItems(),
                  )}
                </p>
                <Show when={totalPages() > 1}>
                  <div class="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage() === 1}
                      class="p-2 rounded-lg border border-cream-200 dark:border-forest-700 hover:bg-cream-50 dark:hover:bg-forest-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeftIcon class="w-5 h-5 text-gray-700 dark:text-gray-300" />
                    </button>
                    <For each={getPageNumbers(currentPage(), totalPages())}>
                      {(page) => (
                        page === "..." ? (
                          <span class="w-9 h-9 flex items-center justify-center text-sm text-gray-400 dark:text-gray-500 select-none">…</span>
                        ) : (
                          <button
                            onClick={() => setCurrentPage(page as number)}
                            class={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                              currentPage() === page
                                ? "bg-forest-600 text-white"
                                : "border border-cream-200 dark:border-forest-700 text-gray-700 dark:text-gray-300 hover:bg-cream-50 dark:hover:bg-forest-700"
                            }`}
                          >
                            {page}
                          </button>
                        )
                      )}
                    </For>
                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages(), p + 1))}
                      disabled={currentPage() === totalPages()}
                      class="p-2 rounded-lg border border-cream-200 dark:border-forest-700 hover:bg-cream-50 dark:hover:bg-forest-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRightIcon class="w-5 h-5 text-gray-700 dark:text-gray-300" />
                    </button>
                  </div>
                </Show>
              </div>
            </div>
          </Show>

          {/* Loading overlay during refetch */}
          <Show when={isRefetching()}>
            <div class="absolute inset-0 bg-white/60 backdrop-blur-sm rounded-2xl flex items-center justify-center z-10">
              <div class="flex items-center gap-2 text-forest-700 dark:text-cream-200">
                <svg class="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none" />
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span class="text-sm font-medium">{t("seller.products.updating")}</span>
              </div>
            </div>
          </Show>
        </div>
      </Show>
    </div>
  );
}
