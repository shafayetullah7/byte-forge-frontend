import { action } from "@solidjs/router";
import { inventoryApi } from "~/lib/api/endpoints/seller/inventory.api";

export const restockVariantAction = action(async (data: { productId: string; variantId: string; quantity: number; reference?: string; note?: string }) => {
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
    const apiError = error as { message?: string; statusCode?: number; validationErrors?: unknown };
    return {
      success: false as const,
      error: {
        message: apiError.message || "Failed to restock stock",
        statusCode: apiError.statusCode,
        validationErrors: apiError.validationErrors,
      },
    };
  }
}, "restock-variant-action");

export const adjustStockAction = action(async (data: { productId: string; variantId: string; quantityChange: number; reference?: string; note: string }) => {
  "use server";
  try {
    await inventoryApi.adjust(data.productId, {
      variantId: data.variantId,
      quantityChange: data.quantityChange,
      referenceType: data.reference || undefined,
      reason: data.note || undefined,
    });
    return { success: true as const };
  } catch (error) {
    const apiError = error as { message?: string; statusCode?: number; validationErrors?: unknown };
    return {
      success: false as const,
      error: {
        message: apiError.message || "Failed to adjust stock",
        statusCode: apiError.statusCode,
        validationErrors: apiError.validationErrors,
      },
    };
  }
}, "adjust-stock-action");

export const markDamagedAction = action(async (data: { productId: string; variantId: string; quantity: number; note?: string }) => {
  "use server";
  try {
    await inventoryApi.damaged(data.productId, {
      variantId: data.variantId,
      quantity: data.quantity,
      reason: data.note || undefined,
    });
    return { success: true as const };
  } catch (error) {
    const apiError = error as { message?: string; statusCode?: number; validationErrors?: unknown };
    return {
      success: false as const,
      error: {
        message: apiError.message || "Failed to mark stock as damaged",
        statusCode: apiError.statusCode,
        validationErrors: apiError.validationErrors,
      },
    };
  }
}, "mark-damaged-action");

