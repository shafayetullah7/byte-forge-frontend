import type { PlantVariantForm } from "~/lib/types/plant-form";
import type { Translator } from "~/i18n";
import { hasInvalidVariantPrice, hasExactlyOneBaseVariant } from "./variant-validation";

export function collectVariantWarnings(variants: PlantVariantForm[], t: Translator): string[] {
  const missing: string[] = [];
  if (variants.length === 0) missing.push(t("seller.products.newPlant.atLeastOneVariant"));
  variants.forEach((variant, index) => {
    if (hasInvalidVariantPrice(variant.price)) {
      missing.push(`${t("seller.products.newPlant.variantTitle")} #${index + 1}: ${t("seller.products.newPlant.priceRequired")}`);
    }
  });
  if (variants.length > 1 && !hasExactlyOneBaseVariant(variants)) {
    missing.push(t("seller.products.newPlant.exactlyOneBase"));
  }
  return missing;
}

export function getVariantCompletionPercent(variant: PlantVariantForm): number {
  const attrs = [
    variant.growthStage, variant.plantForm, variant.variegation,
    variant.leafDensity, variant.stemCount, variant.currentHeight,
    variant.currentSpread, variant.propagationType, variant.containerType,
    variant.containerSize, variant.bundleType,
  ];
  return Math.round(attrs.filter(value => value && value !== "").length / attrs.length * 100);
}

export function updateVariantById(variants: PlantVariantForm[], id: string, update: (item: PlantVariantForm) => PlantVariantForm): PlantVariantForm[] {
  return variants.map(item => item.id === id ? update(item) : item);
}

export function selectBaseVariantById(variants: PlantVariantForm[], id: string): PlantVariantForm[] {
  return variants.some(item => item.id === id)
    ? variants.map(item => ({ ...item, isBase: item.id === id }))
    : variants;
}
