import RouteRedirect from "~/components/layout/RouteRedirect";
import { createAsync } from "@solidjs/router";
import { Loading, Show, Errored, ParentComponent } from "solid-js";
import { InlineErrorFallback, normalizeBoundaryError } from "~/components/errors";
import { SubscribeNagModal } from "~/components/seller/SubscribeNagModal";
import { SellerLayout } from "~/components/layout/dashboard/SellerLayout";
import { useI18n } from "~/i18n";
import { getSellerSubscription } from "~/lib/api/endpoints/seller/subscription.api";
import { getShopStatus } from "~/lib/context/shop-context";

const SellerProtectedLayout: ParentComponent = (props) => {
    const { t } = useI18n();
    const shopStatus = createAsync(() => getShopStatus(), { deferStream: true });
    const subscription = createAsync(async () => {
        const shop = shopStatus();
        if (!shop) return undefined;
        return getSellerSubscription();
    }, { deferStream: true });

    return (
        <SellerLayout>
            <Errored
                fallback={(error, reset) => (
                    <InlineErrorFallback error={normalizeBoundaryError(error())} reset={reset} label="seller page" />
                )}
            >
                <Loading
                    fallback={
                        <div class="flex justify-center py-20">
                            <div
                                class="w-8 h-8 border-2 border-forest-600 border-t-transparent rounded-full animate-spin"
                                role="status"
                                aria-label={t("common.loading")}
                            />
                        </div>
                    }
                >
                    <Show
                        when={shopStatus() !== null}
                        fallback={<RouteRedirect href="/app/seller/setup-shop" />}
                    >
                        <SubscribeNagModal
                            shopStatus={shopStatus()}
                            subscription={subscription()}
                        />
                        {props.children}
                    </Show>
                </Loading>
            </Errored>
        </SellerLayout>
    );
};

export default SellerProtectedLayout;
