import { action } from "@solidjs/router";
import { createPlant } from "~/lib/api/endpoints/seller/plants.api";
import { PRODUCT_STATUS, type CreatePlantRequest } from "~/lib/api/types/seller.types";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export interface SavePlantActionData {
  dto: Record<string, unknown>;
  saveAsDraft: boolean;
}

export function buildPlantSubmissionDto(data: SavePlantActionData): CreatePlantRequest {
  return {
    ...data.dto,
    status: data.saveAsDraft ? PRODUCT_STATUS.DRAFT : PRODUCT_STATUS.ACTIVE,
  } as unknown as CreatePlantRequest;
}

export function normalizePlantSubmissionError(error: unknown) {
  return normalizeApiError(error, "Failed to save plant");
}

export const savePlantAction = action(async (data: SavePlantActionData) => {
  "use server";
  try {
    const created = await createPlant(buildPlantSubmissionDto(data));
    return { success: true as const, id: created.id };
  } catch (error: unknown) {
    return { success: false as const, error: normalizePlantSubmissionError(error) };
  }
}, "save-plant-action");
