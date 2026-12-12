import { getSetCookies } from "./response-cookies";

export const USER_XSRF_COOKIE = "bf-xsrf-token";
export const USER_XSRF_HEADER = "X-XSRF-TOKEN";

const RETRY_COOKIE_NAMES = new Set([
  USER_XSRF_COOKIE,
  "bfAccessToken",
  "bfRefreshToken",
  "guestToken",
]);

const REQUEST_COOKIE_NAMES = new Set([...RETRY_COOKIE_NAMES, "locale"]);

// Include legacy and PKCE cookie clearing emitted by explicit local logout.
const RESPONSE_COOKIE_NAMES = new Set([
  ...RETRY_COOKIE_NAMES,
  "bfIdToken",
  "bfOidcVerifier",
  "bfOidcState",
  "bfOidcNonce",
  "bfOidcReturnTo",
]);

function cookieName(pair: string): string {
  const separator = pair.indexOf("=");
  return separator > 0 ? pair.slice(0, separator) : "";
}

/** Keep only the cookies the storefront API actually needs. */
export function filterStorefrontRequestCookies(header: string): string {
  return header.split(";").map(pair => pair.trim())
    .filter(pair => REQUEST_COOKIE_NAMES.has(cookieName(pair))).join("; ");
}

export function isStorefrontResponseCookie(header: string): boolean {
  return RESPONSE_COOKIE_NAMES.has(cookieName(header.split(";")[0]?.trim() ?? ""));
}

export function readCookie(cookieHeader: string, name: string): string | undefined {
  const prefix = name + "=";
  const pair = cookieHeader.split(";").map(part => part.trim()).find(part => part.startsWith(prefix));
  return pair?.slice(prefix.length);
}

/** Apply only storefront session cookies to an SSR retry's own request headers.
 * The browser instead relies on its native cookie jar. Keep raw cookie values
 * unchanged and do not replay response cookie attributes as request cookies.
 */
export function applyRetryCookies(headers: Headers, response: Response): void {
  for (const cookie of getSetCookies(response)) {
    const pair = cookie.split(";")[0]?.trim() ?? "";
    const separator = pair.indexOf("=");
    if (separator < 1) continue;
    const name = pair.slice(0, separator);
    if (!RETRY_COOKIE_NAMES.has(name)) continue;
    const value = pair.slice(separator + 1);
    const prefix = name + "=";
    const pairs = (headers.get("cookie") ?? "").split(";")
      .map(part => part.trim())
      .filter(part => part && !part.startsWith(prefix));
    if (value) pairs.push(pair);
    if (pairs.length) headers.set("cookie", pairs.join("; "));
    else headers.delete("cookie");
  }
}
