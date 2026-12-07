import { z } from "zod";
import { ApiError } from "~/lib/api/types";

const text = (max: number) => z.string().trim().max(max).optional();
const uuid = z.string().uuid();
const stock = z.number().int().min(0).max(2147483647);
const status = z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]);
const slug = z.string().trim().min(3).max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional();
const detailsTranslation = z.object({
  commonNames: text(500), origin: text(255), soilType: text(255), toxicityInfo: text(1000),
});
const title = z.object({ title: text(255) });
const variantAttributes = z.object({
  growthStage: z.enum(["SEEDLING", "JUVENILE", "MATURE", "CUTTING"]).optional(),
  plantForm: z.enum(["UPRIGHT", "TRAILING", "BUSHY", "CLIMBING", "ROSETTE"]).optional(),
  variegation: z.enum(["NONE", "VARIEGATED", "SEMI_VARIEGATED", "ALBO", "AUREO"]).optional(),
  leafDensity: z.enum(["SPARSE", "MODERATE", "DENSE"]).optional(),
  stemCount: stock.optional(),
  currentHeight: text(50), currentSpread: text(50),
  propagationType: z.enum(["CUTTING", "SEED", "TISSUE_CULTURE", "AIR_LAYER", "DIVISION"]).optional(),
  containerType: z.enum(["NURSERY_POT", "DECORATIVE_POT", "HANGING_BASKET", "TERRARIUM", "GROW_BAG"]).optional(),
  containerSize: text(50), bundleType: text(50),
});
const variant = z.object({
  sku: text(100), price: z.number().positive().max(999999.99),
  inventoryCount: stock.optional(), trackInventory: z.boolean().optional(), lowStockThreshold: stock.optional(),
  isBase: z.boolean().optional(), isActive: z.boolean().optional(),
  plantAttributes: variantAttributes.optional(), mediaIds: z.array(uuid).max(10).optional(),
  translations: z.object({ en: title, bn: title }),
});
const updateVariant = variant.omit({ inventoryCount: true, trackInventory: true, lowStockThreshold: true })
  .extend({ id: uuid.optional() }).strict();
const care = z.object({
  lightInstructions: text(5000), wateringInstructions: text(5000), humidityInstructions: text(5000),
  fertilizerSchedule: text(5000), repottingFrequency: text(5000), pruningNotes: text(5000),
  commonProblems: text(5000), seasonalCare: text(5000),
});
const common = z.object({
  slug, status: status.optional(),
  translations: z.array(z.object({
    locale: z.enum(["en", "bn"]), name: z.string().trim().min(3).max(255),
    description: text(5000), shortDescription: text(500),
  })).min(1).max(2).refine(entries => entries.some(entry => entry.locale === "en"), "English translation is required")
    .refine(entries => new Set(entries.map(entry => entry.locale)).size === entries.length, "Duplicate locales are not allowed"),
  plantDetails: z.object({
    categoryId: uuid,
    tagIds: z.array(uuid).max(20).refine(ids => new Set(ids.map(id => id.toLowerCase())).size === ids.length, "Duplicate tags are not allowed").optional(),
    scientificName: text(255),
    lightRequirement: z.enum(["LOW", "MEDIUM", "BRIGHT_INDIRECT", "DIRECT"]),
    wateringFrequency: z.enum(["DAILY", "WEEKLY", "BI_WEEKLY", "MONTHLY"]),
    humidityLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
    temperatureRange: text(100),
    careDifficulty: z.enum(["BEGINNER", "INTERMEDIATE", "EXPERT"]),
    growthRate: z.enum(["SLOW", "MODERATE", "FAST"]).optional(),
    matureHeight: text(100), matureSpread: text(100),
    translations: z.object({ en: detailsTranslation, bn: detailsTranslation }),
  }),
  careGuide: z.object({ en: care.optional(), bn: care.optional() }).optional(),
});
function distinctMedia(input: { thumbnailId?: string; variants: { mediaIds?: string[] }[] }): boolean {
  const ids = [input.thumbnailId, ...input.variants.flatMap(entry => entry.mediaIds ?? [])].filter(id => id !== undefined);
  return new Set(ids.map(id => id.toLowerCase())).size === ids.length;
}
const oneBase = (variants: { isBase?: boolean }[]) => variants.filter(entry => entry.isBase).length === 1;

export const createPlantRequestSchema = common.extend({
  thumbnailId: uuid,
  variants: z.array(variant).min(1).max(50).refine(oneBase, "Exactly one base variant is required"),
}).refine(distinctMedia, { path: ["mediaIds"], message: "Duplicate media IDs are not allowed" });

export const updatePlantRequestSchema = common.extend({
  thumbnailId: uuid.optional(),
  variants: z.array(updateVariant).min(1).max(50).refine(oneBase, "Exactly one base variant is required")
    .refine(variants => {
      const ids = variants.flatMap(entry => entry.id ? [entry.id.toLowerCase()] : []);
      return new Set(ids).size === ids.length;
    }, "Duplicate variant IDs are not allowed"),
}).refine(distinctMedia, { path: ["mediaIds"], message: "Duplicate media IDs are not allowed" });

export const plantStatusRequestSchema = z.object({ status }).strict();

export function validatePlantRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  throw new ApiError("Invalid plant request", 400, {
    success: false, message: "Invalid plant request",
    error: { code: "VALIDATION_ERROR", validationErrors: result.error.issues.map(issue => ({
      field: issue.path.join("."), message: issue.message,
    })) },
  });
}
