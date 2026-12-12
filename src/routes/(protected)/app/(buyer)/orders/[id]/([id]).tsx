import { type Component, Show, For, createMemo, Loading } from "solid-js";
import { useParams } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { SafeErrorBoundary, InlineErrorFallback } from "~/components/errors";
import { getOrderGroup } from "~/lib/api/endpoints/buyer/orders.api";
import { ChevronLeftIcon, PrinterIcon, ShoppingBagIcon } from "~/components/icons";
import { formatFullDate, formatTime, formatCurrency } from "./components";
import { OrderCard } from "./components/OrderCard";

const OrderDetails: Component = () => {
  const params = useParams<{ id: string }>();
  const { t } = useI18n();
  const group = createMemo(
    () => getOrderGroup(params.id).then((res) => res.data),
    { deferStream: true },
  );

  const groupItemCount = createMemo(() =>
    group()?.orders.reduce((sum, o) => sum + o.items.length, 0) ?? 0
  );

  return (
    <SafeErrorBoundary
      fallback={(error, reset) => (
        <InlineErrorFallback error={error} reset={reset} label={t("buyer.orders.details.title")} />
      )}
    >
      <Loading
        fallback={
          <div class="flex items-center justify-center py-12">
            <div class="animate-spin w-8 h-8 border-4 border-forest-600 border-t-transparent rounded-full" />
            <span class="ml-3 text-gray-500 dark:text-gray-400">
              {t("buyer.orders.details.loading")}
            </span>
          </div>
        }
      >
        <Show
          when={group()}
          fallback={
            <div class="mx-auto max-w-lg text-center py-16">
              <h1 class="text-xl font-bold text-gray-900 dark:text-white mb-2">
                {t("buyer.orders.details.notFound")}
              </h1>
              <p class="text-sm text-gray-500 dark:text-gray-400 mb-6">
                {t("buyer.orders.details.notFoundDescription")}
              </p>
              <a
                href="/app/orders"
                class="inline-flex px-4 py-2 rounded-xl bg-forest-600 text-white text-sm font-semibold"
              >
                {t("buyer.orders.details.backToOrders")}
              </a>
            </div>
          }
        >
          {(g) => (
            <div class="mx-auto max-w-[1400px]">
              <div class="mb-8">
                <div class="flex items-center gap-3 mb-4">
                  <button
                    onClick={() => window.history.back()}
                    class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-forest-700 transition-colors"
                    aria-label={t("common.back")}
                  >
                    <ChevronLeftIcon class="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-3 flex-wrap">
                      <div class="w-10 h-10 rounded-xl bg-forest-600 flex items-center justify-center shadow-sm">
                        <ShoppingBagIcon class="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h1 class="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">
                          {t("buyer.orders.details.title")}
                        </h1>
                        <p class="text-base text-gray-500 dark:text-gray-400">
                          {t("buyer.orders.details.placedOn")} {formatFullDate(g().createdAt)} {t("common.at")} {formatTime(g().createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => window.print()}
                    class="p-2.5 rounded-lg border border-gray-200 dark:border-forest-700 hover:bg-gray-50 dark:hover:bg-forest-700 transition-colors"
                    aria-label={t("buyer.orders.details.print")}
                  >
                    <PrinterIcon class="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  </button>
                </div>

                <div class="bg-white dark:bg-forest-800 rounded-xl border border-gray-200 dark:border-forest-700 shadow-sm p-4">
                  <div class="flex items-center justify-between flex-wrap gap-4">
                    <div class="flex items-center gap-6">
                      <div>
                        <p class="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                          {t("buyer.orders.details.orders")}
                        </p>
                        <p class="text-lg font-bold text-gray-900 dark:text-white">{g().orders.length}</p>
                      </div>
                      <div>
                        <p class="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                          {t("buyer.orders.details.items")}
                        </p>
                        <p class="text-lg font-bold text-gray-900 dark:text-white">{groupItemCount()}</p>
                      </div>
                    </div>
                    <div class="text-right">
                      <p class="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                        {t("buyer.orders.details.groupTotal")}
                      </p>
                      <p class="text-lg font-bold text-forest-600 dark:text-forest-400">
                        {formatCurrency(g().totalAmount)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <For each={g().orders}>
                {(order, i) => (
                  <div class={["mb-8 last:mb-0", i() > 0 ? "pt-6 border-t border-gray-200 dark:border-forest-700" : ""]}>
                    <OrderCard order={order} groupId={g().id} />
                  </div>
                )}
              </For>
            </div>
          )}
        </Show>
      </Loading>
    </SafeErrorBoundary>
  );
};

export default OrderDetails;
