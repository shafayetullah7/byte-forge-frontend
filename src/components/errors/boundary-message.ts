/** Preserve error messages without treating Solid's error accessor as an Error. */
export function boundaryErrorMessage(value: unknown): string | undefined {
  if (value instanceof Error) return value.message;
  if (typeof value === "object" && value !== null && "message" in value && typeof value.message === "string") return value.message;
  return typeof value === "string" ? value : undefined;
}
