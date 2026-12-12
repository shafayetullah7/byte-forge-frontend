import {
  Component,
  Show,
  Loading,
  createMemo,
  createSignal,
} from "solid-js";
import { useAction, useParams, useSearchParams } from "@solidjs/router";
import { SafeErrorBoundary, InlineErrorFallback } from "~/components/errors";
import { ShipmentTrackingCard } from "~/components/orders";
import { ConfirmDialog } from "~/components/ui/ConfirmDialog";
import { toaster } from "~/components/ui/Toast";
import { isSubscriptionFulfillmentDisabledReason, showSubscriptionGateToast } from "~/lib/subscription/subscription-gate-ui";
import { PackageIcon } from "~/components/icons";
import { useI18n } from "~/i18n";
import { getSellerOrder, invalidateAllSellerOrderCaches } from "~/lib/api/endpoints/seller/orders.api";
import { getOrderStatusLabel } from "~/lib/orders/order-display.utils";
import { toEstimatedDeliveryTimestamp } from "~/lib/orders/seller-order-contract";
import { buildSellerOrdersListHref } from "~/lib/orders/seller-order.utils";
import type { SellerOrderActionDescriptor } from "~/lib/api/types/seller-orders.types";
import { OrderTimeline } from "~/routes/(protected)/app/(buyer)/orders/[id]/components/OrderTimeline";
import { buildTimelineFromHistory } from "~/routes/(protected)/app/(buyer)/orders/[id]/components/utils";
import {
  cancelSellerOrderAction,
  shipSellerOrderAction,
  updateSellerOrderStatusAction,
  type SellerOrderMutationResult,
} from "./actions";
import { SellerOrderActionBar } from "./components/SellerOrderActionBar";
import { SellerOrderCancelledBanner } from "./components/SellerOrderCancelledBanner";
import { SellerOrderHeader } from "./components/SellerOrderHeader";
import { SellerOrderItemsSection } from "./components/SellerOrderItemsSection";
import { SellerOrderPackingSlip } from "./components/SellerOrderPackingSlip";
import type { ShippingMethod } from "~/lib/api/types/seller-orders.types";
import { SellerOrderCancelPanel, SellerOrderShipPanel } from "./components/SellerOrderPanels";
import {
  SellerOrderAcceptRejectPanel,
  SellerOrderConfirmPaymentPanel,
} from "./components/SellerOrderAcceptRejectPanel";
import {
  SellerOrderCustomerCard,
  SellerOrderShippingCard,
  SellerOrderSummaryCard,
} from "./components/SellerOrderSidebarCards";

const SellerOrderDetailPage: Component = () => {
  const params = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const { t } = useI18n();

  const returnTo = () => {
    const value = searchParams.returnTo;
    return typeof value === "string" ? value : null;
  };

  const order = createMemo(() => getSellerOrder(params.orderId), { deferStream: true });

  const [shipCarrier, setShipCarrier] = createSignal("");
  const [shipTracking, setShipTracking] = createSignal("");
  const [shipEstimatedDelivery, setShipEstimatedDelivery] = createSignal("");
  const [shipMethod, setShipMethod] = createSignal<ShippingMethod>("COURIER");
  const [shipNotes, setShipNotes] = createSignal("");
  const [cancelReason, setCancelReason] = createSignal("");
  const [rejectReason, setRejectReason] = createSignal("");
  const [confirmAction, setConfirmAction] = createSignal<SellerOrderActionDescriptor | null>(
    null,
  );

  const [confirmationRevision, setConfirmationRevision] = createSignal<{ orderId: string; updatedAt: string } | null>(null);

  const updateStatusTrigger = useAction(updateSellerOrderStatusAction);
  const shipTrigger = useAction(shipSellerOrderAction);
  const cancelTrigger = useAction(cancelSellerOrderAction);

  const [isPending, setIsPending] = createSignal(false);

  const timelineEvents = createMemo(() => {
    const current = order();
    if (!current) return [];
    return buildTimelineFromHistory(current.statusHistory, (status) =>
      getOrderStatusLabel(status, t, current.paymentMethodKey),
    );
  });

  const handleMutationResult = (
    result: SellerOrderMutationResult | undefined,
    successMessage: string,
  ) => {
    if (!result) {
      toaster.error(t("seller.orders.actionFailed"));
      return;
    }
    if (result.success) {
      toaster.success(successMessage);
      setConfirmAction(null);
      setCancelReason("");
      setShipCarrier("");
      setShipTracking("");
      setShipEstimatedDelivery("");
      setShipNotes("");
      setShipMethod("COURIER");
      setRejectReason("");
      return;
    }
    if (result.stale) {
      setConfirmAction(null);
      toaster.warning(t("seller.orders.detailPage.staleConflict"));
      return;
    }
    if (result.error?.code === "SUBSCRIPTION_REQUIRED") {
      showSubscriptionGateToast(
        t("seller.subscription.errors.fulfillmentRequired"),
        t("seller.subscription.gate.viewSubscription"),
      );
      return;
    }
    toaster.error(result.error?.message ?? t("seller.orders.actionFailed"));
  };

  const runMutation = async (
    mutation: () => Promise<SellerOrderMutationResult | undefined>,
    successMessage: string,
  ) => {
    if (isPending()) return;
    setIsPending(true);
    try {
      const orderId = order()?.id;
      const result = await mutation();
      if (orderId && (result?.success || (result?.success === false && result.stale))) {
        await invalidateAllSellerOrderCaches(orderId);
      }
      handleMutationResult(result, successMessage);
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("seller.orders.actionFailed"));
    } finally {
      setIsPending(false);
    }
  };

  const runStatusAction = (action: SellerOrderActionDescriptor) => {
    if (isPending()) return;
    const current = order();
    const status = action.targetStatus;
    if (!current?.updatedAt || !status || current.isReadOnly) return;
    if (!current.availableActions.some(entry => entry.key === action.key && entry.endpoint === "status" && entry.targetStatus === status && !entry.disabled)) return;
    const expectedUpdatedAt = current.updatedAt;
    return runMutation(
      () => updateStatusTrigger({
        orderId: current.id,
        status,
        expectedUpdatedAt,
      }),
      t("seller.orders.toast.updated"),
    );
  };

  const runShip = () => {
    if (isPending()) return;
    const current = order();
    if (!current?.updatedAt || current.isReadOnly || !current.availableActions.some(action => action.key === "SHIP" && !action.disabled)) return;
    const input = {
      orderId: current.id,
      carrier: shipMethod() === "COURIER" ? shipCarrier().trim() || undefined : undefined,
      trackingNumber: shipMethod() === "COURIER" ? shipTracking().trim() || undefined : undefined,
      shippingMethod: shipMethod(),
      notes: shipNotes() || undefined,
      expectedUpdatedAt: current.updatedAt,
    };
    const deliveryDate = shipEstimatedDelivery();
    return runMutation(() => shipTrigger({ ...input, estimatedDelivery: toEstimatedDeliveryTimestamp(deliveryDate) }), t("seller.orders.toast.shipped"));
  };

  const runCancel = (reason?: string) => {
    if (isPending()) return;
    const current = order();
    const finalReason = (reason ?? cancelReason()).trim();
    if (!current?.updatedAt || !finalReason || current.isReadOnly || !current.availableActions.some(action => (action.key === "CANCEL" || action.key === "REJECT") && !action.disabled)) return;
    const input = {
      orderId: current.id,
      reason: finalReason,
      expectedUpdatedAt: current.updatedAt,
    };
    return runMutation(() => cancelTrigger(input), t("seller.orders.toast.cancelled"));
  };

  const handleAction = (action: SellerOrderActionDescriptor) => {
    if (isPending()) return;
    if (action.disabled) {
      if (isSubscriptionFulfillmentDisabledReason(action.disabledReason)) {
        showSubscriptionGateToast(t("seller.subscription.errors.fulfillmentRequired"), t("seller.subscription.gate.viewSubscription"));
      } else if (action.disabledReason) {
        toaster.error(action.disabledReason);
      }
      return;
    }

    if (action.key === "CANCEL" || action.key === "REJECT") {
      const reason = action.key === "REJECT" ? rejectReason() : cancelReason();
      if (!reason.trim()) {
        toaster.error(t("seller.orders.detailPage.cancelReasonRequired"));
        return;
      }
    }

    if (action.requiresConfirmation) {
      const current = order();
      if (!current?.updatedAt) return;
      setConfirmationRevision({ orderId: current.id, updatedAt: current.updatedAt });
      setConfirmAction(action);
      return;
    }

    if (action.key === "SHIP") {
      runShip();
      return;
    }

    if (action.key === "REJECT") {
      runCancel(rejectReason());
      return;
    }

    if (action.endpoint === "status") {
      runStatusAction(action);
    }
  };

  const confirmPendingAction = () => {
    if (isPending()) return;
    const action = confirmAction();
    if (!action) return;
    const current = order();
    const revision = confirmationRevision();
    if (!current || !revision || current.id !== revision.orderId || current.updatedAt !== revision.updatedAt ||
      current.isReadOnly || !current.availableActions.some(entry => entry.key === action.key && entry.endpoint === action.endpoint && entry.targetStatus === action.targetStatus && !entry.disabled)) {
      setConfirmAction(null);
      toaster.warning(t("seller.orders.detailPage.staleConflict"));
      return;
    }

    if (action.key === "CANCEL") {
      runCancel();
      return;
    }

    if (action.key === "REJECT") {
      runCancel(rejectReason());
      return;
    }

    runStatusAction(action);
  };

  const confirmDescription = createMemo(() => {
    const action = confirmAction();
    const current = order();
    if (!action || !current) return "";

    if (action.key === "CANCEL") {
      return t("seller.orders.detailPage.confirmCancel");
    }

    if (action.key === "REJECT") {
      return t("seller.orders.detailPage.confirmCancel");
    }

    if (action.key === "MARK_DELIVERED") {
      return t("seller.orders.detailPage.selfDeliveryConfirmDialog", {
        amount: current.total,
      });
    }

    if (action.key === "CONFIRM_PAYMENT") {
      return t("seller.orders.detailPage.confirmPaymentDialog", {
        amount: current.total,
        orderNumber: current.orderNumber,
      });
    }

    return t("seller.orders.detailPage.confirmAction");
  });

  return (
    <SafeErrorBoundary
      fallback={(error, reset) => (
        <InlineErrorFallback
          error={error}
          reset={reset}
          label={t("seller.orders.detailPage.title")}
        />
      )}
    >
      <Loading
        fallback={
          <div class="flex items-center justify-center py-12">
            <div class="animate-spin w-8 h-8 border-4 border-forest-600 border-t-transparent rounded-full" />
            <span class="ml-3 text-gray-500 dark:text-gray-400">
              {t("seller.orders.detailPage.loading")}
            </span>
          </div>
        }
      >
        <Show
          when={order()}
          fallback={
            <div class="mx-auto max-w-lg text-center py-16">
              <h1 class="text-xl font-bold text-gray-900 dark:text-white mb-2">
                {t("seller.orders.detailPage.notFound")}
              </h1>
              <p class="text-sm text-gray-500 dark:text-gray-400 mb-6">
                {t("seller.orders.detailPage.notFoundDescription")}
              </p>
              <a
                href={buildSellerOrdersListHref(returnTo())}
                class="inline-flex px-4 py-2 rounded-xl bg-forest-600 text-white text-sm font-semibold"
              >
                {t("seller.orders.detailPage.backToOrders")}
              </a>
            </div>
          }
        >
          {(currentOrder) => (
            <div class="mx-auto max-w-[1400px]">
              <SellerOrderHeader order={currentOrder()} returnTo={returnTo()} />

              <Show when={currentOrder().shop.status !== "ACTIVE"}>
                <div class="rounded-xl border border-cream-300 dark:border-cream-700 bg-cream-50 dark:bg-cream-900/20 px-4 py-3 text-sm text-cream-800 dark:text-cream-200 mb-6">
                  {t("seller.orders.shopNotActiveBanner")}
                </div>
              </Show>

              <SellerOrderCancelledBanner
                status={currentOrder().status}
                cancelledReason={currentOrder().cancelledReason}
                cancelledAt={currentOrder().cancelledAt}
              />

              <SellerOrderAcceptRejectPanel
                order={currentOrder()}
                pending={isPending()}
                rejectReason={rejectReason()}
                onRejectReasonChange={setRejectReason}
                onAccept={() => {
                  const acceptAction = currentOrder().availableActions.find(
                    (action) => action.key === "ACCEPT",
                  );
                  if (acceptAction) handleAction(acceptAction);
                }}
                onReject={() => {
                  const rejectAction = currentOrder().availableActions.find(
                    (action) => action.key === "REJECT",
                  );
                  if (rejectAction) handleAction(rejectAction);
                }}
              />

              <Show when={!currentOrder().isReadOnly}>
                <SellerOrderActionBar
                  actions={currentOrder().availableActions}
                  pending={isPending()}
                  onAction={handleAction}
                />
              </Show>

              <Show when={currentOrder().notes}>
                {(notes) => (
                  <div class="bg-cream-50 dark:bg-cream-900/20 border border-cream-200 dark:border-cream-800 rounded-xl p-4 mb-6">
                    <div class="flex items-start gap-3">
                      <PackageIcon class="w-4 h-4 text-cream-600 dark:text-cream-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p class="text-xs font-semibold uppercase text-cream-700 dark:text-cream-300 mb-1">
                          {t("seller.orders.detailPage.buyerNotes")}
                        </p>
                        <p class="text-sm text-cream-700 dark:text-cream-300">{notes()}</p>
                      </div>
                    </div>
                  </div>
                )}
              </Show>

              <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div class="lg:col-span-2 space-y-6">
                  <Show when={currentOrder().statusHistory.length > 0}>
                    <section class="bg-white dark:bg-forest-800 rounded-xl border border-gray-200 dark:border-forest-700 shadow-sm p-5">
                      <OrderTimeline
                        events={timelineEvents()}
                        currentStatus={currentOrder().status}
                      />
                    </section>
                  </Show>

                  <SellerOrderItemsSection items={currentOrder().items} />

                  <SellerOrderShipPanel
                    order={currentOrder()}
                    pending={isPending()}
                    shippingMethod={shipMethod()}
                    carrier={shipCarrier()}
                    trackingNumber={shipTracking()}
                    estimatedDelivery={shipEstimatedDelivery()}
                    shipNotes={shipNotes()}
                    onShippingMethodChange={setShipMethod}
                    onCarrierChange={setShipCarrier}
                    onTrackingChange={setShipTracking}
                    onEstimatedDeliveryChange={setShipEstimatedDelivery}
                    onShipNotesChange={setShipNotes}
                    onSubmit={runShip}
                  />

                  <SellerOrderConfirmPaymentPanel
                    order={currentOrder()}
                    pending={isPending()}
                    onConfirm={() => {
                      const paymentAction = currentOrder().availableActions.find(
                        (action) => action.key === "CONFIRM_PAYMENT",
                      );
                      if (paymentAction) handleAction(paymentAction);
                    }}
                  />

                  <SellerOrderCancelPanel
                    order={currentOrder()}
                    pending={isPending()}
                    reason={cancelReason()}
                    onReasonChange={setCancelReason}
                    onSubmit={() => {
                      const cancelAction = currentOrder().availableActions.find(
                        (action) => action.key === "CANCEL",
                      );
                      if (cancelAction) handleAction(cancelAction);
                    }}
                  />
                </div>

                <div class="lg:col-span-1 space-y-6">
                  <div class="sticky top-4 space-y-6">
                    <SellerOrderCustomerCard
                      customerName={currentOrder().customerName}
                      customerEmail={currentOrder().customerEmail}
                      customerPhone={currentOrder().customerPhone}
                    />
                    <SellerOrderShippingCard address={currentOrder().address} />
                    <SellerOrderSummaryCard
                      subtotal={currentOrder().subtotal}
                      shippingCost={currentOrder().shippingCost}
                      tax={currentOrder().tax}
                      total={currentOrder().total}
                    />
                    <Show when={currentOrder().shipment}>
                      {(shipment) => (
                        <ShipmentTrackingCard
                          shipment={{
                            id: shipment().id,
                            carrier: shipment().carrier,
                            trackingNumber: shipment().trackingNumber,
                            shippingMethod: shipment().shippingMethod,
                            status: shipment().status,
                            shippedAt: shipment().shippedAt,
                            deliveredAt: shipment().deliveredAt,
                            estimatedDelivery: shipment().estimatedDelivery,
                          }}
                        />
                      )}
                    </Show>
                  </div>
                </div>
              </div>

              <SellerOrderPackingSlip order={currentOrder()} />

              <ConfirmDialog
                isOpen={confirmAction() !== null}
                onClose={() => { if (!isPending()) setConfirmAction(null); }}
                onConfirm={confirmPendingAction}
                loading={isPending()}
                closeOnConfirm={false}
                title={t("seller.orders.detailPage.confirmTitle")}
                description={confirmDescription()}
                confirmLabel={t("seller.orders.detailPage.confirmButton")}
                cancelLabel={t("common.cancel")}
                variant={confirmAction()?.endpoint === "cancel" ? "danger" : "default"}
              />
            </div>
          )}
        </Show>
      </Loading>
    </SafeErrorBoundary>
  );
};

export default SellerOrderDetailPage;
