import { createSignal, createMemo, createEffect, isPending } from "solid-js";
import { useNavigate, useAction, useLocation } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { useVerifiedSession, goToLoginFromLocation } from "~/lib/auth";
import { getCart, invalidateAllCart } from "~/lib/api/endpoints/buyer/cart.api";
import { invalidateAllOrders } from "~/lib/api/endpoints/buyer/orders.api";
import { refreshQueryKeys } from "~/lib/api/refresh-query-keys";
import { publicCatalogKeys } from "~/lib/plants/public-catalog-cache";
import { getAddresses } from "~/lib/api/endpoints/buyer/address.api";
import { calculatePriceBreakdown } from "~/lib/api/endpoints/buyer/checkout.api";
import { placeOrderAction } from "./actions";
import { getActivePaymentMethods } from "~/lib/api/endpoints/public/payment-methods.api";
import { resolveCheckoutAddressId } from "~/lib/addresses/buyer-address-form";
import {
  MAX_ORDER_NOTES_LENGTH,
  type PaymentMethod,
  type CheckoutPaymentMethodOption,
} from "~/lib/api/types/checkout.types";
import { buildOrderConfirmationPath } from "./utils/confirmation-path";
import { selectCheckoutCartItems } from "~/lib/cart/cart-contract";
import { toaster } from "~/components/ui/Toast";

export type CheckoutStep = "address" | "review" | "payment";

export function useCheckout() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const session = useVerifiedSession();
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

  const selectedItems = createMemo(() => selectCheckoutCartItems(cartItems(), location.search));

  const addresses = createMemo(() => session() ? getAddresses({ type: "shipping" }) : Promise.resolve(undefined), { deferStream: true });

  createEffect(() => [addresses(), selectedAddressId()] as const, ([addrList, selected]) => {
    if (!addrList) return;
    const next = resolveCheckoutAddressId(addrList, selected);
    if (next !== selected) {
      setSelectedAddressId(next);
      if (selected !== null) setCurrentStep("address");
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
      Boolean(session()) &&
      !isPending(addresses) &&
      (addresses()?.some(address => address.id === selectedAddressId()) ?? false) &&
      selectedItems().length > 0 &&
      !isPending(priceBreakdown) &&
      breakdown() !== undefined &&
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

      await Promise.allSettled([
        invalidateAllCart(), invalidateAllOrders(result.data.orderGroup.orderGroupId),
        refreshQueryKeys(publicCatalogKeys()),
      ]);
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
    cartItems: selectedItems,
    cartLoaded,
    paymentMethods,
    paymentMethodsLoading: () => isPending(activePaymentMethods),
    orderNotes,
    setOrderNotes,
  };
}
