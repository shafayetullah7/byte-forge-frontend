import { z } from "zod";
import { ApiError } from "~/lib/api/types";

export const wishlistVariantIdSchema = z.string().uuid();
export const followShopSlugSchema = z.string().trim().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const shopFollowIntentSchema = z.object({
  slug: followShopSlugSchema,
  follow: z.boolean(),
});

export function validateFavoriteRequest<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const message = result.error.issues[0]?.message ?? "Invalid favorites request";
    throw new ApiError(message, 400, { success: false, message, error: { code: "VALIDATION_ERROR" } });
  }
  return result.data;
}
