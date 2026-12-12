import { describe, expect, it } from "vitest";
import { buildBuyerAddressDto, createBuyerAddressForm, validateBuyerAddressForm } from "./buyer-address-form";

function validForm() {
    return { ...createBuyerAddressForm(), label: "Home", recipientName: "Test User", phone: "+8801712345678", addressLine1: "Road 1", divisionId: "11111111-1111-4111-8111-111111111111", districtId: "22222222-2222-4222-8222-222222222222" };
}

describe("buyer address form", () => {
    it("maps empty optional fields to null and preserves the API request shape", () => {
        const dto = buildBuyerAddressDto({ ...validForm(), isDefault: true });
        expect(dto).toMatchObject({ addressLine2: null, postalCode: null, country: "Bangladesh", companyName: null, deliveryInstructions: null, billingNotes: null, isDefault: true });
        expect(dto).not.toHaveProperty("type");
    });
    it("rejects missing required fields including location", () => {
        const result = validateBuyerAddressForm(createBuyerAddressForm());
        expect(result.dto).toBeNull();
        expect(result.fieldErrors).toMatchObject({ division: "buyer.addresses.validation.divisionRequired", district: "buyer.addresses.validation.districtRequired" });
        expect(result.fieldErrors).toHaveProperty("label");
    });
    it("accepts valid data while preserving the original DTO contract", () => {
        const form = validForm();
        expect(validateBuyerAddressForm(form)).toEqual({ dto: buildBuyerAddressDto(form), fieldErrors: {} });
    });
    it("creates independent form objects", () => {
        const form = createBuyerAddressForm();
        form.label = "Work";
        expect(createBuyerAddressForm().label).toBe("");
    });
});
