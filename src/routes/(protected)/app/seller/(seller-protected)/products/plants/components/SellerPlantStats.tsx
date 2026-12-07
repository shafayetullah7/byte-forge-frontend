import { Loading } from "solid-js";
import { Squares2x2Icon, CheckCircleIcon, FolderIcon, ArchiveIcon } from "~/components/icons";
import type { Translator } from "~/i18n";
import type { SellerPlantListing } from "./useSellerPlantListing";

export function SellerPlantStats(props: { stats: SellerPlantListing["stats"]; t: Translator }) {
  const t: Translator = (key, ...args) => props.t(key, ...args);
  return (
  <div class="mb-6">
    <Loading fallback={
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        <div class="h-24 bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 animate-pulse" />
        <div class="h-24 bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 animate-pulse" />
        <div class="h-24 bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 animate-pulse" />
        <div class="h-24 bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 animate-pulse" />
      </div>
    }>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
        <div class="bg-white dark:bg-forest-800 rounded-xl p-5 sm:p-6 border border-cream-200 dark:border-forest-700 shadow-sm">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">{t("common.total")}</p>
              <p class="text-2xl font-bold text-forest-800 dark:text-cream-50 mt-1">{props.stats().total}</p>
            </div>
            <div class="w-10 h-10 rounded-lg bg-cream-100 dark:bg-cream-900/40 flex items-center justify-center">
              <Squares2x2Icon class="w-5 h-5 text-cream-600 dark:text-cream-400" />
            </div>
          </div>
        </div>
        <div class="bg-white dark:bg-forest-800 rounded-xl p-5 sm:p-6 border border-cream-200 dark:border-forest-700 shadow-sm">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">{t("seller.products.stats.active")}</p>
              <p class="text-2xl font-bold text-forest-600 dark:text-forest-400 mt-1">{props.stats().active}</p>
            </div>
            <div class="w-10 h-10 rounded-lg bg-forest-100 dark:bg-forest-900/40 flex items-center justify-center">
              <CheckCircleIcon class="w-5 h-5 text-forest-600 dark:text-forest-400" />
            </div>
          </div>
        </div>
        <div class="bg-white dark:bg-forest-800 rounded-xl p-5 sm:p-6 border border-cream-200 dark:border-forest-700 shadow-sm">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">{t("seller.products.stats.draft")}</p>
              <p class="text-2xl font-bold text-cream-600 dark:text-cream-400 mt-1">{props.stats().draft}</p>
            </div>
            <div class="w-10 h-10 rounded-lg bg-cream-100 dark:bg-cream-900/40 flex items-center justify-center">
              <FolderIcon class="w-5 h-5 text-cream-600 dark:text-cream-400" />
            </div>
          </div>
        </div>
        <div class="bg-white dark:bg-forest-800 rounded-xl p-5 sm:p-6 border border-cream-200 dark:border-forest-700 shadow-sm">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-500 dark:text-gray-400">{t("seller.products.stats.archived")}</p>
              <p class="text-2xl font-bold text-terracotta-600 dark:text-terracotta-400 mt-1">{props.stats().archived}</p>
            </div>
            <div class="w-10 h-10 rounded-lg bg-terracotta-100 dark:bg-terracotta-900/40 flex items-center justify-center">
              <ArchiveIcon class="w-5 h-5 text-terracotta-600 dark:text-terracotta-400" />
            </div>
          </div>
        </div>
      </div>
    </Loading>
  </div>
  );
}
