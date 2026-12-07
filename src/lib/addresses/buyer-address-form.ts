import { buyerAddressSchema } from "~/schemas/buyer-address.schema";

export interface BuyerAddressFormState {
    label: string;
    recipientName: string;
    phone: string;
    addressLine1: string;
    addressLine2: string;
    divisionId: string;
    districtId: string;
    postalCode: string;
    companyName: string;
    deliveryInstructions: string;
    billingNotes: string;
    isDefault: boolean;
}

export function createBuyerAddressForm(): BuyerAddressFormState {
    return {
        label: "",
        recipientName: "",
        phone: "",
        addressLine1: "",
        addressLine2: "",
        divisionId: "",
        districtId: "",
        postalCode: "",
        companyName: "",
        deliveryInstructions: "",
        billingNotes: "",
        isDefault: false,
    };
}

export const buildBuyerAddressDto = (form: BuyerAddressFormState) => {
    return {
        label: form.label.trim(),
        recipientName: form.recipientName.trim(),
        phone: form.phone.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim() || null,
        districtId: form.districtId.trim(),
        divisionId: form.divisionId.trim(),
        postalCode: form.postalCode.trim() || null,
        country: "Bangladesh",
        companyName: form.companyName.trim() || null,
        deliveryInstructions: form.deliveryInstructions.trim() || null,
        billingNotes: form.billingNotes.trim() || null,
        isDefault: form.isDefault,
    };
};

export function addressFieldKey(field: string): string {
    return field === "divisionId" ? "division" : field === "districtId" ? "district" : field;
}

export function resolveCheckoutAddressId<T extends { id: string; isDefault: boolean }>(addresses: T[], selected: string | null): string | null {
    return addresses.some(address => address.id === selected) ? selected : (addresses.find(address => address.isDefault) ?? addresses[0])?.id ?? null;
}

export function validateBuyerAddressForm(form: BuyerAddressFormState) {
    const fieldErrors: Record<string, string> = {};
    if (!form.divisionId.trim()) fieldErrors.division = "buyer.addresses.validation.divisionRequired";
    if (!form.districtId.trim()) fieldErrors.district = "buyer.addresses.validation.districtRequired";
    const dto = buildBuyerAddressDto(form);
    const result = buyerAddressSchema.safeParse(dto);
    if (!result.success) {
        for (const issue of result.error.issues) {
            const field = addressFieldKey(String(issue.path[0] ?? ""));
            fieldErrors[field] = issue.message;
        }
    }
    return { dto: Object.keys(fieldErrors).length ? null : dto, fieldErrors };
}
