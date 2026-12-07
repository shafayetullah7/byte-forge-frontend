import { untrack } from "solid-js";
import type { Accessor } from "solid-js";
import type { Translator } from "~/i18n";
import Input from "~/components/ui/Input";
import Textarea from "~/components/ui/Textarea";
import { AdvancedSelect } from "~/components/ui/AdvancedSelect";
import type { BuyerAddressFormController } from "./useBuyerAddressForm";

export function BuyerAddressForm(props: { controller: BuyerAddressFormController; t: Translator; isSubmitting: Accessor<boolean>; onSubmit: (e: Event) => void }) {
    // The controller is created once by its owning route; its members retain reactivity.
    const { form, setForm, errors, getErrorMessage, handleInput, divisions, districtOptions, handleDivisionChange } = untrack(() => props.controller);
    const t: Translator = (key, ...args) => props.t(key, ...args);
    const isSubmitting = () => props.isSubmitting();
    const handleSubmit = (e: Event) => props.onSubmit(e);
    return (
    <form onSubmit={handleSubmit}>
        <div class="bg-white dark:bg-forest-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
            {/* Form Fields */}
            <div class="p-6 space-y-5">
                {/* Label */}
                <Input
                    label={t("buyer.addresses.form.label.label")}
                    placeholder={t("buyer.addresses.form.label.placeholder")}
                    value={form.label}
                    onInput={handleInput("label")}
                    error={getErrorMessage(errors.label)}
                    maxLength={50}
                    required
                />
                <p class="text-xs text-gray-500 dark:text-gray-400 -mt-3">
                    {t("buyer.addresses.form.label.hint")}
                </p>

                {/* Recipient Name & Phone */}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <Input
                        label={t("buyer.addresses.form.recipientName.label")}
                        placeholder={t("buyer.addresses.form.recipientName.placeholder")}
                        value={form.recipientName}
                        onInput={handleInput("recipientName")}
                        error={getErrorMessage(errors.recipientName)}
                        maxLength={100}
                        required
                    />
                    <Input
                        label={t("buyer.addresses.form.phone.label")}
                        placeholder={t("buyer.addresses.form.phone.placeholder")}
                        value={form.phone}
                        onInput={handleInput("phone")}
                        error={getErrorMessage(errors.phone)}
                        maxLength={20}
                        required
                    />
                </div>

                {/* Address Line 1 */}
                <Input
                    label={t("buyer.addresses.form.addressLine1.label")}
                    placeholder={t("buyer.addresses.form.addressLine1.placeholder")}
                    value={form.addressLine1}
                    onInput={handleInput("addressLine1")}
                    error={getErrorMessage(errors.addressLine1)}
                    maxLength={255}
                    required
                />

                {/* Address Line 2 */}
                <Input
                    label={`${t("buyer.addresses.form.addressLine2.label")} (${t("buyer.addresses.form.addressLine2.optional")})`}
                    placeholder={t("buyer.addresses.form.addressLine2.placeholder")}
                    value={form.addressLine2}
                    onInput={handleInput("addressLine2")}
                    error={getErrorMessage(errors.addressLine2)}
                    maxLength={255}
                />

                {/* Division & District */}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                     <AdvancedSelect
                        label={t("buyer.addresses.form.division.label")}
                        placeholder={divisions() ? t("buyer.addresses.form.division.placeholder") : "Loading..."}
                        value={form.divisionId || null}
                        onChange={(val) => handleDivisionChange(val || "")}
                        error={getErrorMessage(errors.division)}
                        disabled={!divisions()}
                        required
                        allowClear
                        options={divisions()?.map((d) => ({
                            value: d.id,
                            label: d.name,
                        })) ?? []}
                    />
                    <AdvancedSelect
                        label={t("buyer.addresses.form.district.label")}
                        placeholder={t("buyer.addresses.form.district.placeholder")}
                        value={form.districtId || null}
                        onChange={(val) => setForm((draft) => { draft["districtId"] = val || ""; })}
                        error={getErrorMessage(errors.district)}
                        disabled={!form.divisionId}
                        required
                        allowClear
                        options={districtOptions()}
                    />
                </div>

                {/* Postal Code & Country */}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
                     <Input
                        label={`${t("buyer.addresses.form.postalCode.label")} (${t("buyer.addresses.form.addressLine2.optional")})`}
                        placeholder={t("buyer.addresses.form.postalCode.placeholder")}
                        value={form.postalCode}
                        onInput={handleInput("postalCode")}
                        error={getErrorMessage(errors.postalCode)}
                        maxLength={20}
                    />
                    <Input
                        label={t("buyer.addresses.form.country.label")}
                        value="Bangladesh"
                        readonly
                        disabled
                    />
                </div>

                {/* Company Name */}
                <div class="pt-2 border-t border-gray-100 dark:border-gray-700">
                     <Input
                        label={`${t("buyer.addresses.form.companyName.label")} (${t("buyer.addresses.form.addressLine2.optional")})`}
                        placeholder={t("buyer.addresses.form.companyName.placeholder")}
                        value={form.companyName}
                            onInput={handleInput("companyName")}
                        error={getErrorMessage(errors.companyName)}
                        maxLength={255}
                    />
                </div>

                {/* Delivery Instructions */}
                <div class="pt-2 border-t border-gray-100 dark:border-gray-700">
                     <Textarea
                        label={`${t("buyer.addresses.form.deliveryInstructions.label")} (${t("buyer.addresses.form.addressLine2.optional")})`}
                        placeholder={t("buyer.addresses.form.deliveryInstructions.placeholder")}
                        value={form.deliveryInstructions}
                        onInput={handleInput("deliveryInstructions")}
                        error={getErrorMessage(errors.deliveryInstructions)}
                        rows={4}
                        maxLength={1000}
                    />
                </div>

                {/* Billing Notes */}
                <div class="pt-2">
                     <Textarea
                        label={`${t("buyer.addresses.form.billingNotes.label")} (${t("buyer.addresses.form.addressLine2.optional")})`}
                        placeholder={t("buyer.addresses.form.billingNotes.placeholder")}
                        value={form.billingNotes}
                        onInput={handleInput("billingNotes")}
                        error={getErrorMessage(errors.billingNotes)}
                        rows={4}
                        maxLength={1000}
                    />
                </div>

                {/* Set as Default */}
                <div class="pt-2 border-t border-gray-100 dark:border-gray-700">
                    <label class="flex items-center gap-3 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={form.isDefault}
                            onChange={(e) => setForm((draft) => { draft["isDefault"] = e.currentTarget.checked; })}
                            class="w-5 h-5 rounded border-gray-300 dark:border-gray-600 text-forest-600 dark:text-sage-600 focus:ring-forest-500 dark:focus:ring-sage-500 cursor-pointer"
                        />
                        <span class="text-sm font-medium text-gray-700 dark:text-gray-300">
                            {t("buyer.addresses.form.isDefault.label")}
                        </span>
                    </label>
                </div>
            </div>

            {/* Form Actions */}
            <div class="flex items-center justify-end gap-3 px-6 py-5 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-forest-900/30 rounded-b-xl">
                <a
                    href="/app/addresses"
                    class="px-5 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 font-semibold text-sm transition-colors"
                >
                    {t("common.cancel")}
                </a>
                <button
                    type="submit"
                    disabled={isSubmitting()}
                    class="px-6 py-2.5 rounded-xl bg-forest-600 dark:bg-sage-600 hover:bg-forest-700 dark:hover:bg-sage-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-colors shadow-sm flex items-center gap-2"
                >
                    {isSubmitting() && (
                        <svg class="animate-spin h-4 w-4" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none" />
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                    )}
                    {isSubmitting() ? t("buyer.addresses.form.submitting") : t("buyer.addresses.form.submit")}
                </button>
            </div>
        </div>
    </form>
    );
}
