/** Validate externally supplied URLs before assigning them to browser sinks.
 * Preserve the original string, including signed query parameters.
 */
export function safeWebUrl(value: string | null | undefined, httpsOnly = false): string | undefined {
  if (!value || /[\\\s\u0000-\u001f\u007f]/.test(value) || !/^https?:\/\//i.test(value)) return undefined;
  try {
    const url = new URL(value);
    if (url.username || url.password) return undefined;
    if (url.protocol !== "https:" && (httpsOnly || url.protocol !== "http:")) return undefined;
    return value;
  } catch {
    return undefined;
  }
}

/** Remote image data must be HTTP(S), or a root-relative local asset. */
export function safeMediaUrl(value: string | null | undefined): string | undefined {
  if (value?.startsWith("/") && !value.startsWith("//") && !/[\\\s\u0000-\u001f\u007f]/.test(value)) return value;
  return safeWebUrl(value);
}
