import { z } from "zod";
import { ApiError } from "~/lib/api/types";
import { PUBLIC_CARE_DIFFICULTY, PUBLIC_LIGHT_REQUIREMENT, PUBLIC_WATERING_FREQUENCY, PUBLIC_HUMIDITY_LEVEL, PUBLIC_GROWTH_RATE } from "~/lib/api/types/public/plants.types";

export const MAX_CATALOG_SEARCH_LENGTH = 255;
export const MAX_CATALOG_TAGS = 10;
export const MAX_CATALOG_PAGE = 21474836;
export const catalogSlugSchema = z.string().trim().min(1).max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const catalogFilterSchema = z.object({
  page: z.number().int().min(1).max(MAX_CATALOG_PAGE).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(MAX_CATALOG_SEARCH_LENGTH).optional(),
  categoryId: z.string().uuid().optional(),
  tagIds: z.array(z.string().uuid()).max(MAX_CATALOG_TAGS).optional(),
  careDifficulty: z.enum(PUBLIC_CARE_DIFFICULTY).optional(),
  lightRequirement: z.enum(PUBLIC_LIGHT_REQUIREMENT).optional(),
  wateringFrequency: z.enum(PUBLIC_WATERING_FREQUENCY).optional(),
  humidityLevel: z.enum(PUBLIC_HUMIDITY_LEVEL).optional(),
  growthRate: z.enum(PUBLIC_GROWTH_RATE).optional(),
  minPrice: z.number().finite().nonnegative().optional(),
  maxPrice: z.number().finite().nonnegative().optional(),
  inStockOnly: z.boolean().optional(),
  sortBy: z.enum(["name", "price", "difficulty", "inventory", "createdAt"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});
export function catalogQueryParams(input: unknown) {
  const { tagIds, inStockOnly, ...filter } = validateCatalogRequest(catalogFilterSchema, input);
  // Backend coerces nonempty strings to true, including "false". Omit false.
  return { ...filter, tagIds: tagIds?.length ? tagIds.join(",") : undefined, inStockOnly: inStockOnly ? true : undefined };
}
export const searchSuggestRequestSchema = z.object({
  q: z.string().trim().min(2).max(100),
  limit: z.number().int().min(1).max(20).optional(),
});
const thumbnail = z.object({ id: z.string().uuid(), url: z.string().url() });
export const searchSuggestResponseSchema = z.object({
  items: z.array(z.object({
    type: z.enum(["plant", "shop"]), slug: catalogSlugSchema,
    name: z.string(), subtitle: z.string().optional(), image: thumbnail.nullable().optional(),
  })).max(20),
});
export function validateCatalogRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError(result.error.issues[0]?.message ?? "Invalid catalog request", 400);
  return result.data;
}
export function parseSearchSuggestions(input: unknown) {
  const result = searchSuggestResponseSchema.safeParse(input);
  if (!result.success) throw new ApiError("Invalid search suggestion response", 502);
  return result.data;
}
