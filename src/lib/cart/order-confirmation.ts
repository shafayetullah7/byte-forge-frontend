import { ApiError } from "~/lib/api/types";
import type { OrderGroupDetailResponse, OrderDetail } from "~/lib/api/types/order.types";

export function readConfirmationGroupId(value: string | string[] | undefined): string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : "";
}

/** The authenticated buyer order endpoint, not the URL, proves the order exists. */
export function verifiedConfirmationOrder(response: OrderGroupDetailResponse, groupId: string): OrderDetail {
  const order = response.data?.orders?.[0];
  if (response.success !== true || response.data?.id !== groupId || !order?.orderNumber) {
    throw new ApiError("Invalid order confirmation response", 502);
  }
  return order;
}
