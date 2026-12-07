import { For, Show, untrack } from "solid-js";
import type { Translator } from "~/i18n";
import { PRODUCT_STATUS } from "~/lib/api/types/seller.types";
import { FilterIcon, SortIcon, PackageIcon, XIcon, MagnifyingGlassIcon, DollarSignIcon, CubeIcon, ClockIcon } from "~/components/icons";
import { FilterSelect } from "~/components/ui/FilterSelect";
import { TagMultiSelect } from "~/components/ui/TagMultiSelect";
import { fieldControlClass } from "~/components/ui";
import { CategorySearchSelect } from "~/components/seller/CategorySearchSelect";
import { SORT_OPTIONS } from "../../components/utils";
import type { SellerPlantListing } from "./useSellerPlantListing";

// ========================
// Filter Chip
// ========================

function FilterChip(props: { label: string; removeLabel: string; onRemove: () => void }) {
  return (
    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-forest-100 text-forest-800 dark:bg-forest-900/40 dark:text-forest-300 border border-forest-200 dark:border-forest-800">
      {props.label}
      <button
        type="button"
        onClick={() => props.onRemove()}
        aria-label={props.removeLabel}
        class="ml-0.5 p-0.5 rounded-full hover:bg-forest-200 dark:hover:bg-forest-800 transition-colors"
      >
        <XIcon class="w-3 h-3" />
      </button>
    </span>
  );
}

export function SellerPlantFilters(props: { listing: SellerPlantListing; t: Translator }) {
  // Listing is a stable controller object; its members are reactive accessors.
  const { searchQuery, setSearchQuery, statusFilter, setStatusFilter, categoryFilter, setCategoryFilter, selectedTagIds, sortBy, setSortBy, sortOrder, setSortOrder, showFilters, setShowFilters, showSortPanel, setShowSortPanel, toggleTag, removeTag, flatCategories, tagGroupOptions, tagIdToName, handleFilterChange, clearFilters, hasActiveFilters, activeFilterCount, sortLabel, statusFilterLabelText } = untrack(() => props.listing);
  const t: Translator = (key, ...args) => props.t(key, ...args);
  return (
  <div class="bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 shadow-sm mb-6">
    <div class="p-4">
      <div class="flex flex-col lg:flex-row gap-3">
        {/* Search */}
        <div class="flex-1 relative">
          <input
            type="text"
            placeholder={t("seller.products.searchPlaceholder")}
            value={searchQuery()}
            onInput={(e) => handleFilterChange(setSearchQuery, e.currentTarget.value)}
            class={fieldControlClass({ size: "sm", class: "!pl-10" })}
          />
          <MagnifyingGlassIcon class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
        </div>

        {/* Quick Status Filter */}
        <FilterSelect
          options={[
            { value: "", label: t("seller.products.filters.allStatus") },
            { value: PRODUCT_STATUS.ACTIVE, label: t("seller.products.filters.statusActive"), dotColor: "bg-forest-500" },
            { value: PRODUCT_STATUS.DRAFT, label: t("seller.products.filters.statusDraft"), dotColor: "bg-cream-500" },
            { value: PRODUCT_STATUS.ARCHIVED, label: t("seller.products.filters.statusArchived"), dotColor: "bg-terracotta-500" },
          ]}
          value={statusFilter()}
          onChange={(val) => handleFilterChange(setStatusFilter, val)}
        />

        {/* Sort Button (Desktop) */}
        <div data-sort-panel class="hidden lg:block relative">
          <button
            onClick={() => setShowSortPanel(!showSortPanel())}
            class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-cream-200 dark:border-forest-700 focus:border-forest-500 dark:focus:border-forest-400 bg-white dark:bg-forest-800 text-forest-800 dark:text-cream-50 transition-standard focus-ring-flat min-w-[200px]"
          >
            <SortIcon class="w-4 h-4 text-gray-400" />
            <span class="text-sm truncate">{sortLabel()}</span>
          </button>

          {/* Sort Dropdown */}
          <Show when={showSortPanel()}>
            <div class="absolute right-0 mt-2 w-64 bg-white dark:bg-forest-800 rounded-xl border border-cream-200 dark:border-forest-700 shadow-lg z-50 overflow-hidden">
              <div class="p-3 border-b border-cream-200 dark:border-forest-700">
                <p class="text-sm font-semibold text-forest-800 dark:text-cream-100">{t("seller.products.sort.sortBy")}</p>
              </div>
              <div class="p-2">
                <For each={SORT_OPTIONS}>
                  {(option) => {
                    const optionIcon = option.value === "createdAt" || option.value === "updatedAt"
                      ? <ClockIcon class="w-4 h-4 text-gray-400" />
                      : option.value === "name"
                        ? <PackageIcon class="w-4 h-4 text-gray-400" />
                        : option.value === "price"
                          ? <DollarSignIcon class="w-4 h-4 text-gray-400" />
                          : <CubeIcon class="w-4 h-4 text-gray-400" />;
                    return (
                      <button
                        onClick={() => {
                          if (sortBy() === option.value) {
                            setSortOrder(sortOrder() === "asc" ? "desc" : "asc");
                          } else {
                            setSortBy(option.value);
                            setSortOrder("desc");
                          }
                          setShowSortPanel(false);
                        }}
                        class={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-left transition-colors ${
                          sortBy() === option.value
                            ? "bg-forest-100 text-forest-800 dark:bg-forest-900/40 dark:text-forest-300 font-medium"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-forest-700"
                        }`}
                      >
                        <span class="flex items-center gap-2">
                          {optionIcon}
                          <span>{t(option.labelKey)}</span>
                        </span>
                        {sortBy() === option.value && (
                          <span class="text-xs">
                            {sortOrder() === "asc" ? t("seller.products.sort.asc") : t("seller.products.sort.desc")}
                          </span>
                        )}
                      </button>
                    );
                  }}
                </For>
              </div>
              <div class="p-3 border-t border-cream-200 dark:border-forest-700">
                <button
                  onClick={() => {
                    setSortBy("createdAt");
                    setSortOrder("desc");
                    setShowSortPanel(false);
                  }}
                  class="w-full text-center text-xs text-terracotta-600 dark:text-terracotta-400 hover:underline font-medium"
                >
                  {t("seller.products.sort.resetToDefault")}
                </button>
              </div>
            </div>
          </Show>
        </div>

        {/* Filter Toggle (Mobile) */}
        <button
          onClick={() => setShowFilters(!showFilters())}
          class="lg:hidden inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-cream-200 dark:border-forest-700 text-gray-700 dark:text-gray-300 hover:border-forest-500 dark:hover:border-forest-400 transition-standard"
        >
          <FilterIcon class="w-5 h-5" />
          {t("seller.products.filters.button")}
          <Show when={hasActiveFilters()}>
            <span class="w-5 h-5 rounded-full bg-forest-500 text-white text-xs flex items-center justify-center font-bold">
              {activeFilterCount()}
            </span>
          </Show>
        </button>
      </div>

      {/* Advanced Filters Panel */}
      <Show when={showFilters()}>
        <div class="mt-4 pt-4 border-t border-cream-200 dark:border-forest-700">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Category Filter */}
            <div>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t("seller.products.filters.category")}
              </label>
              <CategorySearchSelect
                value={categoryFilter()}
                onChange={(val) => handleFilterChange(setCategoryFilter, val)}
                categories={flatCategories()}
              />
            </div>

            {/* Tag Multi-Select */}
            <div data-tag-dropdown>
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t("seller.products.filters.tags")}
              </label>
              <TagMultiSelect
                selectedTags={selectedTagIds()}
                onToggle={toggleTag}
                groups={tagGroupOptions()}
              />
            </div>

            {/* Sort (Mobile) */}
            <div class="lg:hidden">
              <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                {t("seller.products.sort.sortBy")}
              </label>
              <div class="space-y-2">
                <select
                  value={sortBy()}
                  onChange={(e) => {
                    setSortBy(e.currentTarget.value);
                    setSortOrder("desc");
                  }}
                  class="w-full px-4 py-2.5 rounded-lg border border-cream-200 dark:border-forest-700 focus:border-forest-500 dark:focus:border-forest-400 bg-white dark:bg-forest-800 text-forest-800 dark:text-cream-50 transition-standard focus-ring-flat"
                >
                  <For each={SORT_OPTIONS}>
                    {(opt) => (
                      <option value={opt.value}>{t(opt.labelKey)}</option>
                    )}
                  </For>
                </select>
                <button
                  onClick={() => setSortOrder(sortOrder() === "asc" ? "desc" : "asc")}
                  class="w-full px-4 py-2.5 rounded-lg border border-cream-200 dark:border-forest-700 bg-white dark:bg-forest-800 text-forest-800 dark:text-cream-50 text-sm font-medium transition-standard"
                >
                  {t("seller.products.sort.orderLabel", sortOrder() === "asc")}
                </button>
              </div>
            </div>
          </div>
        </div>
      </Show>

      {/* Category & Tag Filters (Desktop) */}
      <div class="hidden lg:block mt-4 pt-4 border-t border-cream-200 dark:border-forest-700">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {t("seller.products.filters.category")}
            </label>
            <CategorySearchSelect
              value={categoryFilter()}
              onChange={(val) => handleFilterChange(setCategoryFilter, val)}
              categories={flatCategories()}
            />
          </div>
          <div data-tag-dropdown>
            <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              {t("seller.products.filters.tags")}
            </label>
            <TagMultiSelect
              selectedTags={selectedTagIds()}
              onToggle={toggleTag}
              groups={tagGroupOptions()}
            />
          </div>
        </div>
      </div>

      {/* Active Filters */}
      <Show when={hasActiveFilters()}>
        <div class="mt-4 pt-4 border-t border-cream-200 dark:border-forest-700">
          <div class="flex items-center justify-between mb-2">
            <p class="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-2">
              <FilterIcon class="w-4 h-4 text-gray-400" />
              {t("seller.products.activeFilters")} ({activeFilterCount()})
            </p>
            <button
              onClick={clearFilters}
              class="text-sm text-terracotta-600 dark:text-terracotta-400 hover:underline font-medium"
            >
              {t("seller.products.clearAll")}
            </button>
          </div>
          <div class="flex flex-wrap gap-2">
            <Show when={searchQuery()}>
              <FilterChip
                label={t("seller.products.filterLabels.search", searchQuery())}
                removeLabel={t("seller.products.filters.removeFilter", t("seller.products.filterLabels.search", searchQuery()))}
                onRemove={() => handleFilterChange(setSearchQuery, "")}
              />
            </Show>
            <Show when={statusFilter()}>
              <FilterChip
                label={t("seller.products.filterLabels.status", statusFilterLabelText())}
                removeLabel={t("seller.products.filters.removeFilter", t("seller.products.filterLabels.status", statusFilterLabelText()))}
                onRemove={() => handleFilterChange(setStatusFilter, "")}
              />
            </Show>
            <Show when={categoryFilter()}>
              <FilterChip
                label={t(
                  "seller.products.filterLabels.category",
                  flatCategories().find((c) => c.id === categoryFilter())?.name ?? "",
                )}
                removeLabel={t(
                  "seller.products.filters.removeFilter",
                  t(
                    "seller.products.filterLabels.category",
                    flatCategories().find((c) => c.id === categoryFilter())?.name ?? "",
                  ),
                )}
                onRemove={() => handleFilterChange(setCategoryFilter, "")}
              />
            </Show>
            <For each={selectedTagIds()}>
              {(tagId) => (
                <FilterChip
                  label={tagIdToName()[tagId] || tagId}
                  removeLabel={t("seller.products.filters.removeFilter", tagIdToName()[tagId] || tagId)}
                  onRemove={() => removeTag(tagId)}
                />
              )}
            </For>
          </div>
        </div>
      </Show>
    </div>
  </div>
  );
}
