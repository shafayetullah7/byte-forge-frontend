import type { PlantVariantForm } from "~/lib/types/plant-form";

export function hasInvalidVariantPrice(price: PlantVariantForm["price"]): boolean {
  return price === "" || price <= 0;
}

export function hasExactlyOneBaseVariant(variants: readonly PlantVariantForm[]): boolean {
  return variants.filter(variant => variant.isBase).length === 1;
}
