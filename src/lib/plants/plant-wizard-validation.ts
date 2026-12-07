import type { PlantFormState } from "~/lib/types/plant-form";
import { hasInvalidVariantPrice, hasExactlyOneBaseVariant } from "./variant-validation";

export type FormErrors = Record<string, string>;

export function collectPlantValidationErrors(form: PlantFormState, effectiveSlug: string, t: (key: string) => string): FormErrors {
  const newErrors: FormErrors = {};

  if (!form.thumbnail.id) {
    newErrors["thumbnail"] = t("seller.products.newPlant.thumbnailRequired");
  }
  if (!form.translations.en.name.trim()) newErrors["en.name"] = t("seller.products.newPlant.nameRequired");
  else if (form.translations.en.name.trim().length < 3) newErrors["en.name"] = t("seller.products.newPlant.nameTooShort");
  else if (form.translations.en.name.trim().length > 255) newErrors["en.name"] = t("seller.products.newPlant.nameTooLong");
  if (form.translations.en.shortDescription.trim().length > 500) newErrors["en.shortDescription"] = t("seller.products.newPlant.shortDescriptionTooLong");

  if (form.translations.bn.name.trim()) {
    if (form.translations.bn.name.trim().length < 3) newErrors["bn.name"] = t("seller.products.newPlant.nameTooShort");
    else if (form.translations.bn.name.trim().length > 255) newErrors["bn.name"] = t("seller.products.newPlant.nameTooLong");
  }
  if (form.translations.bn.shortDescription.trim().length > 500) newErrors["bn.shortDescription"] = t("seller.products.newPlant.shortDescriptionTooLong");

  const currentSlug = effectiveSlug.trim();
  if (currentSlug) {
    if (currentSlug.length < 3) newErrors["slug"] = t("seller.products.newPlant.slugTooShort");
    else if (currentSlug.length > 255 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(currentSlug)) newErrors["slug"] = t("seller.products.newPlant.slugInvalid");
  }

  if (!form.plantDetails.categoryId.trim()) newErrors["categoryId"] = t("seller.products.newPlant.categoryRequired");

  if (form.variants.length === 0) newErrors["variants"] = t("seller.products.newPlant.atLeastOneVariant");
  if (form.variants.length > 50) newErrors["variants"] = "Maximum 50 variants allowed per product";
  form.variants.forEach((v, i) => {
    if (hasInvalidVariantPrice(v.price)) newErrors[`variants.${i}.price`] = t("seller.products.newPlant.priceRequired");
  });
  if (!hasExactlyOneBaseVariant(form.variants)) newErrors["baseVariant"] = t("seller.products.newPlant.exactlyOneBase");

  if (!form.plantDetails.lightRequirement) newErrors["lightRequirement"] = t("seller.products.newPlant.lightRequired");
  if (!form.plantDetails.wateringFrequency) newErrors["wateringFrequency"] = t("seller.products.newPlant.wateringRequired");
  if (!form.plantDetails.humidityLevel) newErrors["humidityLevel"] = t("seller.products.newPlant.humidityRequired");
  if (!form.plantDetails.careDifficulty) newErrors["careDifficulty"] = t("seller.products.newPlant.careDifficultyRequired");

  return newErrors;
}

const STEP_KEYS: Record<number, readonly string[]> = {
  1: ["thumbnail", "slug", "en.name", "en.shortDescription", "bn.name", "bn.shortDescription"],
  2: ["categoryId"],
  4: ["variants", "baseVariant"],
  5: ["lightRequirement", "wateringFrequency", "humidityLevel", "careDifficulty"],
};

export function stepHasValidationErrors(step: number, keys: string[]): boolean {
  return keys.some(key => (STEP_KEYS[step] ?? []).includes(key) || (step === 4 && key.startsWith("variants.")));
}

export function findFirstStepWithError(errors: FormErrors): number {
  const keys = Object.keys(errors);
  return [1, 2, 4, 5].find(step => stepHasValidationErrors(step, keys)) ?? 1;
}
