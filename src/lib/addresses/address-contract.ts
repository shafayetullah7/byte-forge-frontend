import { z } from "zod";
import { ApiError } from "~/lib/api/types";
export const addressIdSchema = z.string().uuid();
export const addressListParamsSchema = z.object({
  page: z.number().int().min(1).max(21474836).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  sortBy: z.string().max(64).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  type: z.enum(["shipping", "billing", "both"]).optional(),
});
export function validateAddressRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? "Invalid address request";
    throw new ApiError(message, 400, { success: false, message, error: {
      code: "VALIDATION_ERROR", validationErrors: result.error.issues.map(issue => ({
        field: issue.path.join("."), message: issue.message,
      })),
    } });
  }
  return result.data;
}
