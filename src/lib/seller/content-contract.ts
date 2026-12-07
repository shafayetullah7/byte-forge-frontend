import { z } from "zod";
import { ApiError } from "~/lib/api/types";

export const contentIdSchema = z.string().uuid();
const slug = z.string().trim().min(1).max(255).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional();
const text = (max: number) => z.string().trim().max(max).optional().nullable();
const title = z.string().trim().min(1).max(255);
const articleTranslation = z.object({ title, excerpt: text(2000), body: text(100000) });
const campaignTranslation = z.object({ title, description: text(10000) });
const articleFields = z.object({
  slug, coverImageId: contentIdSchema.optional().nullable(), category: text(100),
  readMinutes: z.number().int().min(1).max(999).optional().nullable(),
});
export const createArticleSchema = articleFields.extend({
  translations: z.object({ en: articleTranslation, bn: articleTranslation.optional() }),
});
export const updateArticleSchema = articleFields.extend({
  translations: z.object({ en: articleTranslation, bn: articleTranslation }).partial().optional(),
});
const campaignFields = z.object({
  slug, type: z.enum(["DISCOUNT", "BUNDLE", "FLASH_SALE", "SEASONAL", "FREE_SHIPPING"]),
  bannerId: contentIdSchema.optional().nullable(),
  discountPercent: z.number().int().min(0).max(100).optional().nullable(),
  startDate: z.string().datetime({ offset: true }),
  endDate: z.string().datetime({ offset: true }),
  productIds: z.array(contentIdSchema).max(50).refine(ids => new Set(ids.map(id => id.toLowerCase())).size === ids.length, "Duplicate products").optional(),
});
const datesOrdered = (value: { startDate?: string; endDate?: string }) =>
  !value.startDate || !value.endDate || Date.parse(value.endDate) > Date.parse(value.startDate);
export const createCampaignSchema = campaignFields.extend({
  translations: z.object({ en: campaignTranslation, bn: campaignTranslation.optional() }),
}).refine(datesOrdered, { path: ["endDate"], message: "End date must be after start date" });
export const updateCampaignSchema = campaignFields.partial().extend({
  translations: z.object({ en: campaignTranslation, bn: campaignTranslation }).partial().optional(),
}).refine(datesOrdered, { path: ["endDate"], message: "End date must be after start date" });
export const contentListSchema = z.object({
  page: z.number().int().min(1).max(21474836).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  moderationStatus: z.enum(["DRAFT", "PENDING", "APPROVED", "REJECTED", "ARCHIVED"]).optional(),
});

export function validateContentRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? "Invalid content request";
    throw new ApiError(message, 400, { success: false, message, error: {
      code: "VALIDATION_ERROR", validationErrors: result.error.issues.map(issue => ({ field: issue.path.join("."), message: issue.message })),
    } });
  }
  return result.data;
}

/** An entirely empty optional locale is absent, not an invalid translation. */
export function draftTranslations<T extends { title: string }>(translations: { en: T; bn: T }): { en: T; bn?: T } {
  return Object.values(translations.bn).some(value => typeof value === "string" && value.trim())
    ? translations : { en: translations.en };
}

/** Preserve existing timestamps when a date-only input has not changed. */
export function campaignDateValue(input: string, original?: string): string {
  return original?.slice(0, 10) === input ? original : new Date(input).toISOString();
}
