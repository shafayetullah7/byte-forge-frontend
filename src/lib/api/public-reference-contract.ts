import { z } from "zod";
import { ApiError } from "~/lib/api/types";
import type { CategoryTree } from "~/lib/api/endpoints/public/categories.api";

const id = z.string().uuid();
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const named = z.object({ id, slug: z.string(), name: z.string() });
const location = z.object({ id, code: z.string(), name: z.string() });

export const categoryTreeSchema: z.ZodType<CategoryTree> = named.extend({
  childrenCount: count,
  parentId: id.nullable(),
  children: z.lazy(() => z.array(categoryTreeSchema)),
});
export const tagSchema = named.extend({ description: z.string().nullable(), usageCount: count });
export const tagGroupSchema = named.extend({ description: z.string().nullable(), tags: z.array(tagSchema) });
export const districtSchema = location;
export const divisionSchema = location.extend({ districts: z.array(districtSchema) });
export const flatCategorySchema = named.extend({
  description: z.string().nullable(), isActive: z.boolean(), childrenCount: count,
  usageCount: count, parentId: id.nullable(), createdAt: z.string(), updatedAt: z.string(),
});

export function parsePublicResponse<T>(schema: z.ZodType<T>, input: unknown, label: string): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError(`Invalid ${label} response`, 502);
  return result.data;
}
