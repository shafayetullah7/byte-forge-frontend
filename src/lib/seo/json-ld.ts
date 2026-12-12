/** Serialize JSON-LD for an HTML script context, not arbitrary HTML.
 * Escape less-than so data cannot terminate the script element during SSR.
 */
export function serializeJsonLd(value: Record<string, unknown>): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
