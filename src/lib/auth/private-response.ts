import { readCookie } from "~/lib/api/request-cookies";
import { isProtectedDocumentPath } from "./protected-path";

const PRIVATE_COOKIE_NAMES = ["bfAccessToken", "bfRefreshToken", "guestToken"] as const;

/** Credential-bearing documents and RPC responses must never enter a shared cache. */
export function requiresPrivateResponse(pathname: string, headers: Headers): boolean {
  if (isProtectedDocumentPath(pathname) || headers.has("authorization")) return true;
  const cookies = headers.get("cookie") ?? "";
  return PRIVATE_COOKIE_NAMES.some(name => readCookie(cookies, name) !== undefined);
}
