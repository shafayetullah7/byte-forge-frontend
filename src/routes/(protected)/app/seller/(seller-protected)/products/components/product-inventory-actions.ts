import { normalizeApiError } from "~/lib/api/normalize-api-error";
import { formAction } from "@solidjs/router";
import { inventoryApi } from "~/lib/api/endpoints/seller/inventory.api";

export const restockVariantAction = formAction(async (data: { productId: string; variantId: string; quantity: number; reference?: string; note?: string }) => {
  "use server";
  try {
    await inventoryApi.restock(data.productId, {
      variantId: data.variantId,
      quantity: data.quantity,
      referenceType: data.reference || undefined,
      reason: data.note || undefined,
    });
    return { success: true as const };
  } catch (error) {
    const { message, statusCode, validationErrors } = normalizeApiError(error, "Failed to restock stock");
    return { success: false as const, error: { message, statusCode, validationErrors } };
  }
}, "restock-variant-action");

export const adjustStockAction = formAction(async (data: { productId: string; variantId: string; quantityChange: number; reference?: string; note: string }) => {
  "use server";
  try {
    await inventoryApi.adjust(data.productId, {
      variantId: data.variantId,
      quantityChange: data.quantityChange,
      referenceType: data.reference || undefined,
      reason: data.note.trim(),
    });
    return { success: true as const };
  } catch (error) {
    const { message, statusCode, validationErrors } = normalizeApiError(error, "Failed to adjust stock");
    return { success: false as const, error: { message, statusCode, validationErrors } };
  }
}, "adjust-stock-action");

export const markDamagedAction = formAction(async (data: { productId: string; variantId: string; quantity: number; note?: string }) => {
  "use server";
  try {
    await inventoryApi.damaged(data.productId, {
      variantId: data.variantId,
      quantity: data.quantity,
      reason: data.note || undefined,
    });
    return { success: true as const };
  } catch (error) {
    const { message, statusCode, validationErrors } = normalizeApiError(error, "Failed to mark stock as damaged");
    return { success: false as const, error: { message, statusCode, validationErrors } };
  }
}, "mark-damaged-action");

