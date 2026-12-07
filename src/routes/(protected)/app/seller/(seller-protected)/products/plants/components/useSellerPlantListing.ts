import { createSignal, createMemo, onSettled, latest, isPending } from "solid-js";
import type { Translator } from "~/i18n";
import { getPlants } from "~/lib/api/endpoints/seller/plants.api";
import { getCategoryTree, getTags } from "~/lib/api/endpoints/public";
import type { PlantFilter, PlantStatus } from "~/lib/api/types/seller.types";
import { PRODUCT_STATUS } from "~/lib/api/types/seller.types";
import type { CategoryTree } from "~/lib/api/endpoints/public/categories.api";
import type { TagGroupOption } from "~/components/ui/TagMultiSelect";
import type { CategoryOption } from "~/components/seller/CategorySearchSelect";
import { SORT_OPTIONS } from "../../components/utils";
import { getStatusLabel } from "../[plantId]/utils";

export function useSellerPlantListing(t: Translator) {
  const [searchQuery, setSearchQuery] = createSignal("");
  const [statusFilter, setStatusFilter] = createSignal("");
  const [categoryFilter, setCategoryFilter] = createSignal("");
  const [selectedTagIds, setSelectedTagIds] = createSignal<string[]>([]);
  const [sortBy, setSortBy] = createSignal("createdAt");
  const [sortOrder, setSortOrder] = createSignal<"asc" | "desc">("desc");
  const [showFilters, setShowFilters] = createSignal(false);
  const [showSortPanel, setShowSortPanel] = createSignal(false);

  const [currentPage, setCurrentPage] = createSignal(1);
  const ITEMS_PER_PAGE = 10;

  onSettled(() => {
    if (typeof document === "undefined") return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-sort-panel]")) {
        setShowSortPanel(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  });

  const toggleTag = (tagId: string) => {
    const current = selectedTagIds();
    if (current.includes(tagId)) {
      setSelectedTagIds(current.filter((id) => id !== tagId));
    } else {
      setSelectedTagIds([...current, tagId]);
    }
    setCurrentPage(1);
  };

  const removeTag = (tagId: string) => {
    setSelectedTagIds(selectedTagIds().filter((id) => id !== tagId));
    setCurrentPage(1);
  };

  const filterParams = createMemo<PlantFilter>(() => ({
    page: currentPage(),
    limit: ITEMS_PER_PAGE,
    search: searchQuery() || undefined,
    status: (statusFilter() || undefined) as PlantFilter["status"],
    categoryId: categoryFilter() || undefined,
    tagIds: selectedTagIds().length > 0 ? selectedTagIds() : undefined,
    sortBy: sortBy() as PlantFilter["sortBy"],
    sortOrder: sortOrder(),
  }));

  const apiData = createMemo(
    () => getPlants(filterParams()),
    { deferStream: true }
  );

  const statsData = createMemo(
    () => getPlants({ limit: 100 }),
    { deferStream: true }
  );

  const categoryTreeData = createMemo(() => getCategoryTree(), { deferStream: true });
  const tagGroupsData = createMemo(() => getTags(), { deferStream: true });

  // Stable signal pattern - keeps showing old data during refetch (prevents blinking)
  const stablePlants = () => latest(apiData);
  const isRefetching = () => isPending(apiData) && stablePlants() !== undefined;

  const flatCategories = createMemo<CategoryOption[]>(() => {
    const tree = categoryTreeData();
    if (!tree) return [];
    const flat: CategoryOption[] = [];
    const flatten = (cats: CategoryTree[]) => {
      for (const cat of cats) {
        flat.push({
          id: cat.id,
          slug: cat.slug,
          name: cat.name,
          parentId: cat.parentId,
          childrenCount: cat.childrenCount,
        });
        if (cat.children && cat.children.length > 0) {
          flatten(cat.children);
        }
      }
    };
    flatten(tree);
    return flat;
  });

  const tagGroupOptions = createMemo<TagGroupOption[]>(() => {
    const groups = tagGroupsData();
    if (!groups) return [];
    return groups.map((g) => ({
      id: g.id,
      slug: g.slug,
      name: g.name,
      tags: g.tags.map((t) => ({ id: t.id, slug: t.slug, name: t.name })),
    }));
  });

  const tagIdToName = createMemo<Record<string, string>>(() => {
    const groups = tagGroupsData();
    if (!groups) return {};
    const map: Record<string, string> = {};
    for (const group of groups) {
      for (const tag of group.tags) {
        map[tag.id] = tag.name;
      }
    }
    return map;
  });

  const products = createMemo(() => stablePlants()?.data ?? []);
  const meta = createMemo(() => stablePlants()?.meta);

  const totalPages = createMemo(() => meta()?.pages ?? 1);
  const totalItems = createMemo(() => meta()?.total ?? 0);

  const stats = createMemo(() => {
    const allItems = statsData()?.data ?? [];
    return {
      total: allItems.length,
      active: allItems.filter((p) => p.status === PRODUCT_STATUS.ACTIVE).length,
      draft: allItems.filter((p) => p.status === PRODUCT_STATUS.DRAFT).length,
      archived: allItems.filter((p) => p.status === PRODUCT_STATUS.ARCHIVED).length,
    };
  });

  const handleFilterChange = (setter: (val: string) => void, value: string) => {
    setter(value);
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("");
    setCategoryFilter("");
    setSelectedTagIds([]);
    setCurrentPage(1);
  };

  const hasActiveFilters = createMemo(
    () => searchQuery() || statusFilter() || categoryFilter() || selectedTagIds().length > 0
  );

  const activeFilterCount = createMemo(() => {
    let count = 0;
    if (searchQuery()) count++;
    if (statusFilter()) count++;
    if (categoryFilter()) count++;
    count += selectedTagIds().length;
    return count;
  });

  const sortLabel = createMemo(() => {
    const option = SORT_OPTIONS.find((o) => o.value === sortBy());
    return option
      ? `${t(option.labelKey)} (${sortOrder() === "asc" ? t("seller.products.sort.asc") : t("seller.products.sort.desc")})`
      : "";
  });

  const statusFilterLabelText = createMemo(() => {
    const status = statusFilter();
    if (!status) return "";
    return getStatusLabel(status as PlantStatus, t);
  });
  return { searchQuery, setSearchQuery, statusFilter, setStatusFilter, categoryFilter, setCategoryFilter, selectedTagIds, sortBy, setSortBy, sortOrder, setSortOrder, showFilters, setShowFilters, showSortPanel, setShowSortPanel, currentPage, setCurrentPage, ITEMS_PER_PAGE, toggleTag, removeTag, stablePlants, isRefetching, flatCategories, tagGroupOptions, tagIdToName, products, totalPages, totalItems, stats, handleFilterChange, clearFilters, hasActiveFilters, activeFilterCount, sortLabel, statusFilterLabelText };
}

export type SellerPlantListing = ReturnType<typeof useSellerPlantListing>;
