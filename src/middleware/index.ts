import type { StartMiddleware } from "@solidjs/vite-plugin";
import routes from "virtual:file-routes";
import { createAPIHandler } from "filesystem-routing/api";
import { authApi } from "~/lib/api/endpoints/user/auth.api";
import { ApiError } from "~/lib/api/types";
import { getOidcLoginUrl, getOidcLoginUrlFromLocation } from "~/lib/auth/login-redirect";
import { safeReturnTo } from "~/lib/auth/return-to";
import { shouldAutoRedirectToOidcLogin } from "~/lib/auth/oidc-error";

function redirectDocument(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: { Location: location, "Cache-Control": "private, no-store" },
  });
}

// Enforce document-level authentication before SSR. RPC and mutation
// authorization remains the responsibility of the API and server functions.
const middleware: StartMiddleware = async (event, next) => {
  event.locals.isAuthenticated = false;
  event.locals.sessionId = null;
  const request = event.request;
  if (request.method !== "GET" && request.method !== "HEAD") return next();

  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, "").toLowerCase() || "/";
  if (pathname === "/dashboard") return redirectDocument("/app");
  if (pathname === "/login" && shouldAutoRedirectToOidcLogin(url.searchParams.get("oidc_error"))) {
    return redirectDocument(getOidcLoginUrl(safeReturnTo(url.searchParams.get("returnTo"))));
  }

  if (pathname === "/app" || pathname.startsWith("/app/")) {
    try {
      const headers = new Headers();
      const cookie = request.headers.get("cookie");
      if (cookie) headers.set("cookie", cookie);
      const user = await authApi.oidcCheck(headers);
      if (!user?.id) return redirectDocument(getOidcLoginUrlFromLocation(url.pathname, url.search));
      event.locals.verifiedPageSession = user;
      event.locals.isAuthenticated = true;
    } catch (error) {
      if (error instanceof ApiError && [401, 403].includes(error.statusCode)) {
        return redirectDocument(getOidcLoginUrlFromLocation(url.pathname, url.search));
      }
      console.error("[auth middleware] Session verification unavailable", error instanceof ApiError ? error.statusCode : "unknown");
      return new Response("Service temporarily unavailable. Please try again.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
      });
    }
    event.response.headers.set("Cache-Control", "private, no-store");
  }
  return next();
};

const dispatchRoute = createAPIHandler(routes);
const apiRoutes: StartMiddleware = (event, next) =>
  dispatchRoute(event.request, () => next());

export default [middleware, apiRoutes];
