import { z } from "zod";
import { MAX_CATALOG_PAGE, MAX_CATALOG_SEARCH_LENGTH } from "~/lib/plants/public-catalog-contract";

const pagination = z.object({
  page: z.number().int().min(1).max(MAX_CATALOG_PAGE).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});
export const shopDirectoryFilterSchema = pagination.extend({
  search: z.string().trim().max(MAX_CATALOG_SEARCH_LENGTH).optional(),
  category: z.string().trim().optional(),
  sort: z.enum(["popular", "rating", "products", "followers", "engagement", "newest"]).optional(),
});
export const shopProductsFilterSchema = pagination.extend({
  search: z.string().trim().max(MAX_CATALOG_SEARCH_LENGTH).optional(),
  sort: z.enum(["popular", "price_asc", "price_desc", "newest", "rating"]).optional(),
});
export const shopReviewsFilterSchema = pagination;
export const campaignFeedFilterSchema = pagination.extend({
  limit: z.number().int().min(1).max(48).optional(),
});
export function normalizeShopSearch(value: string): string {
  return value.trim().slice(0, MAX_CATALOG_SEARCH_LENGTH).toWellFormed();
}
export function validStorefrontPage(page: number, pages: number): number {
  return Math.min(Math.max(1, page), Math.max(1, pages));
}
