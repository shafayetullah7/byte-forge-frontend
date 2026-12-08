import { assertRefreshResponse, refreshUnavailable } from "../auth/session-errors";
import { createRefreshCoordinator, refreshAcrossTabs } from "./refresh-coordinator";
import { getSetCookies } from "./response-cookies";
import { ApiError } from "./types";
import { config } from "../config";
import { defaultAuthErrorConfig } from "./config";
import { getOidcLoginUrlFromLocation } from "../auth/login-redirect";
import { getRequestEvent } from "solid-js/web";

function resolveOidcLoginRedirectUrl(): string {
  if (import.meta.env.SSR) {
    const event = getRequestEvent();
    if (event?.request.url) {
      const { pathname, search } = new URL(event.request.url);
      return getOidcLoginUrlFromLocation(pathname, search);
    }
    return getOidcLoginUrlFromLocation("/", "");
  }

  return getOidcLoginUrlFromLocation(
    window.location.pathname,
    window.location.search,
  );
}

/**
 * Request options for API calls
 */
export interface FetchOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
  strict?: boolean; // If true, redirects to /login on 401. Default: true
  responseType?: "json" | "blob" | "text";
  unwrapData?: boolean; // If false, returns full response (with meta). Default: true
  /** @internal One-time CSRF bootstrap retry */
  csrfRetried?: boolean;
  /** @internal One-time OIDC refresh retry after 401 */
  authRefreshRetried?: boolean;

  // Callbacks for specialized error handling
  /**
   * Called on 401 Unauthorized.
   * Return false to prevent the default redirect behavior.
   */
  onAuthError?: (error: ApiError) => void | boolean;
  /**
   * Called on any non-2xx response.
   */
  onError?: (error: ApiError) => void;
}

/**
 * Build URL with query parameters
 */
export const buildURL = (
  baseURL: string,
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined>
): string => {
  const base = baseURL.endsWith("/") ? baseURL : `${baseURL}/`;
  const path = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
  const url = new URL(path, base);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }

  return url.toString();
};

/**
 * Utility to extract a cookie from a cookie string
 */
function getCookieFromStr(cookieStr: string, name: string): string | undefined {
  if (!cookieStr) return undefined;
  const regex = new RegExp(`(?:^|;\\s*)${name}=([^;]*)`);
  const match = cookieStr.match(regex);
  return match ? match[1] : undefined;
}

/**
 * Universal cookie getter (Works in Browser and during SSR)
 */
function getUniversalCookie(
  name: string,
  headers?: Headers
): string | undefined {
  if (!import.meta.env.SSR) {
    return getCookieFromStr(document.cookie, name);
  }

  if (headers) {
    const cookieHeader = headers.get("cookie");
    if (cookieHeader) return getCookieFromStr(cookieHeader, name);
  }

  return undefined;
}

function getUserXsrfToken(headers?: Headers): string | undefined {
  return getUniversalCookie("bf-xsrf-token", headers);
}

function extractCookieValue(
  setCookies: string[],
  name: string
): string | undefined {
  for (const cookie of setCookies) {
    const match = cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
    if (match) return match[1];
  }
  return undefined;
}

const OIDC_REFRESH_PATH = "/api/v1/user/auth/oidc/refresh";

const refreshCoordinator = createRefreshCoordinator<Response>();
let loginRedirectStarted = false;

function postOidcRefresh(cookieHeader: string | null, sourceHeaders: Headers): Promise<Response> {
  const refreshHeaders = new Headers();
  if (cookieHeader) refreshHeaders.set("cookie", cookieHeader);
  for (const name of ["origin", "referer", "user-agent"]) {
    const value = sourceHeaders.get(name);
    if (value) refreshHeaders.set(name, value);
  }
  const xsrf = getUserXsrfToken(refreshHeaders);
  if (xsrf) refreshHeaders.set("X-XSRF-TOKEN", xsrf);
  return fetch(`${config.api.baseUrl}${OIDC_REFRESH_PATH}`, {
    method: "POST",
    credentials: "include",
    headers: refreshHeaders,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(import.meta.env.SSR ? config.api.timeout.server : config.api.timeout.client),
  });
}

function refreshOidcSession(cookieHeader: string | null, headers: Headers, request?: object): Promise<Response> {
  return refreshCoordinator.run(import.meta.env.SSR, request, cookieHeader ?? "", () => {
    const refresh = () => postOidcRefresh(cookieHeader, headers);
    if (import.meta.env.SSR || typeof navigator === "undefined" || !navigator.locks) return refresh();
    return refreshAcrossTabs(
      (operation) => navigator.locks.request("byte-forge-oidc-refresh", { signal: AbortSignal.timeout(config.api.timeout.client) }, operation),
      () => fetch(`${config.api.baseUrl}/api/v1/user/auth/oidc-check`, {
        credentials: "include",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(config.api.timeout.client),
      }),
      refresh,
      (response) => response.status,
    );
  });
}

function appendCookieHeader(
  headers: Headers,
  name: string,
  value: string
): void {
  const existing = headers.get("cookie") || "";
  const stripped = existing
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith(`${name}=`))
    .join("; ");
  headers.set("cookie", stripped ? `${stripped}; ${name}=${value}` : `${name}=${value}`);
}

/**
 * Global functional fetcher
 *
 * Features:
 * - SSR Cookie Handling: Automatically injects cookies from RequestEvent on server.
 * - 401 Rerouting: Idiomatic SolidStart redirect on unauthorized.
 * - Multi-Locale Support: Automatically injects x-locale header.
 * - Flexible Hooks: Supports request-level and global error callbacks.
 */
export async function fetcher<T>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const {
    params,
    strict = true,
    responseType = "json",
    unwrapData = true,
    onAuthError,
    onError,
    csrfRetried = false,
    authRefreshRetried = false,
    ...fetchOptions
  } = options;

  const baseURL = config.api.baseUrl;
  const url = buildURL(baseURL, endpoint, params);

  const headers = new Headers(fetchOptions.headers || {});

  if (
    !headers.has("Content-Type") &&
    !(fetchOptions.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }

  // 1. SSR Context & Cookie Injection
  let event: any;
  if (import.meta.env.SSR) {
    const { getRequestEvent } = await import("solid-js/web");
    try {
      event = getRequestEvent();
      if (event) {
        for (const name of ["cookie", "origin", "referer", "user-agent"]) {
          const value = event.request.headers.get(name);
          if (value && !headers.has(name)) headers.set(name, value);
        }
      }
    } catch (e) {
      console.warn("[API] SSR event missing", e);
    }
  }

  // 2. Automatic Locale Injection
  const locale = getUniversalCookie("locale", headers) || "en";
  // Sanitize locale value to prevent invalid header characters
  const sanitizedLocale = locale.replace(/[^a-zA-Z0-9-_]/g, "");
  headers.set("x-locale", sanitizedLocale || "en");

  // 3. CSRF Protection (if token exists)
  const method = fetchOptions.method?.toUpperCase() || "GET";
  const stateChangingMethods = ["POST", "PUT", "DELETE", "PATCH"];
  if (stateChangingMethods.includes(method)) {
    const xsrfToken =
      getUserXsrfToken(headers) ?? getUniversalCookie("bf-xsrf-token", headers);
    if (xsrfToken) headers.set("X-XSRF-TOKEN", xsrfToken);
  }

  const oidcAccessToken = getUniversalCookie("bfAccessToken", headers);
  if (oidcAccessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${oidcAccessToken}`);
  }

  const makeRequest = (opts: RequestInit, currentHeaders: Headers) =>
    fetch(url, {
      ...opts,
      headers: currentHeaders,
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      signal: opts.signal ? AbortSignal.any([opts.signal, AbortSignal.timeout(import.meta.env.SSR ? config.api.timeout.server : config.api.timeout.client)]) : AbortSignal.timeout(import.meta.env.SSR ? config.api.timeout.server : config.api.timeout.client),
    });

  try {
    const response = await makeRequest(fetchOptions, headers);

    // 4. Hierarchical Error Handling
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const apiError = new ApiError(
        errorData.message || `API Error: ${response.status}`,
        response.status,
        errorData
      );

      // 4a. CSRF bootstrap retry (token may be issued on first 403 response)
      if (
        response.status === 403 &&
        stateChangingMethods.includes(method) &&
        !csrfRetried
      ) {
        const csrfMessage = String(
          errorData.message || errorData.error || ""
        ).toLowerCase();
        if (csrfMessage.includes("csrf")) {
          const setCookies = getSetCookies(response);
          if (import.meta.env.SSR && event) {
            try {
              const { propagateSetCookies } = await import("./api-client.server");
              await propagateSetCookies(event, response);
            } catch (e) {
              console.warn("[API] Failed to propagate cookies during SSR", e);
            }
          }

          const bootstrappedToken =
            extractCookieValue(setCookies, "bf-xsrf-token") ??
            getUserXsrfToken(headers);

          if (bootstrappedToken && (extractCookieValue(setCookies, "bf-xsrf-token") || !import.meta.env.SSR)) {
            appendCookieHeader(headers, "bf-xsrf-token", bootstrappedToken);
            headers.set("X-XSRF-TOKEN", bootstrappedToken);
            return fetcher<T>(endpoint, {
              ...options,
              csrfRetried: true,
              headers,
            });
          }
        }
      }

      // 4b. Specific 401 Unauthorized Handling
      if (response.status === 401) {
        const isExcluded = defaultAuthErrorConfig.excludedEndpoints?.some((e) =>
          endpoint.includes(e)
        );

        const isSessionProbe = endpoint === '/api/v1/user/auth/oidc-check' && Boolean(getUserXsrfToken(headers));
        if ((!isExcluded || isSessionProbe) && !authRefreshRetried && getUserXsrfToken(headers)) {
          try {
            if (import.meta.env.SSR) {
              const { canForwardCookies } = await import("./api-client.server");
              if (!canForwardCookies(event)) throw refreshUnavailable(new Error("Cannot forward refreshed cookies"));
            }
            const refreshResponse = await refreshOidcSession(
              headers.get("cookie"),
              headers,
              event?.request,
            );
            assertRefreshResponse(refreshResponse);
            if (refreshResponse.ok) {
              if (import.meta.env.SSR && event) {
                const { propagateSetCookies } = await import("./api-client.server");
                await propagateSetCookies(event, refreshResponse);
              }

              const setCookies = getSetCookies(refreshResponse);
              const newRefresh = extractCookieValue(setCookies, "bfRefreshToken");
              if (newRefresh) appendCookieHeader(headers, "bfRefreshToken", newRefresh);
              const newAccess =
                extractCookieValue(setCookies, "bfAccessToken") ??
                getUniversalCookie("bfAccessToken", headers);
              if (newAccess) {
                appendCookieHeader(headers, "bfAccessToken", newAccess);
                headers.set("Authorization", `Bearer ${newAccess}`);
              }

              const newXsrf =
                extractCookieValue(setCookies, "bf-xsrf-token") ??
                getUserXsrfToken(headers);
              if (newXsrf) {
                appendCookieHeader(headers, "bf-xsrf-token", newXsrf);
                if (stateChangingMethods.includes(method)) headers.set("X-XSRF-TOKEN", newXsrf);
              }

              return fetcher<T>(endpoint, {
                ...options,
                authRefreshRetried: true,
                headers,
              });
            }
          } catch (error) {
            // A transient issuer failure is not proof of an expired session.
            throw refreshUnavailable(error);
          }
        }

        if (!isExcluded) {
          // 1. Request-level hook
          const preventDefault = onAuthError?.(apiError) === false;

          // 2. Global hook
          defaultAuthErrorConfig.onAuthError?.(endpoint, apiError);

          // 3. Storage Cleanup (if configured)
          if (
            defaultAuthErrorConfig.clearStorageOnAuthError &&
            !import.meta.env.SSR
          ) {
            const keys = defaultAuthErrorConfig.storageKeysToClear || [];
            keys.forEach((k) => {
              localStorage.removeItem(k);
              sessionStorage.removeItem(k);
            });
          }

          // 4. Default Action (Redirect)
          if (strict && !preventDefault) {
            const loginUrl = resolveOidcLoginRedirectUrl();
            if (import.meta.env.SSR) {
              try {
                const { redirect } = await import("@solidjs/router");
                throw redirect(loginUrl);
              } catch (e) {
                if (e instanceof Response) throw e;
                // During SSR streaming (e.g., inside createAsync),
                // response headers may already be sent. redirect() will
                // fail with ERR_HTTP_HEADERS_SENT. Fall through to
                // throw the ApiError, which ErrorBoundary handles.
                throw apiError;
              }
            } else if (!loginRedirectStarted) {
              loginRedirectStarted = true;
              window.location.href = loginUrl;
              throw apiError;
            } else {
              throw apiError;
            }
          }
        }
      }

      // 4c. General Error Hooks
      onError?.(apiError);
      throw apiError;
    }

    // 5. SSR Cookie Propagation (Safety First)
    if (import.meta.env.SSR && event) {
      try {
        const { propagateSetCookies } = await import("./api-client.server");
        await propagateSetCookies(event, response);
      } catch (e) {
        console.warn("[API] Failed to propagate cookies during SSR", e);
      }
    }

    if (response.status === 204) return {} as T;

    // 6. Polymorphic Body Parsing
    if (responseType === "blob") {
      return (await response.blob()) as unknown as T;
    }

    if (responseType === "text") {
      return (await response.text()) as unknown as T;
    }

    // Default to JSON with automatic unwrapping
    const result = await response.json().catch(() => ({}));

    if (unwrapData === false) {
      return result as T;
    }

    if (
      result &&
      typeof result === "object" &&
      "success" in result &&
      "data" in result
    ) {
      return result.data as T;
    }

    return result as T;
  } catch (error) {
    if (error instanceof Response || error instanceof ApiError) throw error;

    throw new ApiError(
      error instanceof Error ? error.message : "Network request failed",
      0
    );
  }
}

export const api = fetcher;
