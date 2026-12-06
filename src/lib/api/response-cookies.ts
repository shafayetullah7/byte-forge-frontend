/** Read individual Set-Cookie fields without corrupting Expires attributes.
 * Browsers intentionally hide Set-Cookie from fetch responses. Never attempt
 * to reconstruct cookie boundaries from a combined header.
 */
export function getSetCookies(response: Response): string[] {
  return typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [];
}
