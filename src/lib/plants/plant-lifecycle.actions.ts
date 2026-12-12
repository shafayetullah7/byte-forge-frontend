import { formAction } from "@solidjs/router";
import {
  deletePlant,
  updatePlantStatus,
} from "~/lib/api/endpoints/seller/plants.api";
import type { PlantStatus } from "~/lib/api/types/seller.types";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type PlantLifecycleResult =
  | { success: true }
  | { success: false; error: { message: string; statusCode?: number; code?: string } };

export const updatePlantStatusAction = formAction(
  async (input: { plantId: string; status: PlantStatus }): Promise<PlantLifecycleResult> => {
    "use server";
    try {
      await updatePlantStatus(input.plantId, input.status);
      return { success: true };
    } catch (error) {
      const { statusCode, message, code } = normalizeApiError(error, "Plant operation failed");
      return { success: false, error: { statusCode, message, code } };
    }
  },
  "update-plant-status",
);

export const deletePlantAction = formAction(
  async (input: { plantId: string }): Promise<PlantLifecycleResult> => {
    "use server";
    try {
      await deletePlant(input.plantId);
      return { success: true };
    } catch (error) {
      const { statusCode, message, code } = normalizeApiError(error, "Plant operation failed");
      return { success: false, error: { statusCode, message, code } };
    }
  },
  "delete-plant",
);
