import { z } from "zod";
import { ApiError } from "~/lib/api/types";

export const reviewIdSchema = z.string().uuid();
export const reviewRatingSchema = z.number().int().min(1).max(5);
export const createReviewSchema = z.object({
  orderItemId: reviewIdSchema,
  rating: reviewRatingSchema,
  title: z.string().trim().max(255).optional().nullable(),
  comment: z.string().trim().max(3000).optional().nullable(),
});
export const reportReviewSchema = z.object({
  reason: z.string().trim().min(3).max(255),
  details: z.string().trim().max(2000).optional().nullable(),
});
export const sellerReviewFilterSchema = z.object({
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  rating: reviewRatingSchema.optional(),
});

export function validateReviewRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? "Invalid review request";
    throw new ApiError(message, 400, {
      success: false,
      message,
      error: { code: "VALIDATION_ERROR", validationErrors: result.error.issues.map(issue => ({
        field: issue.path.join("."), message: issue.message,
      })) },
    });
  }
  return result.data;
}
