import { query } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { catalogQueryParams, catalogSlugSchema, validateCatalogRequest } from "~/lib/plants/public-catalog-contract";
import type {
  PublicPlantDetail,
  PublicPlantListResponse,
  PublicPlantFilter,
} from "../../types/public/plants.types";

/**
 * Get all active plants (paginated, with filtering)
 * Public endpoint - no authentication required
 * Returns full response with data array and pagination meta
 */
export const getPublicPlants = query(
  async (filter?: PublicPlantFilter) => {
    "use server";
    const params = catalogQueryParams(filter ?? {});

    return fetcher<PublicPlantListResponse>("/api/v1/plants", {
      params,
      unwrapData: false,
    });
  },
  "public-plants"
);

/**
 * Get plant by slug (full detail with variants, care instructions, media, shop, SEO)
 * Public endpoint - no authentication required
 */
export const getPublicPlantBySlug = query(
  async (slug: string) => {
    "use server";
    return fetcher<PublicPlantDetail>(`/api/v1/plants/${validateCatalogRequest(catalogSlugSchema, slug)}`);
  },
  "public-plant-by-slug"
);

/**
 * Plant API endpoints (public)
 */
export const publicPlantsApi = {
  getAll: getPublicPlants,
  getBySlug: getPublicPlantBySlug,
};
