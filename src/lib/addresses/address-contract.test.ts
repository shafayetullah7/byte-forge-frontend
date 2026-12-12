import { describe, expect, it } from "vitest";
import { createAddressRequestSchema, updateAddressRequestSchema } from "~/schemas/buyer-address.schema";
import { addressIdSchema, addressListParamsSchema } from "./address-contract";
import { addressFieldKey, buildBuyerAddressDto, createBuyerAddressForm, resolveCheckoutAddressId } from "./buyer-address-form";

const id = "11111111-1111-4111-8111-111111111111";
describe("buyer address contracts", () => {
  it("does not inject creation defaults into a partial update", () => {
    expect(updateAddressRequestSchema.parse({ label: " Work " })).toEqual({ label: "Work" });
    expect(updateAddressRequestSchema.parse({ postalCode: null, isDefault: false })).toEqual({ postalCode: null, isDefault: false });
  });
  it("supports names and street text allowed by the backend", () => {
    expect(createAddressRequestSchema.safeParse({ label: "Home / Office", recipientName: "A. O'Neil", phone: "+8801712345678", addressLine1: "House (2)", districtId: id, divisionId: id }).success).toBe(true);
  });
  it("normalizes blank optional values and routes location errors to the correct fields", () => {
    expect(buildBuyerAddressDto({ ...createBuyerAddressForm(), postalCode: "  ", addressLine2: "  " })).toMatchObject({ postalCode: null, addressLine2: null });
    expect(addressFieldKey("districtId")).toBe("district");
    expect(addressFieldKey("divisionId")).toBe("division");
  });
  it("validates pagination and identifiers", () => {
    expect(addressIdSchema.safeParse("bad").success).toBe(false);
    expect(addressListParamsSchema.safeParse({ page: 0, limit: 101 }).success).toBe(false);
    expect(addressListParamsSchema.safeParse({ type: "both", page: 1, limit: 100 }).success).toBe(true);
  });
  it("preserves a valid checkout choice and replaces a removed address", () => {
    const addresses = [{ id: "a", isDefault: false }, { id: "b", isDefault: true }];
    expect(resolveCheckoutAddressId(addresses, "a")).toBe("a");
    expect(resolveCheckoutAddressId(addresses, "deleted")).toBe("b");
    expect(resolveCheckoutAddressId([], "deleted")).toBeNull();
  });
});
