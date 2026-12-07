import { Show } from "solid-js";
import { useI18n } from "~/i18n";
import type { OrderDetail } from "~/lib/api/types/order.types";
import { formatFullDate } from "./utils";

export function OrderStatusBanner(props: { order: OrderDetail }) {
  const { t } = useI18n();
  const isCod = () => props.order.paymentMethodKey === "COD";

  const bannerKey = () => {
    switch (props.order.status) {
      case "PENDING_PAYMENT":
        return "awaitingSellerBanner";
      case "PROCESSING":
        return "orderAcceptedBanner";
      case "CONFIRMED":
        return "packedBanner";
      case "SHIPPED":
        return "shippedBanner";
      case "DELIVERED":
        return "deliveredBanner";
      case "COMPLETED":
        return "completedBanner";
      case "CANCELLED":
        return props.order.cancelledReason
          ? "cancelledBySeller"
          : "orderCancelled";
      case "EXPIRED":
        return "expiredBanner";
      default:
        return null;
    }
  };

  return (
    <Show when={bannerKey()}>
      <div class="rounded-xl border border-cream-200 dark:border-cream-800 bg-cream-50 dark:bg-cream-900/20 p-4 mb-4">
      <p class="text-sm text-cream-800 dark:text-cream-200">
        {t(`buyer.orders.details.${bannerKey()}`)}
      </p>
      <Show when={isCod() && (props.order.status === "SHIPPED" || props.order.status === "DELIVERED")}>
        <p class="text-sm font-medium text-cream-900 dark:text-cream-100 mt-2">
          {t("buyer.orders.details.codReadyReminder", { amount: props.order.total })}
        </p>
      </Show>
      <Show when={props.order.buyerDeliveryConfirmedAt}>
        {(date) => (
          <p class="text-xs text-forest-700 dark:text-forest-300 mt-2">
            {t("buyer.orders.details.deliveryConfirmedBy")} · {formatFullDate(date())}
          </p>
        )}
      </Show>
      </div>
    </Show>
  );
}

