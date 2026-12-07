import { action } from "@solidjs/router";
import {
  cancelSellerOrder,
  shipSellerOrder,
  updateSellerOrderStatus,
} from "~/lib/api/endpoints/seller/orders.api";
import type {
  CancelSellerOrderRequest,
  ShipSellerOrderRequest,
  UpdateSellerOrderStatusRequest,
} from "~/lib/api/types/seller-orders.types";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type SellerOrderMutationResult =
  | { success: true }
  | {
      success: false;
      stale?: boolean;
      error: { statusCode?: number; message: string; code?: string };
    };

async function runSellerOrderMutation(
  mutation: () => Promise<unknown>,
): Promise<SellerOrderMutationResult> {
  try {
    await mutation();
    return { success: true };
  } catch (error) {
    const apiError = normalizeApiError(error, "Order operation failed");
    if (apiError.statusCode === 409) {
      invalidateAllSellerOrderCaches(orderId);
      return {
        success: false,
        stale: true,
        error: {
          statusCode: 409,
          message: apiError.message,
          code: apiError.code,
        },
      };
    }

    return {
      success: false,
      error: {
        statusCode: apiError.statusCode,
        message: apiError.message,
        code: apiError.code,
      },
    };
  }
}

export interface SellerOrderStatusActionData extends UpdateSellerOrderStatusRequest {
  orderId: string;
}

export interface SellerOrderShipActionData extends ShipSellerOrderRequest {
  orderId: string;
}

export interface SellerOrderCancelActionData extends CancelSellerOrderRequest {
  orderId: string;
}

export const updateSellerOrderStatusAction = action(
  async (input: SellerOrderStatusActionData) => {
    "use server";
    const { orderId, ...body } = input;
    return runSellerOrderMutation(() => updateSellerOrderStatus(orderId, body));
  },
  "seller-update-order-status",
);

export const shipSellerOrderAction = action(
  async (input: SellerOrderShipActionData) => {
    "use server";
    const { orderId, ...body } = input;
    return runSellerOrderMutation(() => shipSellerOrder(orderId, body));
  },
  "seller-ship-order",
);

export const cancelSellerOrderAction = action(
  async (input: SellerOrderCancelActionData) => {
    "use server";
    const { orderId, ...body } = input;
    return runSellerOrderMutation(() => cancelSellerOrder(orderId, body));
  },
  "seller-cancel-order",
);
