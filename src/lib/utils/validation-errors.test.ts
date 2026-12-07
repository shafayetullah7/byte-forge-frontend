import { describe, expect, it } from "vitest";
import { collectKnownFieldErrors } from "./validation-errors";
import { addressSchema } from "~/schemas/address.schema";
import { contactSchema } from "~/schemas/contact.schema";
import { shopInfoSchema } from "~/schemas/shop-info.schema";

describe("shared form validation rules", () => {
  it("keeps the last issue for known fields and ignores unknown and root paths", () => {
    expect(collectKnownFieldErrors({ name: "" }, [
      { path: ["name"], message: "First" },
      { path: ["unknown"], message: "Unknown" },
      { path: [], message: "Root" },
      { path: ["name"], message: "Last" },
    ])).toEqual({ name: "Last" });
  });
  it("validates both contact phone fields and each social link with identical rules", () => {
    const result = contactSchema.safeParse({ phone: "x", alternativePhone: "x", facebook: "bad", instagram: "bad", x: "bad" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(new Set(result.error.issues.map(issue => issue.path[0]))).toEqual(new Set(["phone", "alternativePhone", "facebook", "instagram", "x"]));
    }
    expect(contactSchema.safeParse({ phone: "", alternativePhone: "", facebook: "", instagram: "", x: "" }).success).toBe(true);
  });
  it("retains separate bilingual address paths", () => {
    const invalid = { country: "", division: "", district: "", street: "" };
    const result = addressSchema.safeParse({ translations: { en: invalid, bn: invalid } });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.map(issue => issue.path.join("."))).toEqual([
      "translations.en.country", "translations.en.division", "translations.en.district", "translations.en.street",
      "translations.bn.country", "translations.bn.division", "translations.bn.district", "translations.bn.street",
    ]);
  });
  it("keeps description and hex color rules for all fields", () => {
    const valid = { nameEn: "Shop", nameBn: "Shop", descriptionEn: "", descriptionBn: "", primaryColor: "#123456", secondaryColor: "", accentColor: "#abcdef" };
    expect(shopInfoSchema.safeParse(valid).success).toBe(true);
    const result = shopInfoSchema.safeParse({ ...valid, descriptionEn: "short", descriptionBn: "short", primaryColor: "bad", secondaryColor: "bad", accentColor: "bad" });
    expect(result.success).toBe(false);
    if (!result.success) expect(new Set(result.error.issues.map(issue => issue.path[0]))).toEqual(new Set(["descriptionEn", "descriptionBn", "primaryColor", "secondaryColor", "accentColor"]));
  });
});
