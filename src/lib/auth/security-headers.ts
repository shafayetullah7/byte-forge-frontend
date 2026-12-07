const BASELINE_CSP = "frame-ancestors 'none'; object-src 'none'; base-uri 'self'";

function apiOrigin(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return undefined;
    return url.origin;
  } catch {
    return undefined;
  }
}

/** Apply an enforced baseline without blocking Solid's inline hydration scripts.
 * A stricter candidate is opt-in and report-only until browser acceptance.
 */
export function applySecurityHeaders(headers: Headers, options: { apiBaseUrl: string; reportOnly?: boolean }): void {
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Content-Security-Policy", BASELINE_CSP);

  if (!options.reportOnly) return;
  const api = apiOrigin(options.apiBaseUrl);
  const apiSource = api ? " " + api : "";
  headers.set("Content-Security-Policy-Report-Only", [
    BASELINE_CSP,
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'" + apiSource,
    "form-action 'self'" + apiSource,
    "worker-src 'self' blob:",
    "frame-src 'none'",
  ].join("; "));
}
