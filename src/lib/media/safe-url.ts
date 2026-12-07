function hasUnsafeUrlCharacters(value: string): boolean {
  if (value.includes("\\") || /\s/.test(value)) return true;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

/** Validate externally supplied URLs before assigning them to browser sinks.
 * Preserve the original string, including signed query parameters.
 */
export function safeWebUrl(value: string | null | undefined, httpsOnly = false): string | undefined {
  if (!value || hasUnsafeUrlCharacters(value) || !/^https?:\/\//i.test(value)) return undefined;
  try {
    const url = new URL(value);
    if (url.username || url.password) return undefined;
    if (url.protocol !== "https:" && (httpsOnly || url.protocol !== "http:")) return undefined;
    return value;
  } catch {
    return undefined;
  }
}

export function safeLocalPath(value: string | null | undefined): string | undefined {
  if (!value?.startsWith("/") || value.startsWith("//") || hasUnsafeUrlCharacters(value)) return undefined;
  return value;
}

/** Remote image data must be HTTP(S), or a root-relative local asset. */
export function safeMediaUrl(value: string | null | undefined): string | undefined {
  return safeLocalPath(value) ?? safeWebUrl(value);
}
