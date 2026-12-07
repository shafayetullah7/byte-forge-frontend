import { describe, expect, it } from "vitest";
import { createEmptyForm, createEmptyVariant, toCreatePlantDto, toUpdatePlantDto } from "~/lib/types/plant-form";
import { createPlantRequestSchema, updatePlantRequestSchema, plantStatusRequestSchema, validatePlantRequest } from "./plant-contract";
import { hasInvalidVariantPrice } from "./variant-validation";

const thumbnail = "11111111-1111-4111-8111-111111111111";
const category = "22222222-2222-4222-8222-222222222222";
const media = "33333333-3333-4333-8333-333333333333";
const variantId = "44444444-4444-4444-8444-444444444444";

function validForm() {
  const form = createEmptyForm();
  form.thumbnail.id = thumbnail;
  form.translations.en.name = "  Snake plant  ";
  Object.assign(form.plantDetails, { categoryId: category, lightRequirement: "LOW", wateringFrequency: "WEEKLY", humidityLevel: "LOW", careDifficulty: "BEGINNER" });
  Object.assign(form.variants[0], { price: 100, inventoryCount: 5, id: variantId, mediaIds: [media] });
  return form;
}

describe("plant write contracts", () => {
  it("accepts the valid create DTO and trims translations without requiring Bengali", () => {
    const result = validatePlantRequest(createPlantRequestSchema, toCreatePlantDto(validForm()));
    expect(result.translations).toEqual([{ locale: "en", name: "Snake plant" }]);
    expect(result.variants[0].inventoryCount).toBe(5);
  });
  it("rejects invalid prices, fractional stock and invalid care enums", () => {
    for (const price of [NaN, Infinity, 0, 1000000]) expect(hasInvalidVariantPrice(price)).toBe(true);
    const form = validForm();
    form.variants[0].inventoryCount = 1.5;
    expect(createPlantRequestSchema.safeParse(toCreatePlantDto(form)).success).toBe(false);
    form.variants[0].inventoryCount = 5;
    form.plantDetails.lightRequirement = "unknown";
    expect(createPlantRequestSchema.safeParse(toCreatePlantDto(form)).success).toBe(false);
  });
  it("rejects duplicate translations, media and more than fifty variants", () => {
    const dto = toCreatePlantDto(validForm());
    expect(createPlantRequestSchema.safeParse({ ...dto, translations: [...dto.translations, ...dto.translations] }).success).toBe(false);
    expect(createPlantRequestSchema.safeParse({ ...dto, thumbnailId: media }).success).toBe(false);
    const form = validForm();
    for (let i = 0; i < 50; i++) form.variants.push({ ...createEmptyVariant(), price: 10, isBase: false });
    expect(createPlantRequestSchema.safeParse(toCreatePlantDto(form)).success).toBe(false);
  });
  it("accepts optional thumbnail updates but rejects catalog stock fields and duplicate variant IDs", () => {
    const form = validForm();
    form.thumbnail.id = null;
    const dto = toUpdatePlantDto(form);
    expect(updatePlantRequestSchema.safeParse(dto).success).toBe(true);
    expect(dto).not.toHaveProperty("thumbnailId");
    expect(updatePlantRequestSchema.safeParse({ ...dto, variants: [{ ...dto.variants[0], inventoryCount: 10 }] }).success).toBe(false);
    expect(updatePlantRequestSchema.safeParse({ ...dto, variants: [dto.variants[0], { ...dto.variants[0], isBase: false, mediaIds: [] }] }).success).toBe(false);
  });
  it("explicitly clears empty care guide languages only when editing the care guide", () => {
    const form = validForm();
    expect(toUpdatePlantDto(form)).not.toHaveProperty("careGuide");
    expect(toUpdatePlantDto(form, true).careGuide).toEqual({ en: {}, bn: {} });
    form.careGuide.en.lightInstructions = "Indirect light";
    expect(toUpdatePlantDto(form, true).careGuide?.bn).toEqual({});
  });
  it("validates status-only updates separately from catalog edits", () => {
    expect(plantStatusRequestSchema.safeParse({ status: "ARCHIVED" }).success).toBe(true);
    expect(plantStatusRequestSchema.safeParse({ status: "ACTIVE", thumbnailId: thumbnail }).success).toBe(false);
  });
});
