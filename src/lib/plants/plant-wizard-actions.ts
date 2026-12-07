import { action } from "@solidjs/router";
import { createPlant } from "~/lib/api/endpoints/seller/plants.api";
import { PRODUCT_STATUS, type CreatePlantRequest } from "~/lib/api/types/seller.types";
import { ApiError } from "~/lib/api/types";
import { readApiErrorCode } from "~/lib/api/read-api-error-code";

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
  const apiError = error instanceof ApiError ? error : undefined;
  const apiResponse = apiError?.response;
  return {
    message: apiResponse?.message ?? (error instanceof Error ? error.message : "Failed to save plant"),
    statusCode: apiError?.statusCode,
    code: readApiErrorCode(apiResponse),
    validationErrors:
      apiResponse?.error &&
      typeof apiResponse.error === "object" &&
      "validationErrors" in apiResponse.error
        ? apiResponse.error.validationErrors
        : apiResponse?.validationErrors,
  };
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
