import { type Component, createSignal } from "solid-js";
import { reconcile } from "solid-js";
import { useNavigate, action, useAction } from "@solidjs/router";
import { useI18n } from "~/i18n";
import { MapPinIcon, ChevronLeftIcon } from "~/components/icons";
import { createAddress, invalidateAddresses } from "~/lib/api/endpoints/buyer/address.api";
import { ApiError } from "~/lib/api/types";
import { toaster } from "~/components/ui/Toast";
import { SafeErrorBoundary, InlineErrorFallback } from "~/components/errors";
import type { buildBuyerAddressDto } from "~/lib/addresses/buyer-address-form";
import { BuyerAddressForm } from "./components/BuyerAddressForm";
import { useBuyerAddressForm } from "./components/useBuyerAddressForm";

interface CreateAddressActionData {
    data: ReturnType<typeof buildBuyerAddressDto>;
}

const createAddressAction = action(async (input: CreateAddressActionData) => {
    "use server";
    try {
        await createAddress(input.data);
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
}, "create-address-action");

const NewAddressPage: Component = () => {
    const { t } = useI18n();
    const navigate = useNavigate();

    const controller = useBuyerAddressForm(t);
    const { setErrors, validate } = controller;


    const createAddressTriggerAction = useAction(createAddressAction);
    const [isSubmitting, setIsSubmitting] = createSignal(false);
    const createAddressTrigger = async (...args: Parameters<typeof createAddressTriggerAction>) => {
        if (isSubmitting()) return;
        setIsSubmitting(true);
        try {
            const result = await createAddressTriggerAction(...args);
            if (!result) return;

            if (result.success === true) {
                toaster.success(t("buyer.addresses.form.success"));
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

        const parsed = validate();
        if (!parsed) return;

        createAddressTrigger({ data: parsed });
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
                                {t("buyer.addresses.form.pageTitle")}
                            </h1>
                            <p class="text-sm text-gray-600 dark:text-gray-400">
                                {t("buyer.addresses.form.pageSubtitle")}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form Card */}
                <BuyerAddressForm controller={controller} t={t} isSubmitting={isSubmitting} onSubmit={handleSubmit} />
            </div>
        </div>
        </SafeErrorBoundary>
    );
};

export default NewAddressPage;
