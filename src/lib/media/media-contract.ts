import { z } from "zod";
import { ApiError } from "~/lib/api/types";

export const MAX_MEDIA_BYTES = 3 * 1024 * 1024;
export const MAX_MEDIA_MB = 3;
export const IMAGE_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export const DOCUMENT_UPLOAD_TYPES = [...IMAGE_UPLOAD_TYPES, "application/pdf"] as const;
export const allowedMediaMimeTypes = [
  ...IMAGE_UPLOAD_TYPES, "image/svg+xml", "video/mp4", "video/webm", "video/ogg",
  "audio/mpeg", "audio/wav", "audio/ogg", "audio/webm", "application/pdf",
  "application/msword", "application/vnd.ms-excel", "application/vnd.ms-powerpoint", "text/plain",
] as const;
export const mediaIdSchema = z.string().uuid();
export const mediaResponseSchema = z.object({
  id: mediaIdSchema,
  fileName: z.string().min(1).max(255),
  mimeType: z.enum(allowedMediaMimeTypes),
  size: z.number().int().positive().max(MAX_MEDIA_BYTES),
  url: z.string().url().refine(value => value.startsWith("https://")),
  createdAt: z.string(),
  updatedAt: z.string(),
  usesCount: z.number().int().nonnegative(),
  uses: z.array(z.object({ table: z.string(), recordId: z.string() })).nullable(),
});
export function effectiveMediaLimitMB(requested = MAX_MEDIA_MB): number {
  return Number.isFinite(requested) && requested > 0 ? Math.min(requested, MAX_MEDIA_MB) : MAX_MEDIA_MB;
}
export function validateMediaFile(file: Pick<File, "name" | "type" | "size">, allowedTypes: readonly string[] = allowedMediaMimeTypes, maxSizeMB = MAX_MEDIA_MB): void {
  if (!allowedTypes.includes(file.type)) throw new ApiError("File type is not allowed", 400);
  if (!file.name.trim() || file.name.length > 255) throw new ApiError("Invalid file name", 400);
  if (!Number.isSafeInteger(file.size) || file.size <= 0 || file.size > effectiveMediaLimitMB(maxSizeMB) * 1024 * 1024) {
    throw new ApiError(`File must be between 1 byte and ${effectiveMediaLimitMB(maxSizeMB)} MiB`, 400);
  }
}
export function validateMediaId(id: string): string {
  if (!mediaIdSchema.safeParse(id).success) throw new ApiError("Invalid media identifier", 400);
  return id;
}
export function parseMediaResponse(value: unknown) {
  const result = mediaResponseSchema.safeParse(value);
  if (!result.success) throw new ApiError("Invalid media upload response", 502);
  return result.data;
}
