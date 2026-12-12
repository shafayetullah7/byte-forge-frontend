import type { PlantFilter } from "~/lib/api/types/seller.types";

export function buildSellerPlantFilter(input: {
  page: number;
  limit: number;
  search: string;
  status: string;
  categoryId: string;
  tagIds: string[];
  sortBy: string;
  sortOrder: "asc" | "desc";
}): PlantFilter {
  return {
    page: input.page,
    limit: input.limit,
    search: input.search || undefined,
    status: (input.status || undefined) as PlantFilter["status"],
    categoryId: input.categoryId || undefined,
    tagIds: input.tagIds.length > 0 ? input.tagIds : undefined,
    sortBy: input.sortBy as PlantFilter["sortBy"],
    sortOrder: input.sortOrder,
  };
}
