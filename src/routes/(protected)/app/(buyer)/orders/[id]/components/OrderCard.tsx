import { Show, createMemo, createSignal } from "solid-js";
import { revalidate, useAction } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { OrderStatusBadge, ShipmentTrackingCard } from "~/components/orders";
import { getOrderStatusLabel } from "~/lib/orders/order-display.utils";
import type { OrderDetail, OrderItemDetail } from "~/lib/api/types/order.types";
import { toaster } from "~/components/ui/Toast";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import Button from "~/components/ui/Button";
import { Input, Select, Textarea } from "~/components/ui";
import { PackageIcon, XCircleIcon, CheckCircleIcon } from "~/components/icons";
import { OrderTimeline, OrderItemsSection, OrderSummaryWithPayment, ShopInfoCard, ShippingAddressCompact, formatFullDate, buildTimelineFromHistory } from "./index";
import { cancelOrderAction, confirmDeliveryAction, submitReviewAction } from "../actions";
import { OrderStatusBanner } from "./OrderStatusBanner";
import { getOrderGroup, getOrders, getOrdersStats } from "~/lib/api/endpoints/buyer/orders.api";
import { invalidateReviewEligibility } from "~/lib/api/endpoints/buyer/reviews.api";
import { createReviewSchema } from "~/lib/reviews/review-contract";
import { createMutationGate } from "~/lib/hooks/createMutationGate";

export function OrderCard(props: { order: OrderDetail; groupId: string }) {
  const { t } = useI18n();
  const [isCancelModalOpen, setIsCancelModalOpen] = createSignal(false);
  const [isConfirmReceiptOpen, setIsConfirmReceiptOpen] = createSignal(false);
  const [reviewItem, setReviewItem] = createSignal<OrderItemDetail | null>(null);
  const reviewDescription = () => {
    const item = reviewItem();
    return item
      ? `Share your experience with ${item.productName}. Reviews are published after moderation.`
      : "Share your experience with this product.";
  };
  const [cancelReason, setCancelReason] = createSignal("");
  const [reviewRating, setReviewRating] = createSignal(5);
  const [reviewTitle, setReviewTitle] = createSignal("");
  const [reviewComment, setReviewComment] = createSignal("");

  const canCancel = () => props.order.status === "PENDING_PAYMENT" || props.order.status === "PROCESSING";
  const canConfirmReceipt = () => props.order.status === "SHIPPED";
  const isCancelled = () => props.order.status === "CANCELLED" || props.order.status === "EXPIRED";
  const isCod = () => props.order.paymentMethodKey === "COD";

  const timelineEvents = createMemo(() =>
    buildTimelineFromHistory(props.order.statusHistory, (status) =>
      getOrderStatusLabel(status, t, props.order.paymentMethodKey),
    ),
  );

  const cancelTrigger = useAction(cancelOrderAction);
  const confirmDeliveryTrigger = useAction(confirmDeliveryAction);
  const submitReviewTrigger = useAction(submitReviewAction);
  const mutation = createMutationGate<"cancel" | "confirm" | "review">();
  const isCancelling = () => mutation.pending() === "cancel";
  const isConfirming = () => mutation.pending() === "confirm";
  const isReviewing = () => mutation.pending() === "review";

  const refreshOrders = (groupId: string) => Promise.allSettled([
    getOrderGroup.keyFor(groupId), getOrders.key, getOrdersStats.key,
  ].map(key => Promise.resolve().then(() => revalidate(key))));

  const resetReviewForm = () => {
    setReviewItem(null);
    setReviewRating(5);
    setReviewTitle("");
    setReviewComment("");
  };

  const executeCancel = async () => {
    if (!canCancel() || !mutation.tryStart("cancel")) return;
    try {
      const result = await cancelTrigger({
        orderId: props.order.id,
        groupId: props.groupId,
        reason: cancelReason().trim() || undefined,
      });
      if (result?.success === true) {
        await refreshOrders(props.groupId);
        toaster.success(t("buyer.orders.details.cancelSuccess"));
        setCancelReason("");
        setIsCancelModalOpen(false);
      } else if (result?.success === false) {
        toaster.error(result.error?.message || t("buyer.orders.details.cancelFailed"));
      }
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("buyer.orders.details.cancelFailed"));
    } finally {
      mutation.finish();
    }
  };

  const executeConfirmReceipt = async () => {
    if (!canConfirmReceipt() || !mutation.tryStart("confirm")) return;
    try {
      const result = await confirmDeliveryTrigger({
        orderId: props.order.id,
        groupId: props.groupId,
      });
      if (result?.success === true) {
        await refreshOrders(props.groupId);
        toaster.success(t("buyer.orders.details.confirmReceiptSuccess"));
        setIsConfirmReceiptOpen(false);
      } else if (result?.success === false) {
        toaster.error(result.error?.message || t("buyer.orders.details.confirmReceiptFailed"));
      }
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("buyer.orders.details.confirmReceiptFailed"));
    } finally {
      mutation.finish();
    }
  };

  const executeSubmitReview = async () => {
    const selected = reviewItem();
    const item = props.order.items.find(entry => entry.id === selected?.id);
    if (!item?.canReview || mutation.pending() !== null) return;
    const parsed = createReviewSchema.safeParse({
      orderItemId: item.id, rating: reviewRating(),
      title: reviewTitle().trim() || undefined, comment: reviewComment().trim() || undefined,
    });
    if (!parsed.success) {
      toaster.error(parsed.error.issues[0]?.message ?? "Invalid review");
      return;
    }
    const groupId = props.groupId;
    if (!mutation.tryStart("review")) return;
    try {
      const result = await submitReviewTrigger({
        groupId,
        orderItemId: item.id,
        rating: parsed.data.rating,
        title: parsed.data.title ?? undefined,
        comment: parsed.data.comment ?? undefined,
      });
      if (result?.success === true) {
        await Promise.allSettled([refreshOrders(groupId), Promise.resolve().then(() => invalidateReviewEligibility(item.id))]);
        toaster.success("Review submitted for moderation");
        resetReviewForm();
      } else if (result?.success === false) {
        toaster.error(result.error?.message || "Failed to submit review");
      }
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : "Failed to submit review");
    } finally {
      mutation.finish();
    }
  };

  return (
    <div class="space-y-5">
      <div class="flex items-center gap-3 flex-wrap">
        <h2 class="text-xl font-bold text-gray-900 dark:text-white">
          {props.order.orderNumber}
        </h2>
        <OrderStatusBadge status={props.order.status} paymentMethodKey={props.order.paymentMethodKey} />
      </div>

      <OrderStatusBanner order={props.order} />

      <Show when={isCod() && props.order.status !== "COMPLETED" && props.order.status !== "CANCELLED" && props.order.status !== "EXPIRED"}>
        <div class="rounded-xl border border-forest-200 dark:border-forest-700 bg-forest-50 dark:bg-forest-900/20 px-4 py-3 text-sm text-forest-800 dark:text-forest-200">
          {t("buyer.orders.details.payOnDeliveryAmount", { amount: props.order.total })}
        </div>
      </Show>

      <Show when={props.order.notes}>
        {(notes) => (
          <div class="bg-cream-50 dark:bg-cream-900/20 border border-cream-200 dark:border-cream-800 rounded-xl p-4">
            <div class="flex items-start gap-3">
              <PackageIcon class="w-4 h-4 text-cream-600 dark:text-cream-400 flex-shrink-0 mt-0.5" />
              <p class="text-sm text-cream-700 dark:text-cream-300">
                {notes()}
              </p>
            </div>
          </div>
        )}
      </Show>

      <Show when={isCancelled()}>
        <div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <div class="flex items-start gap-3">
            <XCircleIcon class="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p class="text-sm font-semibold text-red-800 dark:text-red-300">
                {t("buyer.orders.details.orderCancelled")}
              </p>
              <Show when={props.order.cancelledReason}>
                {(reason) => (
                  <p class="text-sm text-red-600 dark:text-red-400 mt-1">
                    {reason()}
                  </p>
                )}
              </Show>
              <Show when={props.order.cancelledAt}>
                {(date) => (
                  <p class="text-xs text-red-500 dark:text-red-400 mt-1">
                    {t("buyer.orders.details.cancelledOn")} {formatFullDate(date())}
                  </p>
                )}
              </Show>
            </div>
          </div>
        </div>
      </Show>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div class="lg:col-span-2 space-y-6">
          <OrderItemsSection
            items={props.order.items}
            onReview={(item) => { if (mutation.pending() === null && item.canReview) { resetReviewForm(); setReviewItem(item); } }}
          />
          <Show when={props.order.shipment}>
            {(shipment) => <ShipmentTrackingCard shipment={shipment()} />}
          </Show>
          <OrderTimeline events={timelineEvents()} currentStatus={props.order.status} />
        </div>

        <div class="lg:col-span-1">
          <div class="sticky top-4 space-y-6">
            <OrderSummaryWithPayment
              subtotal={props.order.subtotal}
              shippingCost={props.order.shippingCost}
              tax={props.order.tax}
              total={props.order.total}
              paymentMethod={props.order.paymentMethod}
              paymentMethodId={props.order.paymentMethodId}
              paymentMethodKey={props.order.paymentMethodKey}
              paymentMethodDisplayName={props.order.paymentMethodDisplayName}
              paymentMethodLogoUrl={props.order.paymentMethodLogoUrl}
              paymentStatus={props.order.paymentStatus}
            />

            <ShopInfoCard shopName={props.order.shopName} shopLogo={props.order.shopLogo} shopId={props.order.shopId} />

            <Show when={props.order.address}>
              {(addr) => <ShippingAddressCompact address={addr()} />}
            </Show>

            <div class="space-y-2.5">
              <Show when={canConfirmReceipt()}>
                <Button
                  variant="primary"
                  class="w-full"
                  loading={isConfirming()}
                  disabled={mutation.pending() !== null}
                  onClick={() => setIsConfirmReceiptOpen(true)}
                >
                  <CheckCircleIcon class="w-4 h-4" />
                  {t("buyer.orders.details.confirmReceiptButton")}
                </Button>
              </Show>

              <Show when={canCancel()}>
                <button
                  onClick={() => setIsCancelModalOpen(true)}
                  disabled={mutation.pending() !== null}
                  class="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-semibold text-sm transition-colors shadow-sm"
                >
                  <XCircleIcon class="w-4 h-4" />
                  {isCancelling() ? t("buyer.orders.details.cancelling") : t("buyer.orders.details.cancelOrder")}
                </button>
              </Show>

              <Show when={props.order.status === "COMPLETED"}>
                <a
                  href="/app/products"
                  class="block w-full text-center px-4 py-2.5 bg-forest-600 hover:bg-forest-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-sm"
                >
                  {t("buyer.orders.details.orderAgain")}
                </a>
              </Show>

              <a
                href="/app/products"
                class="block w-full text-center px-4 py-2.5 border border-gray-200 dark:border-forest-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-forest-700 rounded-xl font-semibold text-sm transition-colors"
              >
                {t("buyer.orders.details.continueShopping")}
              </a>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isCancelModalOpen()}
        onClose={() => { if (!isCancelling()) setIsCancelModalOpen(false); }}
        onConfirm={executeCancel}
        loading={isCancelling()}
        closeOnConfirm={false}
        title={t("buyer.orders.details.cancelOrder")}
        description={t("buyer.orders.details.confirmCancel")}
        confirmLabel={t("buyer.orders.details.cancelOrder")}
        cancelLabel={t("common.cancel")}
        variant="danger"
      >
        <div class="w-full mb-4 text-left">
          <Textarea
            size="sm"
            label={t("buyer.orders.details.cancelReasonLabel")}
            value={cancelReason()}
            onInput={(e) => setCancelReason(e.currentTarget.value)}
            placeholder={t("buyer.orders.details.cancelReasonPlaceholder")}
            class="min-h-20"
            rows={3}
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={isConfirmReceiptOpen()}
        onClose={() => { if (!isConfirming()) setIsConfirmReceiptOpen(false); }}
        onConfirm={executeConfirmReceipt}
        loading={isConfirming()}
        closeOnConfirm={false}
        title={t("buyer.orders.details.confirmReceiptDialogTitle")}
        description={t("buyer.orders.details.confirmReceiptDialogBody", {
          shopName: props.order.shopName,
        })}
        confirmLabel={t("buyer.orders.details.confirmReceiptButton")}
        cancelLabel={t("common.cancel")}
      />

      <ConfirmDialog
        isOpen={reviewItem() !== null}
        onClose={() => { if (!isReviewing()) resetReviewForm(); }}
        onConfirm={executeSubmitReview}
        loading={isReviewing()}
        closeOnConfirm={false}
        title="Write a review"
        description={reviewDescription()}
        confirmLabel="Submit review"
        cancelLabel={t("common.cancel")}
      >
        <div class="w-full mb-4 space-y-3 text-left">
          <Select
            size="sm"
            label="Rating"
            value={String(reviewRating())}
            onChange={(e) => setReviewRating(Number(e.currentTarget.value))}
            options={[5, 4, 3, 2, 1].map((rating) => ({
              value: String(rating),
              label: `${rating} stars`,
            }))}
          />
          <Input
            size="sm"
            label="Title"
            value={reviewTitle()}
            onInput={(e) => setReviewTitle(e.currentTarget.value)}
            maxLength={255}
            placeholder="Healthy plant and good packaging"
          />
          <Textarea
            size="sm"
            label="Comment"
            value={reviewComment()}
            onInput={(e) => setReviewComment(e.currentTarget.value)}
            maxLength={3000}
            class="min-h-24"
            rows={4}
            placeholder="Tell other buyers about product quality, packaging, and delivery."
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}

