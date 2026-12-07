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
        label: form.label,
        recipientName: form.recipientName,
        phone: form.phone,
        addressLine1: form.addressLine1,
        addressLine2: form.addressLine2 || null,
        districtId: form.districtId,
        divisionId: form.divisionId,
        postalCode: form.postalCode || null,
        country: "Bangladesh",
        companyName: form.companyName || null,
        deliveryInstructions: form.deliveryInstructions || null,
        billingNotes: form.billingNotes || null,
        isDefault: form.isDefault,
    };
};

export function validateBuyerAddressForm(form: BuyerAddressFormState) {
    const fieldErrors: Record<string, string> = {};
    if (!form.divisionId.trim()) fieldErrors.division = "buyer.addresses.validation.divisionRequired";
    if (!form.districtId.trim()) fieldErrors.district = "buyer.addresses.validation.districtRequired";
    const dto = buildBuyerAddressDto(form);
    const result = buyerAddressSchema.safeParse(dto);
    if (!result.success) {
        for (const issue of result.error.issues) {
            const field = issue.path[0] as string;
            fieldErrors[field] = issue.message;
        }
    }
    return { dto: Object.keys(fieldErrors).length ? null : dto, fieldErrors };
}
