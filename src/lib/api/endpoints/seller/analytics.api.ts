import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { ApiError } from "../../types";
import { sellerAnalyticsOverviewSchema, type SellerAnalyticsOverview } from "../../types/seller/analytics.types";

type SuccessEnvelope<T> = { success: boolean; message: string; data: T };

export const getSellerAnalyticsOverview = query(
  async (): Promise<SellerAnalyticsOverview> => {
    "use server";
    const response = await fetcher<SuccessEnvelope<unknown>>(
      "/api/v1/user/seller/analytics/overview",
      { unwrapData: false },
    );
    const parsed = sellerAnalyticsOverviewSchema.safeParse(response.data);
    if (!parsed.success) throw new ApiError("Invalid seller analytics response", 502);
    return parsed.data;
  },
  "seller-analytics-overview",
);

export const invalidateSellerAnalytics = () =>
  revalidate(getSellerAnalyticsOverview.key);
