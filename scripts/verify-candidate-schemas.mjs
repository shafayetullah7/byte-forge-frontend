import assert from "node:assert/strict";
import { test } from "node:test";
import { buyerAddressSchema } from "../src/schemas/buyer-address.schema.ts";
import { addressSchema } from "../src/schemas/address.schema.ts";
import { contactSchema } from "../src/schemas/contact.schema.ts";
import { shopInfoSchema, storefrontProfileSchema } from "../src/schemas/shop-info.schema.ts";

const address = {
  label: " Home ",
  recipientName: "Test Buyer",
  phone: "+8801712345678",
  addressLine1: "Road 5, Dhaka",
  districtId: "123e4567-e89b-42d3-a456-426614174000",
  divisionId: "123e4567-e89b-42d3-a456-426614174001",
};
test("buyer address preserves trimming, defaults and nullable values", () => {
  const parsed = buyerAddressSchema.parse({ ...address, addressLine2: null, postalCode: "1207" });
  assert.equal(parsed.label, "Home");
  assert.equal(parsed.type, "shipping");
  assert.equal(parsed.country, "Bangladesh");
  assert.equal(parsed.isDefault, false);
  assert.equal(parsed.addressLine2, null);
  assert.equal(parsed.postalCode, "1207");
});
test("buyer address accepts Bengali names and rejects invalid identifiers and postal codes", () => {
  assert.ok(buyerAddressSchema.safeParse({ ...address, recipientName: "রহিম", label: "বাসা" }).success);
  const result = buyerAddressSchema.safeParse({ ...address, phone: "invalid", districtId: "not-a-uuid", postalCode: "abc" });
  assert.equal(result.success, false);
  for (const field of ["phone", "districtId", "postalCode"]) assert.ok(result.error.issues.some(issue => issue.path[0] === field));
  assert.ok(result.error.issues.some(issue => issue.message === "buyer.addresses.validation.phoneInvalid"));
});
test("seller address requires both translations and preserves nested error paths", () => {
  const en = { country: "Bangladesh", division: "Dhaka", district: "Dhaka", street: "Road 5" };
  const bn = { country: "বাংলাদেশ", division: "ঢাকা", district: "ঢাকা", street: "রাস্তা ৫" };
  assert.ok(addressSchema.safeParse({ translations: { en, bn } }).success);
  const invalid = addressSchema.safeParse({ translations: { en, bn: { ...bn, street: "" } } });
  assert.equal(invalid.success, false);
  assert.ok(invalid.error.issues.some(issue => issue.path.join(".") === "translations.bn.street" && issue.message === "seller.shop.myShop.shopAddress.streetRequired"));
});
test("contact schema accepts blank optional fields and validates populated fields", () => {
  assert.ok(contactSchema.safeParse({ businessEmail: "", phone: "", facebook: "" }).success);
  assert.ok(contactSchema.safeParse({ businessEmail: "buyer@example.invalid", phone: "+8801712345678", facebook: "https://example.invalid" }).success);
  for (const invalid of [{ businessEmail: "invalid" }, { phone: "abcdefghijk" }, { facebook: "javascript:alert(1)" }]) {
    assert.equal(contactSchema.safeParse(invalid).success, false);
  }
});
test("shop information preserves required names, slug and color rules", () => {
  const valid = { nameEn: "Nursery", nameBn: "নার্সারি", slug: "test-nursery", primaryColor: "#123abc" };
  assert.ok(shopInfoSchema.safeParse(valid).success);
  assert.ok(shopInfoSchema.safeParse({ ...valid, slug: "", primaryColor: "" }).success);
  assert.equal(shopInfoSchema.safeParse({ ...valid, slug: "Invalid Slug" }).success, false);
  assert.equal(shopInfoSchema.safeParse({ ...valid, primaryColor: "#123" }).success, false);
  assert.equal(shopInfoSchema.safeParse({ ...valid, nameBn: "" }).success, false);
});
test("storefront text length constraints preserve exact boundaries", () => {
  assert.ok(storefrontProfileSchema.safeParse({ taglineEn: "a".repeat(255), aboutEn: "a".repeat(5000) }).success);
  assert.equal(storefrontProfileSchema.safeParse({ taglineEn: "a".repeat(256) }).success, false);
  assert.equal(storefrontProfileSchema.safeParse({ aboutEn: "a".repeat(5001) }).success, false);
});
