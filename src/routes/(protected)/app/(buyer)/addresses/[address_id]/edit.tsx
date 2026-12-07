import { type Component, createMemo, createRenderEffect, createSignal } from "solid-js";
import { reconcile } from "solid-js";
import { useNavigate, action, useAction, useParams } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { MapPinIcon, ChevronLeftIcon } from "~/components/icons";
import { updateAddress, invalidateAddresses, getAddressById } from "~/lib/api/endpoints/buyer/address.api";
import { ApiError } from "~/lib/api/types";
import { toaster } from "~/components/ui/Toast";
import { SafeErrorBoundary, InlineErrorFallback } from "~/components/errors";
import type { buildBuyerAddressDto } from "~/lib/addresses/buyer-address-form";
import { BuyerAddressForm } from "../components/BuyerAddressForm";
import { useBuyerAddressForm } from "../components/useBuyerAddressForm";
import { AddressSkeleton } from "../components";

interface UpdateAddressActionData {
    id: string;
    data: ReturnType<typeof buildBuyerAddressDto>;
}

const updateAddressAction = action(async (input: UpdateAddressActionData) => {
    "use server";
    try {
        await updateAddress(input.id, input.data);
        invalidateAddresses();
        return { success: true };
    } catch (error) {
        const apiError = error as ApiError;
        return {
            success: false,
            error: {
                statusCode: apiError.statusCode,
                message: apiError.response?.message ?? apiError.message,
                validationErrors: apiError.response?.validationErrors,
            },
        };
    }
}, "update-address-action");

const EditAddressPage: Component = () => {
    const { t } = useI18n();
    const navigate = useNavigate();
    const params = useParams<{ address_id: string }>();

    const address = createMemo(
        () => getAddressById(params.address_id),
        { deferStream: true }
    );

    const controller = useBuyerAddressForm(t);
    const { form, setForm, setErrors, validate } = controller;

    const [initializedId, setInitializedId] = createSignal<string>();
    const initialized = () => initializedId() === params.address_id;

    // Initialize only for the requested record, not each background refresh.
    createRenderEffect(() => [address(), params.address_id, initialized()] as const, ([addr, addressId, isInitialized]) => {
        if (addr && addr.id === addressId && !isInitialized) {
            setForm((draft) => { Object.assign(draft, {
                label: addr.label,
                recipientName: addr.recipientName,
                phone: addr.phone,
                addressLine1: addr.addressLine1,
                addressLine2: addr.addressLine2 ?? "",
                divisionId: addr.divisionId,
                districtId: addr.districtId,
                postalCode: addr.postalCode ?? "",
                companyName: addr.companyName ?? "",
                deliveryInstructions: addr.deliveryInstructions ?? "",
                billingNotes: addr.billingNotes ?? "",
                isDefault: addr.isDefault,
            }); });
            setErrors(reconcile({}));
            setInitializedId(addr.id);
        }
    });

    const updateAddressTriggerAction = useAction(updateAddressAction);
    const [isSubmitting, setIsSubmitting] = createSignal(false);
    const updateAddressTrigger = async (...args: Parameters<typeof updateAddressTriggerAction>) => {
        if (isSubmitting()) return;
        setIsSubmitting(true);
        try {
            const result = await updateAddressTriggerAction(...args);
            if (!result) return;

            if (result.success === true) {
                toaster.success(t("buyer.addresses.form.updateSuccess"));
                navigate("/app/addresses");
            } else if (result.success === false && result.error) {
                const err = result.error;
                if (err.statusCode === 400 && err.validationErrors) {
                    const fieldErrors: Record<string, string> = {};
                    for (const ve of err.validationErrors) {
                        fieldErrors[ve.field] = ve.message;
                    }
                    setErrors(reconcile(fieldErrors));
                    toaster.error(t("buyer.addresses.form.validationError"));
                } else if (err.statusCode === 401) {
                    toaster.error(t("buyer.addresses.form.unauthorized"));
                } else if (err.statusCode === 404) {
                    toaster.error(t("buyer.addresses.form.notFound"));
                    navigate("/app/addresses");
                } else if (err.statusCode === 409) {
                    toaster.error(t("buyer.addresses.form.conflict"));
                } else {
                    toaster.error(err.message || t("buyer.addresses.form.error"));
                }
            }
        } catch (error) {
            toaster.error(error instanceof Error ? error.message : t("common.error"));
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = (e: Event) => {
        e.preventDefault();
        if (!initialized()) return;

        const parsed = validate();
        if (!parsed) return;

        updateAddressTrigger({ id: params.address_id, data: parsed });
    };

    return (
        <SafeErrorBoundary
            fallback={(err, reset) => (
                <InlineErrorFallback error={err} reset={reset} label={t("buyer.addresses.title")} />
            )}
        >
        <div class="min-h-screen">
            <div class="mx-auto max-w-4xl">
                {/* Page Header */}
                <div class="mb-8">
                    <div class="flex items-center gap-3">
                        <a
                            href="/app/addresses"
                            class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                        >
                            <ChevronLeftIcon class="w-5 h-5 text-gray-600 dark:text-gray-400" />
                        </a>
                        <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-forest-500 to-forest-600 flex items-center justify-center shadow-md shadow-forest-500/20">
                            <MapPinIcon class="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 class="text-2xl font-bold text-gray-900 dark:text-gray-100">
                                {t("buyer.addresses.form.editTitle")}
                            </h1>
                            <p class="text-sm text-gray-600 dark:text-gray-400">
                                {t("buyer.addresses.form.editSubtitle")}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Loading State */}
                {(() => {
                    if (!initialized()) {
                        return <AddressSkeleton />;
                    }

                    return (
                        <BuyerAddressForm controller={controller} t={t} isSubmitting={isSubmitting} onSubmit={handleSubmit} />
                    );
                })()}
            </div>
        </div>
        </SafeErrorBoundary>
    );
};

export default EditAddressPage;
