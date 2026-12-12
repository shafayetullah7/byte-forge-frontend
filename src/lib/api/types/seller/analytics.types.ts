import { z } from "zod";

const count = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const analyticsRevenueSchema = z.string().regex(/^\d+\.\d{2}$/);
export const sellerAnalyticsOverviewSchema = z.object({
  ordersLast30Days: z.object({
    count,
    revenue: analyticsRevenueSchema,
  }),
  topProducts: z.array(z.object({
    productId: z.string().uuid(),
    name: z.string(),
    slug: z.string().nullable(),
    unitsSold: count,
    revenue: analyticsRevenueSchema,
    thumbnail: z.object({ id: z.string().uuid(), url: z.string() }).nullable(),
  })).max(5),
  followerCount: count,
  publishedCampaignsCount: count,
  publishedArticlesCount: count,
});
export type SellerAnalyticsOverview = z.infer<typeof sellerAnalyticsOverviewSchema>;
