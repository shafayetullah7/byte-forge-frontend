import { describe, expect, it } from "vitest";
import { createEmptyForm, createEmptyVariant } from "~/lib/types/plant-form";
import { collectPlantValidationErrors, findFirstStepWithError, stepHasValidationErrors } from "./plant-wizard-validation";

const t = (key: string) => key;
function validForm() {
  const form = createEmptyForm();
  form.thumbnail.id = "thumbnail";
  form.translations.en.name = "Snake plant";
  Object.assign(form.plantDetails, { categoryId: "category", lightRequirement: "LOW", wateringFrequency: "WEEKLY", humidityLevel: "LOW", careDifficulty: "BEGINNER" });
  form.variants[0].price = 150;
  return form;
}

describe("plant wizard validation", () => {
  it("reports every required field and chooses the earliest step", () => {
    const errors = collectPlantValidationErrors(createEmptyForm(), "", t);
    expect(Object.keys(errors)).toEqual(["thumbnail", "en.name", "categoryId", "variants.0.price", "lightRequirement", "wateringFrequency", "humidityLevel", "careDifficulty"]);
    expect(findFirstStepWithError(errors)).toBe(1);
    expect([1, 2, 3, 4, 5, 6, 7].filter(step => stepHasValidationErrors(step, Object.keys(errors)))).toEqual([1, 2, 4, 5]);
  });
  it("accepts a complete form with an optional empty Bengali translation and slug", () => {
    expect(collectPlantValidationErrors(validForm(), "", t)).toEqual({});
  });
  it("checks slug format, translation length and variant price", () => {
    const form = validForm();
    form.translations.bn.name = "a";
    form.translations.en.shortDescription = "a".repeat(501);
    form.variants[0].price = 0;
    const errors = collectPlantValidationErrors(form, "bad slug", t);
    expect(Object.keys(errors)).toEqual(["en.shortDescription", "bn.name", "slug", "variants.0.price"]);
  });
  it("requires exactly one base variant and routes variant errors to step four", () => {
    const form = validForm();
    const variant = createEmptyVariant();
    variant.price = 200;
    form.variants.push(variant);
    const errors = collectPlantValidationErrors(form, "snake-plant", t);
    expect(Object.keys(errors)).toEqual(["baseVariant"]);
    expect(findFirstStepWithError(errors)).toBe(4);
    form.variants[1].isBase = false;
    expect(collectPlantValidationErrors(form, "snake-plant", t)).toEqual({});
  });
  it("maps known and unknown server errors using the existing priority", () => {
    expect(findFirstStepWithError({"lightRequirement": "required", "categoryId": "required"})).toBe(2);
    expect(findFirstStepWithError({"variants.3.price": "required"})).toBe(4);
    expect(findFirstStepWithError({"unknown": "error"})).toBe(1);
  });
});
