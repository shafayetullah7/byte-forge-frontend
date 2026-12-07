import type { PlantFormState } from "~/lib/types/plant-form";
import { hasInvalidVariantPrice, hasExactlyOneBaseVariant } from "./variant-validation";

export type PlantSectionId =
  | "identity"
  | "categoryTags"
  | "classification"
  | "careProfile"
  | "careGuide"
  | `variant:${string}`;

export type FormErrors = Record<string, string>;

export function isVariantSectionId(id: PlantSectionId): id is `variant:${string}` {
  return id.startsWith("variant:");
}

export function variantIdFromSection(id: `variant:${string}`): string {
  return id.slice("variant:".length);
}

export function validateSection(
  sectionId: PlantSectionId,
  form: PlantFormState,
  t: (key: string) => string,
): FormErrors {
  const errors: FormErrors = {};

  if (sectionId === "identity") {
    if (!form.thumbnail.id) {
      errors.thumbnail = t("seller.products.newPlant.thumbnailRequired");
    }
    if (!form.translations.en.name.trim()) {
      errors["en.name"] = t("seller.products.newPlant.nameRequired");
    } else if (form.translations.en.name.trim().length < 3) {
      errors["en.name"] = t("seller.products.newPlant.nameTooShort");
    } else if (form.translations.en.name.trim().length > 255) {
      errors["en.name"] = t("seller.products.newPlant.nameTooLong");
    }
    if (form.translations.en.shortDescription.trim().length > 500) {
      errors["en.shortDescription"] = t("seller.products.newPlant.shortDescriptionTooLong");
    }
    if (form.translations.bn.name.trim()) {
      if (form.translations.bn.name.trim().length < 3) errors["bn.name"] = t("seller.products.newPlant.nameTooShort");
      else if (form.translations.bn.name.trim().length > 255) errors["bn.name"] = t("seller.products.newPlant.nameTooLong");
    }
    if (form.translations.bn.shortDescription.trim().length > 500) {
      errors["bn.shortDescription"] = t("seller.products.newPlant.shortDescriptionTooLong");
    }
    const slug = form.slug.trim();
    if (slug) {
      if (slug.length < 3) errors.slug = t("seller.products.newPlant.slugTooShort");
      else if (slug.length > 255 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.slug = t("seller.products.newPlant.slugInvalid");
    }
  }

  if (sectionId === "categoryTags") {
    if (!form.plantDetails.categoryId.trim()) {
      errors.categoryId = t("seller.products.newPlant.categoryRequired");
    }
  }

  if (sectionId === "careProfile") {
    if (!form.plantDetails.lightRequirement) errors.lightRequirement = t("seller.products.newPlant.lightRequired");
    if (!form.plantDetails.wateringFrequency) errors.wateringFrequency = t("seller.products.newPlant.wateringRequired");
    if (!form.plantDetails.humidityLevel) errors.humidityLevel = t("seller.products.newPlant.humidityRequired");
    if (!form.plantDetails.careDifficulty) errors.careDifficulty = t("seller.products.newPlant.careDifficultyRequired");
  }

  if (isVariantSectionId(sectionId)) {
    const variantId = variantIdFromSection(sectionId);
    const index = form.variants.findIndex((v) => v.id === variantId);
    if (index < 0) {
      errors.variants = t("seller.products.newPlant.atLeastOneVariant");
      return errors;
    }
    const v = form.variants[index];
    if (hasInvalidVariantPrice(v.price)) {
      errors[`variants.${index}.price`] = t("seller.products.newPlant.priceRequired");
    }
    if (!hasExactlyOneBaseVariant(form.variants)) errors.baseVariant = t("seller.products.newPlant.exactlyOneBase");
  }

  return errors;
}

export function sectionTouchesVariants(sectionId: PlantSectionId): boolean {
  return isVariantSectionId(sectionId);
}

export function cloneForm(form: PlantFormState): PlantFormState {
  return JSON.parse(JSON.stringify(form)) as PlantFormState;
}
