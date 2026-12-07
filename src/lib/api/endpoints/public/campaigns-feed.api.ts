import { fetcher } from "../../api-client";
import { validateCatalogRequest } from "~/lib/plants/public-catalog-contract";
import { campaignFeedFilterSchema } from "~/lib/public-shops/storefront-contract";
import type {
  ApiPaginatedEnvelope,
  ApiPublicCampaignFeedItem,
} from "../../types/public/shops.api.types";

export type PublicCampaignsFeedFilter = {
  page?: number;
  limit?: number;
};

/**
 * Cross-shop approved campaign feed (BL-01).
 * Public endpoint — no authentication required.
 */
export async function getPublicCampaignsFeed(filter?: PublicCampaignsFeedFilter) {
  const params = validateCatalogRequest(campaignFeedFilterSchema, filter ?? {});

  return fetcher<ApiPaginatedEnvelope<ApiPublicCampaignFeedItem>>("/api/v1/campaigns/feed", {
    params: Object.keys(params).length > 0 ? params : undefined,
    unwrapData: false,
  });
}
