import { query } from "@solidjs/router";
import { z } from "zod";
import { fetcher } from "../../api-client";
import { parsePublicResponse } from "../../public-reference-contract";
import { catalogSlugSchema, validateCatalogRequest } from "~/lib/plants/public-catalog-contract";
import { publicReviewFilterSchema, publicReviewResponseSchema, publicReviewIdSchema, featuredReviewLimitSchema, featuredPublicReviewSchema, type PublicReviewFilter } from "~/lib/reviews/public-review-contract";

export const getPublicPlantReviews = query(
  async (slug: string, filter?: PublicReviewFilter) => {
    "use server";
    const data = await fetcher<unknown>(`/api/v1/reviews/plants/${validateCatalogRequest(catalogSlugSchema, slug)}`, {
      params: validateCatalogRequest(publicReviewFilterSchema, filter ?? {}),
    });
    return parsePublicResponse(publicReviewResponseSchema, data, "plant reviews");
  },
  "public-plant-reviews"
);

export const getPublicProductReviews = query(
  async (productId: string, filter?: PublicReviewFilter) => {
    "use server";
    const data = await fetcher<unknown>(`/api/v1/reviews/products/${validateCatalogRequest(publicReviewIdSchema, productId)}`, {
      params: validateCatalogRequest(publicReviewFilterSchema, filter ?? {}),
    });
    return parsePublicResponse(publicReviewResponseSchema, data, "product reviews");
  },
  "public-product-reviews"
);

export const getFeaturedPublicReviews = query(
  async (limit = 6) => {
    "use server";
    const data = await fetcher<unknown>("/api/v1/reviews/featured", {
      params: { limit: validateCatalogRequest(featuredReviewLimitSchema, limit) },
    });
    return parsePublicResponse(z.array(featuredPublicReviewSchema), data, "featured reviews");
  },
  "public-featured-reviews"
);
