import { normalizeApiError } from "~/lib/api/normalize-api-error";
import { formAction } from "@solidjs/router";
import { updatePlant, invalidateAllPlantCaches } from "~/lib/api/endpoints/seller/plants.api";
import { invalidateInventory } from "~/lib/api/endpoints/seller/inventory.api";
import type { PlantFormState } from "~/lib/types/plant-form";
import { toUpdatePlantDto } from "~/lib/types/plant-form";
import {
  type PlantSectionId,
  sectionTouchesVariants,
} from "./plant-section-edit";

export interface SavePlantSectionPayload {
  plantId: string;
  sectionId: PlantSectionId;
  form: PlantFormState;
}

export const savePlantSectionAction = formAction(async (payload: SavePlantSectionPayload) => {
  "use server";
  try {
    await updatePlant(payload.plantId, toUpdatePlantDto(payload.form, payload.sectionId === "careGuide"));
    return { success: true as const, id: payload.plantId };
  } catch (error: unknown) {
    const { message, statusCode, validationErrors, code } = normalizeApiError(error, "Failed to save section");
    return { success: false as const, error: { message, statusCode, validationErrors, code } };
  }
}, "save-plant-section-action");

export function invalidateAfterSectionSave(plantId: string, sectionId: PlantSectionId) {
  return Promise.allSettled([
    invalidateAllPlantCaches(plantId),
    ...(sectionTouchesVariants(sectionId) ? [invalidateInventory(plantId)] : []),
  ]);
}
