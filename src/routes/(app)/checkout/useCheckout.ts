import { createSignal, createMemo, createEffect, isPending } from "solid-js";
import { useNavigate, useAction, useLocation } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { useSession, goToLoginFromLocation } from "~/lib/auth";
import { getCart } from "~/lib/api/endpoints/buyer/cart.api";
import { getAddresses } from "~/lib/api/endpoints/buyer/address.api";
import { calculatePriceBreakdown } from "~/lib/api/endpoints/buyer/checkout.api";
import { placeOrderAction } from "./actions";
import { getActivePaymentMethods } from "~/lib/api/endpoints/public/payment-methods.api";
import type { Address } from "~/lib/api/types/address.types";
import {
  MAX_ORDER_NOTES_LENGTH,
  type PaymentMethod,
  type CheckoutPaymentMethodOption,
} from "~/lib/api/types/checkout.types";
import { buildOrderConfirmationPath } from "./utils/confirmation-path";
import { toaster } from "~/components/ui/Toast";

export type CheckoutStep = "address" | "review" | "payment";

export function useCheckout() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const session = useSession();
  const placeOrderTrigger = useAction(placeOrderAction);

  createEffect(() => [session(), location.pathname, location.search] as const, ([user, pathname, search]) => {
    if (user === undefined) return;
    if (user === null) {
      goToLoginFromLocation(pathname, search);
    }
  });

  const [currentStep, setCurrentStep] = createSignal<CheckoutStep>("address");
  const [selectedAddressId, setSelectedAddressId] = createSignal<string | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = createSignal<PaymentMethod>("COD");
  const [orderNotes, setOrderNotes] = createSignal("");
  const [isPlacingOrder, setIsPlacingOrder] = createSignal(false);
  let placementInFlight = false;
  const [itemsInitialized, setItemsInitialized] = createSignal(false);
  const [addressInitialized, setAddressInitialized] = createSignal(false);

  const activePaymentMethods = createMemo(
    () => getActivePaymentMethods(),
    { deferStream: true }
  );

  const paymentMethods = createMemo<CheckoutPaymentMethodOption[]>(() => {
    const methods = activePaymentMethods();
    if (!methods?.length) return [];
    return methods.map((method) => ({
      key: method.key,
      displayName: method.displayName,
      logoUrl: method.logoUrl,
      description: method.description,
    }));
  });

  createEffect(() => [paymentMethods(), selectedPaymentMethod()] as const, ([methods, selected]) => {
    if (methods.length === 0) return;
    if (!methods.some((method) => method.key === selected)) {
      setSelectedPaymentMethod(methods[0].key);
    }
  });

  const cart = createMemo(() => getCart(), { deferStream: true });
  const cartItems = createMemo(() => cart()?.items ?? []);
  const cartLoaded = createMemo(() => cart() !== undefined);

  const [selectedItemIds, setSelectedItemIds] = createSignal<Set<string>>(new Set());

  createEffect(() => [cartItems(), itemsInitialized()] as const, ([items, initialized]) => {
    if (items.length > 0 && !initialized) {
      setSelectedItemIds(new Set(items.map((item) => item.id)));
      setItemsInitialized(true);
    }
  });

  const selectedItems = createMemo(() =>
    cartItems().filter((item) => selectedItemIds().has(item.id))
  );

  const addresses = createMemo(() => getAddresses({ type: "shipping" }), { deferStream: true });

  createEffect(() => [addresses(), selectedAddressId(), addressInitialized()] as const, ([addrList, selected, initialized]) => {
    if (addrList && addrList.length > 0 && !selected && !initialized) {
      const defaultAddr = addrList.find((address: Address) => address.isDefault) ?? addrList[0];
      setSelectedAddressId(defaultAddr.id);
      setAddressInitialized(true);
    }
  });

  const priceBreakdown = createMemo(
    () => {
      const addressId = selectedAddressId();
      const items = selectedItems();
      if (!addressId || items.length === 0) {
        return Promise.resolve(undefined);
      }
      return calculatePriceBreakdown({
        addressId,
        itemIds: items.map((item) => item.id),
      });
    },
    { deferStream: true }
  );

  const breakdown = createMemo(() => priceBreakdown()?.breakdown);

  const canPlaceOrder = createMemo(
    () =>
      selectedAddressId() !== null &&
      selectedItems().length > 0 &&
      paymentMethods().length > 0 &&
      paymentMethods().some((method) => method.key === selectedPaymentMethod()) &&
      orderNotes().trim().length <= MAX_ORDER_NOTES_LENGTH
  );

  const handlePlaceOrder = async () => {
    const addressId = selectedAddressId();
    const items = selectedItems();
    const paymentMethod = selectedPaymentMethod();
    if (placementInFlight || !addressId || items.length === 0 || !canPlaceOrder()) return;

    placementInFlight = true;
    setIsPlacingOrder(true);
    try {
      const result = await placeOrderTrigger({
        addressId,
        itemIds: items.map((item) => item.id),
        paymentMethod,
        notes: orderNotes().trim() || undefined,
      });

      if (!result || result.success === false) {
        if (result?.error?.code === "SHOP_UNAVAILABLE") {
          toaster.error(t("checkout.errors.shopUnavailable"));
          return;
        }
        toaster.error(result?.error?.message ?? t("checkout.errors.placeOrderFailed"));
        return;
      }

      navigate(buildOrderConfirmationPath(result.data.orderGroup, paymentMethod));
      toaster.success(t("checkout.orderPlaced"));
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("checkout.errors.placeOrderFailed"));
    } finally {
      placementInFlight = false;
      setIsPlacingOrder(false);
    }
  };

  return {
    currentStep,
    setCurrentStep,
    selectedAddressId,
    setSelectedAddressId,
    selectedPaymentMethod,
    setSelectedPaymentMethod,
    isPlacingOrder,
    addresses,
    breakdown,
    canPlaceOrder,
    handlePlaceOrder,
    cartItems,
    cartLoaded,
    paymentMethods,
    paymentMethodsLoading: () => isPending(activePaymentMethods),
    orderNotes,
    setOrderNotes,
  };
}
