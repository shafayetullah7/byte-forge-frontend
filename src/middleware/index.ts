/**
 * Authentication middleware for SolidStart.
 *
 * `bfAccessToken` is set on the API host (`:3005`), not the storefront.
 * Presence of that cookie on this origin is not a session. Protected routes
 * use `requireAuth` from `~/lib/auth/guards` (`oidc-check`).
 */
import { createMiddleware } from "@solidjs/start/middleware";

export default createMiddleware({
  onRequest: async (event) => {
    const pathname = new URL(event.request.url).pathname;
    // Private documents and server functions are not shared-cacheable.
    if (pathname === "/app" || pathname.startsWith("/app/") ||
        pathname === "/checkout" || pathname.startsWith("/checkout/") ||
        pathname.startsWith("/_server")) {
      event.response.headers.set("Cache-Control", "private, no-store");
    }
    event.locals.isAuthenticated = false;
    event.locals.sessionId = null;
  },
});
