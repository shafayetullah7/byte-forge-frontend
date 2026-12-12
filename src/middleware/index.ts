import type { StartMiddleware } from "@solidjs/vite-plugin";
import routes from "virtual:file-routes";
import { createAPIHandler } from "filesystem-routing/api";
import { authApi } from "~/lib/api/endpoints/user/auth.api";
import { isProtectedDocumentPath } from "~/lib/auth/protected-path";
import { requiresPrivateResponse } from "~/lib/auth/private-response";
import { allowsMutationOrigin } from "~/lib/auth/mutation-origin";
import { applySecurityHeaders } from "~/lib/auth/security-headers";
import { config } from "~/lib/config";
import { verifySession } from "~/lib/auth/session-verification";
import { ApiError } from "~/lib/api/types";
import { getOidcLoginUrl, getOidcLoginUrlFromLocation } from "~/lib/auth/login-redirect";
import { safeReturnTo } from "~/lib/auth/return-to";
import { shouldAutoRedirectToOidcLogin } from "~/lib/auth/oidc-error";

function securedHeaders(initial?: HeadersInit): Headers {
  const headers = new Headers(initial);
  applySecurityHeaders(headers, {
    apiBaseUrl: config.api.baseUrl,
    reportOnly: process.env.BYTE_FORGE_CSP_REPORT_ONLY === "true",
  });
  return headers;
}

function redirectDocument(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: securedHeaders({ Location: location, "Cache-Control": "private, no-store" }),
  });
}

// Enforce document-level authentication before SSR. RPC and mutation
// authorization remains the responsibility of the API and server functions.
const middleware: StartMiddleware = async (event, next) => {
  event.locals.isAuthenticated = false;
  event.locals.sessionId = null;
  delete event.locals.verifiedPageSession;
  const request = event.request;
  const url = new URL(request.url);
  applySecurityHeaders(event.response.headers, {
    apiBaseUrl: config.api.baseUrl,
    reportOnly: process.env.BYTE_FORGE_CSP_REPORT_ONLY === "true",
  });
  // Protect credential-bearing documents and RPC responses before streaming.
  if (requiresPrivateResponse(url.pathname, request.headers)) {
    event.response.headers.set("Cache-Control", "private, no-store");
  }
  // The API transport synthesizes XSRF from cookies during SSR. Establish
  // browser request provenance before any RPC or application route can run.
  if (!allowsMutationOrigin(request, process.env.BYTE_FORGE_PUBLIC_ORIGIN)) {
    return new Response("Invalid request origin.", {
      status: 403,
      headers: securedHeaders({ "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" }),
    });
  }
  if (request.method !== "GET" && request.method !== "HEAD") return next();

  const pathname = url.pathname.replace(/\/+$/, "").toLowerCase() || "/";
  if (pathname === "/dashboard") return redirectDocument("/app");
  if (pathname === "/login" && shouldAutoRedirectToOidcLogin(url.searchParams.get("oidc_error"))) {
    return redirectDocument(getOidcLoginUrl(safeReturnTo(url.searchParams.get("returnTo"))));
  }

  if (isProtectedDocumentPath(pathname)) {
    try {
      const headers = new Headers();
      const cookie = request.headers.get("cookie");
      if (cookie) headers.set("cookie", cookie);
      const user = await verifySession(() => authApi.oidcCheck(headers));
      if (!user?.id) return redirectDocument(getOidcLoginUrlFromLocation(url.pathname, url.search));
      event.locals.verifiedPageSession = user;
      event.locals.isAuthenticated = true;
    } catch (error) {
      if (error instanceof Response) throw error;
      if (error instanceof ApiError && error.statusCode === 403) {
        return new Response("Access to this account is forbidden.", {
          status: 403,
          headers: securedHeaders({ "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" }),
        });
      }
      console.error("[auth middleware] Session verification unavailable", error instanceof ApiError ? error.statusCode : "unknown");
      return new Response("Service temporarily unavailable. Please try again.", {
        status: 503,
        headers: securedHeaders({ "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" }),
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
