import { applyRetryCookies, filterStorefrontRequestCookies, readCookie, USER_XSRF_COOKIE, USER_XSRF_HEADER } from "./request-cookies";
import { ApiError } from "./types";
import { readSuccessfulJson, readSuccessfulBody } from "./read-successful-response";
import { parseApiErrorResponse, readApiRetryMessage } from "./parse-api-error-response";
import { config } from "../config";
import { defaultAuthErrorConfig } from "./config";
import { getOidcLoginUrlFromLocation } from "../auth/login-redirect";
import { getRequestEvent } from "@solidjs/web";
import { refreshWithCsrfBootstrap, requireRefreshOutcome, type RefreshResult } from "./oidc-refresh";
import { withBrowserRefreshLock } from "./browser-refresh-lock";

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
  responseType?: "json" | "blob" | "text" | "void";
  unwrapData?: boolean; // If false, returns full response (with meta). Default: true
  /** @internal One-time CSRF bootstrap retry */
  csrfRetried?: boolean;
  /** @internal One-time OIDC refresh retry after 401 */
  authRefreshRetried?: boolean;
  /** Permit an excluded session check to recover without auth redirects. */
  recoverSession?: boolean;

  // Callbacks for specialized error handling
  /**
   * Called on 401 Unauthorized.
   * Return false to prevent the default redirect behavior.
   */
  onAuthError?: (error: ApiError) => void | boolean;
  /**
   * Called once for a terminal API, network or response-decoding failure.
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
  let url: URL;
  try {
    const base = new URL(baseURL);
    if (!["http:", "https:"].includes(base.protocol) || base.username || base.password || base.search || base.hash) {
      throw new Error("Invalid API base");
    }
    if (!base.pathname.endsWith("/")) base.pathname += "/";
    const path = endpoint.startsWith("/") ? endpoint.slice(1) : endpoint;
    // Only relative API paths may carry storefront credentials.
    if (!path || path.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(path) || /[\\\s]/.test(path) || path.includes("#")) {
      throw new Error("Invalid API endpoint");
    }
    url = new URL(path, base);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) {
      throw new Error("Invalid API destination");
    }
  } catch {
    throw new ApiError("Invalid API destination", 400);
  }

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }

  return url.toString();
};

/** Read cookies from the forwarded SSR header or the browser's cookie jar. */
function getUniversalCookie(name: string, headers?: Headers): string | undefined {
  const cookies = import.meta.env.SSR ? headers?.get("cookie") ?? "" : document.cookie;
  return readCookie(cookies, name);
}

function getUserXsrfToken(headers?: Headers): string | undefined {
  return getUniversalCookie(USER_XSRF_COOKIE, headers);
}

const OIDC_REFRESH_PATH = "/api/v1/user/auth/oidc/refresh";

/** Bound every API call so a stalled upstream cannot hang SSR or the browser. */
function requestSignal(signal?: AbortSignal | null): AbortSignal {
  const timeout = AbortSignal.timeout(import.meta.env.SSR ? config.api.timeout.server : config.api.timeout.client);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

let refreshInFlight: Promise<RefreshResult> | null = null;
let loginRedirectStarted = false;

async function postOidcRefresh(cookieHeader: string | null, event?: ReturnType<typeof getRequestEvent>): Promise<RefreshResult> {
  const refreshHeaders = new Headers();
  if (import.meta.env.SSR && cookieHeader) {
    const filtered = filterStorefrontRequestCookies(cookieHeader);
    if (filtered) refreshHeaders.set("cookie", filtered);
  }
  return refreshWithCsrfBootstrap({
    readToken: () => getUserXsrfToken(refreshHeaders),
    post: (token) => {
      if (token) refreshHeaders.set(USER_XSRF_HEADER, token);
      else refreshHeaders.delete(USER_XSRF_HEADER);
      return fetch(buildURL(config.api.baseUrl, OIDC_REFRESH_PATH), {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        redirect: "error",
        signal: requestSignal(),
        headers: new Headers(refreshHeaders),
      });
    },
    receive: async (response) => {
      if (!import.meta.env.SSR) return;
      applyRetryCookies(refreshHeaders, response);
      if (event) {
        try {
          const { propagateSetCookies } = await import("./api-client.server");
          await propagateSetCookies(event, response);
        } catch (error) {
          console.warn("[API] Failed to propagate cookies during SSR refresh", error);
        }
      }
    },
  });
}

async function refreshOidcSession(
  cookieHeader: string | null,
  event: ReturnType<typeof getRequestEvent>,
  scope: object | null,
): Promise<RefreshResult> {
  if (import.meta.env.SSR) {
    if (!scope) return postOidcRefresh(cookieHeader, event);
    const { coordinateRequestRefresh } = await import("./api-client.server");
    return coordinateRequestRefresh(scope, () => postOidcRefresh(cookieHeader, event));
  }
  if (!refreshInFlight) {
    refreshInFlight = withBrowserRefreshLock(() => postOidcRefresh(null)).finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/** Explicit refresh and request-triggered refresh share the same in-flight operation. */
export async function refreshSessionTokens(): Promise<null> {
  const event = import.meta.env.SSR ? getRequestEvent() : undefined;
  const result = await refreshOidcSession(event?.request.headers.get("cookie") ?? null, event, event?.request ?? null)
    .catch(() => { throw new ApiError("Session refresh is temporarily unavailable.", 503); });
  requireRefreshOutcome(result.response);
  return null;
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
async function fetchResponse(
  endpoint: string,
  options: Omit<FetchOptions, "responseType" | "unwrapData"> = {},
  scope?: object | null,
): Promise<Response> {
  const {
    params,
    strict = true,
    onAuthError,
    csrfRetried = false,
    authRefreshRetried = false,
    recoverSession = false,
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
  let event: ReturnType<typeof getRequestEvent>;
  if (import.meta.env.SSR) {
    const { getRequestEvent } = await import("@solidjs/web");
    try {
      event = getRequestEvent();
      // Only share refresh for the incoming request identity, never explicit credentials.
      if (scope === undefined) {
        scope = event && !headers.has("cookie") && !headers.has("Authorization") ? event.request : null;
      }
      if (event && !headers.has("cookie")) {
        const cookie = event.request.headers.get("cookie");
        if (cookie) headers.set("cookie", cookie);
      }
    } catch (e) {
      console.warn("[API] SSR event missing", e);
    }
  }

  // Never forward other application or admin cookies, including explicit SSR headers.
  if (import.meta.env.SSR) {
    const filtered = filterStorefrontRequestCookies(headers.get("cookie") ?? "");
    if (filtered) headers.set("cookie", filtered);
    else headers.delete("cookie");
  }

  // 2. Automatic Locale Injection
  const locale = getUniversalCookie("locale", headers) || "en";
  // Sanitize locale value to prevent invalid header characters
  const sanitizedLocale = locale.replace(/[^a-zA-Z0-9-_]/g, "");
  headers.set("x-locale", sanitizedLocale || "en");

  // 3. CSRF Protection (if token exists)
  const method = fetchOptions.method?.toUpperCase() || "GET";
  const isUnsafeMethod = !["GET", "HEAD", "OPTIONS"].includes(method);
  const canRetry = !(fetchOptions.body instanceof ReadableStream) && !fetchOptions.signal?.aborted;
  if (isUnsafeMethod) {
    const xsrfToken = getUserXsrfToken(headers);
    if (xsrfToken) headers.set(USER_XSRF_HEADER, xsrfToken);
  }

  // Cookie credentials must remain cookies so the API enforces its ambient
  // credential CSRF policy. Only explicitly supplied bearer headers are bearer auth.
  const explicitAuthorization = headers.has("Authorization");

  const makeRequest = (opts: RequestInit, currentHeaders: Headers) =>
    fetch(url, {
      ...opts,
      headers: new Headers(currentHeaders),
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      signal: requestSignal(opts.signal),
    });

  try {
    const response = await makeRequest(fetchOptions, headers);

    // 4. Hierarchical Error Handling
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => undefined);
      const errorData = parseApiErrorResponse(body, response.status);
      const apiError = new ApiError(errorData.message, response.status, errorData);

      // 4a. CSRF bootstrap retry (token may be issued on first 403 response)
      if (
        response.status === 403 &&
        isUnsafeMethod &&
        canRetry && !fetchOptions.signal?.aborted &&
        !csrfRetried
      ) {
        const csrfMessage = readApiRetryMessage(body);
        if (csrfMessage.includes("csrf")) {
          const previousToken = headers.get(USER_XSRF_HEADER);
          if (import.meta.env.SSR) applyRetryCookies(headers, response);
          if (import.meta.env.SSR && event) {
            try {
              const { propagateSetCookies } = await import("./api-client.server");
              await propagateSetCookies(event, response);
            } catch (e) {
              console.warn("[API] Failed to propagate cookies during SSR", e);
            }
          }

          const bootstrappedToken = getUserXsrfToken(headers);

          if (bootstrappedToken && bootstrappedToken !== previousToken) {
            headers.set(USER_XSRF_HEADER, bootstrappedToken);
            return fetchResponse(endpoint, {
              ...options,
              csrfRetried: true,
              headers,
            }, scope ?? null);
          }
        }
      }

      // 4b. Specific 401 Unauthorized Handling
      if (response.status === 401) {
        const isExcluded = defaultAuthErrorConfig.excludedEndpoints?.some((e) =>
          endpoint.includes(e)
        );

        const recoverExcludedCheck = recoverSession && endpoint === "/api/v1/user/auth/oidc-check" &&
          (!import.meta.env.SSR || Boolean(getUniversalCookie("bfRefreshToken", headers)));
        if ((!isExcluded || recoverExcludedCheck) && !explicitAuthorization && !authRefreshRetried && canRetry && !fetchOptions.signal?.aborted) {
          const refresh = await refreshOidcSession(headers.get("cookie"), event, scope ?? null)
            .catch(() => { throw new ApiError("Session refresh is temporarily unavailable.", 503); });
          if (fetchOptions.signal?.aborted) throw new ApiError("Request aborted", 0);
          if (refresh.response.ok) {
              if (import.meta.env.SSR) {
                for (const response of refresh.responses) applyRetryCookies(headers, response);
              }

              const newXsrf = getUserXsrfToken(headers);
              if (isUnsafeMethod && newXsrf) headers.set(USER_XSRF_HEADER, newXsrf);
              else headers.delete(USER_XSRF_HEADER);

              return fetchResponse(endpoint, {
                ...options,
                authRefreshRetried: true,
                headers,
              }, scope ?? null);
          }
          // Only a definitive refresh rejection may trigger the original 401 path.
          if (refresh.response.status !== 401) requireRefreshOutcome(refresh.response);
        }

        if (fetchOptions.signal?.aborted) throw new ApiError("Request aborted", 0);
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
                const { redirect } = await import("@solidjs/web");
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
            }
            throw apiError;
          }
        }
      }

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

    return response;
  } catch (error) {
    if (error instanceof Response || error instanceof ApiError) throw error;

    throw new ApiError(
      error instanceof Error ? error.message : "Network request failed",
      0
    );
  }
}

type JsonFetchOptions = Omit<FetchOptions, "responseType"> & { responseType?: "json" };
type BodyFetchOptions<T extends "blob" | "text" | "void"> =
  Omit<FetchOptions, "responseType" | "unwrapData"> & { responseType: T };

export function fetcher(endpoint: string, options: BodyFetchOptions<"blob">): Promise<Blob>;
export function fetcher(endpoint: string, options: BodyFetchOptions<"text">): Promise<string>;
export function fetcher(endpoint: string, options: BodyFetchOptions<"void">): Promise<void>;
export function fetcher<T = unknown>(endpoint: string, options?: JsonFetchOptions): Promise<T>;
export async function fetcher(endpoint: string, options: FetchOptions = {}): Promise<unknown> {
  const { responseType = "json", unwrapData = true, onError, ...requestOptions } = options;
  try {
    const response = await fetchResponse(endpoint, requestOptions);
    if (responseType === "json") return await readSuccessfulJson(response, unwrapData);
    return await readSuccessfulBody(response, responseType);
  } catch (error) {
    if (error instanceof ApiError) onError?.(error);
    throw error;
  }
}

export const api = fetcher;
