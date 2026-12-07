import { z } from "zod";
import { ApiError } from "~/lib/api/types";
import type { ShippingRateWithDistrict } from "~/lib/api/types/seller.types";

export const shippingCostSchema = z.union([z.string(), z.number()]).transform(value => String(value).trim())
  .refine(value => /^\d+(?:\.\d{1,2})?$/.test(value) && Number(value) <= 999999.99, "Shipping cost must be between 0 and 999999.99 with at most two decimal places")
  .transform(value => String(Number(value)));

export const shippingRatesRequestSchema = z.object({
  rates: z.array(z.object({
    districtId: z.string().uuid(),
    cost: shippingCostSchema,
    costPerKg: shippingCostSchema.optional().default("0"),
  })).min(1).refine(rates => new Set(rates.map(rate => rate.districtId.toLowerCase())).size === rates.length, "Duplicate districts are not allowed"),
});

export function validateShopRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError("Invalid shop request", 400, {
    success: false, message: result.error.issues[0]?.message ?? "Invalid shop request",
    error: { code: "VALIDATION_ERROR", validationErrors: result.error.issues.map(issue => ({
      field: issue.path.join("."), message: issue.message,
    })) },
  });
  return result.data;
}

/** Empty bulk fields mean no change; explicit zero means free shipping. */
export function hasBulkShippingChanges(cost: string, costPerKg: string): boolean {
  return cost.trim() !== "" || costPerKg.trim() !== "";
}

export function normalizeShippingCost(value: string | undefined): string {
  if (!value?.trim()) return "0";
  const parsed = shippingCostSchema.safeParse(value);
  return parsed.success ? parsed.data : value;
}

export function buildBulkShippingRates(districts: ShippingRateWithDistrict[], cost: string, costPerKg: string) {
  if (!hasBulkShippingChanges(cost, costPerKg)) return [];
  return districts.map(district => ({
    districtId: district.districtId,
    cost: normalizeShippingCost(cost.trim() ? cost : district.cost),
    costPerKg: normalizeShippingCost(costPerKg.trim() ? costPerKg : district.costPerKg),
  }));
}

export function averagePositiveBaseCost(districts: ShippingRateWithDistrict[]): number {
  const costs = districts.map(district => Number(district.cost)).filter(cost => Number.isFinite(cost) && cost > 0);
  return costs.length ? Math.round(costs.reduce((sum, cost) => sum + cost, 0) / costs.length) : 0;
}

const uuid = z.string().uuid();
const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
export const shopBrandingSchema = z.object({
  logoId: uuid.optional(), bannerId: uuid.optional(),
  primaryColor: color.optional(), secondaryColor: color.optional(), accentColor: color.optional(),
});
const text = (max: number) => z.string().trim().max(max).optional();
const profileTranslation = z.object({
  tagline: text(255), about: text(5000), sellerStory: text(5000), brandMission: text(2000),
});
export const storefrontProfileSchema = z.object({
  translations: z.object({ en: profileTranslation, bn: profileTranslation }),
});
const listTranslation = z.object({ text: z.string().trim().min(1).max(500) });
export const storefrontListSchema = z.object({
  items: z.array(z.object({
    id: uuid.optional(),
    translations: z.object({ en: listTranslation, bn: listTranslation }),
  })).max(10).refine(items => {
    const ids = items.flatMap(item => item.id ? [item.id.toLowerCase()] : []);
    return new Set(ids).size === ids.length;
  }, "Duplicate storefront items are not allowed"),
});
