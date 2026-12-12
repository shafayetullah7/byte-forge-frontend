import { createEffect } from "solid-js";
import { useNavigate, useSearchParams } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { toaster } from "~/components/ui/Toast";
import { invalidateSellerSubscription } from "~/lib/api/endpoints/seller/subscription.api";
import { markStripeCheckoutPending, clearStripeCheckoutPending } from "~/lib/subscription/stripe-checkout-pending";

function readCheckoutParam(value: string | string[] | undefined): string | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

export function CheckoutReturnBanner(props: { onReturn: (pending: boolean) => void }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useI18n();

  createEffect(
      () => readCheckoutParam(searchParams.checkout),
      (checkout) => {
        if (!checkout) return;

        if (checkout === "success") {
          markStripeCheckoutPending();
          void Promise.resolve().then(invalidateSellerSubscription).catch(() => undefined);
          props.onReturn(true);
        } else if (checkout === "cancel") {
          clearStripeCheckoutPending();
          props.onReturn(false);
          toaster.add(t("seller.subscription.checkout.cancel"), "info");
        }

        navigate("/app/seller/subscription", { replace: true });
      },
  );

  return null;
}
