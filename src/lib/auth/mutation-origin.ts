const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function parseOrigin(value: string, allowPath = false): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    if (url.username || url.password) return undefined;
    if (!allowPath && (url.pathname !== "/" || url.search || url.hash)) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

/** Browser mutation boundary; never trust forwarded host headers directly. */
export function allowsMutationOrigin(request: Request, publicOrigin?: string): boolean {
  if (SAFE_METHODS.has(request.method.toUpperCase())) return true;
  const target = publicOrigin === undefined
    ? parseOrigin(request.url, true)
    : parseOrigin(publicOrigin);
  if (!target) return false;

  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return false;

  const origin = request.headers.get("origin");
  if (origin !== null) return parseOrigin(origin) === target;

  const referer = request.headers.get("referer");
  if (referer !== null) return parseOrigin(referer, true) === target;

  // Modern browsers supply trustworthy Fetch Metadata even when referrer
  // policy suppresses both source URL headers. Missing all three fails closed.
  return site === "same-origin";
}
