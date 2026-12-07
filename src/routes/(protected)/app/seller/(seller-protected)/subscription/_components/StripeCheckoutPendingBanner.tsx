import { createSignal, createEffect, Show } from "solid-js";
import { revalidate } from "@solidjs/router";
import { refreshSellerEntitlementCaches } from "~/lib/subscription/subscription-cache";
import { useI18n } from "~/i18n";
import {
  getSellerSubscription,
} from "~/lib/api/endpoints/seller/subscription.api";
import {
  clearStripeCheckoutPending,
  isStripeCheckoutPending,
} from "~/lib/subscription/stripe-checkout-pending";

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 45000;

export interface StripeCheckoutPendingBannerProps {
  isActive: boolean;
  checkoutReturned: boolean;
}

export function StripeCheckoutPendingBanner(props: StripeCheckoutPendingBannerProps) {
  const { t } = useI18n();
  const [pending, setPending] = createSignal(false);
  const [timedOut, setTimedOut] = createSignal(false);

  createEffect(() => [props.isActive, props.checkoutReturned] as const, ([active, returned]) => {
    if (typeof window === "undefined") return;
    if (active) {
      if (returned || isStripeCheckoutPending()) {
        clearStripeCheckoutPending();
        void refreshSellerEntitlementCaches();
      }
      setPending(false);
      setTimedOut(false);
      return;
    }

    if (!returned && !isStripeCheckoutPending()) {
      setPending(false);
      return;
    }

    setPending(true);
    setTimedOut(false);

    const startedAt = Date.now();
    let cancelled = false;
    let timer: number | undefined;

    const poll = async () => {
      if (cancelled || props.isActive) return;

      try {
        await revalidate(getSellerSubscription.key);
        const subscription = await getSellerSubscription();
        if (cancelled || props.isActive) return;
        if (subscription.active) {
          clearStripeCheckoutPending();
          await refreshSellerEntitlementCaches();
          setPending(false);
          setTimedOut(false);
          return;
        }
      } catch {
        // Keep polling until timeout.
      }

      if (cancelled || props.isActive) return;
      if (Date.now() - startedAt >= POLL_TIMEOUT_MS) {
        setTimedOut(true);
        return;
      }

      timer = window.setTimeout(poll, POLL_INTERVAL_MS);
    };

    void poll();

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  });

  return (
    <Show when={pending()}>
      <div
        class={["rounded-xl border px-4 py-3 text-sm", timedOut()
            ? "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-100"
            : "border-forest-200 bg-forest-50 text-forest-800 dark:border-forest-700 dark:bg-forest-900/30 dark:text-cream-50"]}
        role="status"
      >
        {timedOut()
          ? t("seller.subscription.checkout.pendingTimeout")
          : t("seller.subscription.checkout.pending")}
      </div>
    </Show>
  );
}
