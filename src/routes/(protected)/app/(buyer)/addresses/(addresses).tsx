import { For, Component, createMemo, Loading, createSignal } from "solid-js";
import { createStore } from "solid-js";
import { useI18n } from "~/i18n";
import { action, useAction } from "@solidjs/router";
import { MapPinIcon, PlusIcon } from "~/components/icons";
import {
    getAddresses,
    deleteAddress,
    invalidateAddresses,
    setDefaultAddress,
} from "~/lib/api/endpoints/buyer/address.api";
import type { AddressType } from "~/lib/api/types/address.types";
import { ApiError } from "~/lib/api/types";
import { toaster } from "~/components/ui/Toast";
import { SafeErrorBoundary, InlineErrorFallback } from "~/components/errors";
import {
    AddressCard,
    AddressTabs,
    AddressEmptyState,
    AddressSkeleton,
    type AddressTab,
} from "./components";

interface FilterState {
    tab: AddressTab;
}

interface DeleteAddressActionData {
    id: string;
}

const deleteAddressAction = action(async (input: DeleteAddressActionData) => {
    "use server";
    try {
        await deleteAddress(input.id);
        invalidateAddresses();
        return { success: true };
    } catch (error) {
        const apiError = error as ApiError;
        return {
            success: false,
            error: {
                statusCode: apiError.statusCode,
                message: apiError.response?.message ?? apiError.message,
            },
        };
    }
}, "delete-address-action");

const setDefaultAddressAction = action(async (input: { id: string }) => {
    "use server";
    try {
        await setDefaultAddress(input.id);
        invalidateAddresses();
        return { success: true };
    } catch (error) {
        const apiError = error as ApiError;
        return {
            success: false,
            error: {
                statusCode: apiError.statusCode,
                message: apiError.response?.message ?? apiError.message,
            },
        };
    }
}, "set-default-address-action");

const AddressesPage: Component = () => {
    const { t } = useI18n();
    const [filters, setFilters] = createStore<FilterState>({
        tab: "all",
    });

    const apiType = createMemo<AddressType | "both">(() =>
        filters.tab === "all" ? "both" : filters.tab
    );

    const addresses = createMemo(
        () => getAddresses({ type: apiType() }),
        { deferStream: true }
    );

    const deleteAddressTriggerAction = useAction(deleteAddressAction);
    const [mutationPending, setMutationPending] = createSignal(false);
    const deleteAddressTrigger = async (...args: Parameters<typeof deleteAddressTriggerAction>) => {
        if (mutationPending()) return;
        setMutationPending(true);
        try {
            const result = await deleteAddressTriggerAction(...args);
            if (!result) return;

            if (result.success === true) {
                toaster.success("Address deleted successfully");
            } else if (result.success === false && result.error) {
                toaster.error(result.error.message || "Failed to delete address");
            }
        } catch (error) {
            toaster.error(error instanceof Error ? error.message : t("common.error"));
        } finally {
            setMutationPending(false);
        }
    };
    const setDefaultTriggerAction = useAction(setDefaultAddressAction);
    const setDefaultTrigger = async (...args: Parameters<typeof setDefaultTriggerAction>) => {
        if (mutationPending()) return;
        setMutationPending(true);
        try {
            const result = await setDefaultTriggerAction(...args);
            if (!result) return;

            if (result.success === true) {
                toaster.success("Default address updated");
            } else if (result.success === false && result.error) {
                toaster.error(result.error.message || "Failed to set default address");
            }
        } catch (error) {
            toaster.error(error instanceof Error ? error.message : t("common.error"));
        } finally {
            setMutationPending(false);
        }
    };



    const handleSetDefault = (id: string) => {
        setDefaultTrigger({ id });
    };

    return (
        <SafeErrorBoundary
            fallback={(err, reset) => (
                <InlineErrorFallback error={err} reset={reset} label={t("buyer.addresses.title")} />
            )}
        >
            <div class="min-h-screen">
            <div class="mx-auto max-w-[1400px]">
                {/* Page Header */}
                <div class="mb-8">
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                            <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-forest-500 to-forest-600 flex items-center justify-center shadow-md shadow-forest-500/20">
                                <MapPinIcon class="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 class="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                    {t("buyer.addresses.title")}
                                </h1>
                                <p class="text-sm text-gray-600 dark:text-gray-400">
                                    {t("buyer.addresses.subtitle")}
                                </p>
                            </div>
                        </div>
                        <a
                            href="/app/addresses/new"
                            class="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-600 dark:bg-sage-600 hover:bg-forest-700 dark:hover:bg-sage-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-sm"
                        >
                            <PlusIcon class="w-4 h-4" />
                            {t("buyer.addresses.addNew")}
                        </a>
                    </div>
                </div>

                <Loading fallback={<AddressSkeleton />}>
                    {(() => {
                        const list = addresses();
                        if (!list) return null;

                        const shipping = list.filter((a) => a.type === "shipping");
                        const billing = list.filter((a) => a.type === "billing");

                        return (
                            <>
                                {/* Tabs */}
                                <AddressTabs
                                    activeTab={filters.tab}
                                    onTabChange={(tab) => setFilters((draft) => { draft["tab"] = tab; })}
                                    counts={{
                                        all: list.length,
                                        shipping: shipping.length,
                                        billing: billing.length,
                                    }}
                                />

                                {/* Address Cards */}
                                {list.length === 0 ? (
                                    <AddressEmptyState />
                                ) : (
                                    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        <For each={list}>
                                          {(address) => (
                                              <AddressCard
                                                  address={address}
                                                  isMutating={mutationPending()}
                                                  onDelete={(id) => deleteAddressTrigger({ id })}
                                                  onSetDefault={handleSetDefault}
                                              />
                                          )}
                                        </For>
                                    </div>
                                )}
                            </>
                        );
                    })()}
                </Loading>
            </div>
            </div>
        </SafeErrorBoundary>
    );
};

export default AddressesPage;
