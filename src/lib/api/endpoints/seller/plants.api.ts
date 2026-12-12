import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { refreshQueryKeys } from "../../refresh-query-keys";
import { publicCatalogKeys } from "~/lib/plants/public-catalog-cache";
import { getProducts, getProductById, getProductSummary, getProductOverview } from "./products.api";
import { createPlantRequestSchema, updatePlantRequestSchema, plantStatusRequestSchema, validatePlantRequest } from "~/lib/plants/plant-contract";
import type {
  PlantListResponse,
  PlantFilter,
  CreatePlantRequest,
  UpdatePlantRequest,
  CreatePlantResponse,
  PlantDetail,
  PlantStatus,
} from "../../types/seller.types";
import type {
  PlantAiDraftRequest,
  PlantAiDraftResponse,
  PlantAiDraftStatus,
} from "../../types/plant-ai.types";

/**
 * Get all plants (paginated, with filtering)
 * Returns full response with data array and pagination meta
 */
export const getPlants = query(
  async (filter?: PlantFilter) => {
    "use server";
    const params: Record<string, string | number | boolean | undefined> = {};

    if (filter) {
      if (filter.page !== undefined) params.page = filter.page;
      if (filter.limit !== undefined) params.limit = filter.limit;
      if (filter.search !== undefined) params.search = filter.search;
      if (filter.status !== undefined) params.status = filter.status;
      if (filter.categoryId !== undefined) params.categoryId = filter.categoryId;
      if (filter.sortBy !== undefined) params.sortBy = filter.sortBy;
      if (filter.sortOrder !== undefined) params.sortOrder = filter.sortOrder;
      if (filter.tagIds && filter.tagIds.length > 0) {
        params.tagIds = filter.tagIds.join(",");
      }
    }

    return fetcher<PlantListResponse>("/api/v1/user/seller/plants", {
      params,
      unwrapData: false,
    });
  },
  "seller-plants"
);

/**
 * Get plant by ID (full detail with translations, plant details, care instructions, variants)
 */
export const getPlantById = query(
  async (id: string) => {
    "use server";
    return fetcher<PlantDetail>(`/api/v1/user/seller/plants/${id}`);
  },
  "seller-plant-detail"
);

/**
 * Whether plant AI draft generation is enabled (for wizard UI gating).
 */
export const getPlantAiDraftStatus = query(
  async () => {
    "use server";
    return fetcher<PlantAiDraftStatus>(
      "/api/v1/user/seller/plants/ai-draft/status",
    );
  },
  "plant-ai-draft-status",
);

/**
 * Generate a bilingual plant listing draft (does not persist).
 */
export const generatePlantDraft = async (
  data: PlantAiDraftRequest,
): Promise<PlantAiDraftResponse> => {
  return fetcher<PlantAiDraftResponse>(
    "/api/v1/user/seller/plants/ai-draft",
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
};

/**
 * Invalidate/revalidate a specific plant's cached data
 */
export const invalidatePlant = (id: string) =>
  revalidate(getPlantById.keyFor(id));

export const invalidatePlants = () =>
  revalidate(getPlants.key);

/** Refresh client projections without turning a committed mutation into a failed write. */
export const invalidateAllPlantCaches = (id: string) => refreshQueryKeys([
  getPlants.key, getPlantById.keyFor(id), getProducts.key,
  getProductById.keyFor(id), getProductSummary.keyFor(id), getProductOverview.keyFor(id),
  ...publicCatalogKeys(),
]);

/**
 * Create a new plant
 */
export const createPlant = async (data: CreatePlantRequest): Promise<CreatePlantResponse> => {
  return fetcher<CreatePlantResponse>("/api/v1/user/seller/plants", {
    method: "POST",
    body: JSON.stringify(validatePlantRequest(createPlantRequestSchema, data)),
  });
};

/**
 * Update plant catalog (full body or status-only)
 */
export const updatePlant = async (
  id: string,
  data: UpdatePlantRequest | { status: PlantStatus },
): Promise<PlantDetail> => {
  return fetcher<PlantDetail>(`/api/v1/user/seller/plants/${id}`, {
    method: "PATCH",
    body: JSON.stringify("variants" in data
      ? validatePlantRequest(updatePlantRequestSchema, data)
      : validatePlantRequest(plantStatusRequestSchema, data)),
  });
};

export const updatePlantStatus = async (
  id: string,
  status: PlantStatus,
): Promise<PlantDetail> => updatePlant(id, { status });

/**
 * Delete a plant (soft-delete to ARCHIVED)
 */
export const deletePlant = async (id: string): Promise<void> => {
  return fetcher(`/api/v1/user/seller/plants/${id}`, {
    method: "DELETE",
    responseType: "void",
  });
};

/**
 * Plant/Product API endpoints
 */
export const plantsApi = {
  getAll: getPlants,
  getById: getPlantById,
  getAiDraftStatus: getPlantAiDraftStatus,
  generateDraft: generatePlantDraft,
  create: createPlant,
  update: updatePlant,
  updateStatus: updatePlantStatus,
  delete: deletePlant,
};
