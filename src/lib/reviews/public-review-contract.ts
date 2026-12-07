import { z } from "zod";
import { MAX_CATALOG_PAGE, catalogSlugSchema } from "~/lib/plants/public-catalog-contract";

const id = z.string().uuid();
const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const rating = z.number().int().min(1).max(5);
const media = z.object({ id, url: z.string().url() });
export const publicReviewFilterSchema = z.object({
  page: z.number().int().min(1).max(MAX_CATALOG_PAGE).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  rating: rating.optional(),
});
export type PublicReviewFilter = z.infer<typeof publicReviewFilterSchema>;
export const featuredReviewLimitSchema = z.number().int().min(1).max(100);
export const publicReviewIdSchema = id;
export const publicReviewSchema = z.object({
  id, productId: id, rating, title: z.string().nullable(), comment: z.string().nullable(),
  isVerifiedPurchase: z.boolean(), createdAt: z.string(), customerName: z.string(),
  images: z.array(z.object({ id, displayOrder: z.number().int(), media: media.nullable() })),
});
export const publicReviewResponseSchema = z.object({
  summary: z.object({
    total: count, average: z.number().min(0).max(5),
    distribution: z.array(z.object({ rating, count, percentage: z.number().min(0).max(100) })),
  }),
  reviews: z.array(publicReviewSchema),
  meta: z.object({ page: z.number().int().positive(), limit: z.number().int().positive(), total: count, pages: count }),
});
export const featuredPublicReviewSchema = publicReviewSchema.extend({
  product: z.object({ id, slug: catalogSlugSchema, thumbnail: media.nullable() }).nullable(),
  featuredAt: z.string().nullable(),
});
