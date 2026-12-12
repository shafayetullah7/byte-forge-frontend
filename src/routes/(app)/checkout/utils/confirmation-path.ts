import type { PaymentMethod, PlaceOrderGroup } from "~/lib/api/types/checkout.types";

export function buildOrderConfirmationPath(group: PlaceOrderGroup, method: PaymentMethod): string {
  const params = new URLSearchParams({
    order: group.orderNumbers[0] ?? "",
    method,
    groupId: group.orderGroupId,
  });
  return `/checkout/confirmation?${params.toString()}`;
}
