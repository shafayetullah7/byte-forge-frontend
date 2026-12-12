# Frontend API Conventions

## Shared Transport
- All internal API calls go through `lib/api/api-client.ts` (`fetcher`).
- Use `buildURL` + `params` options instead of manual query string construction.
- Preserve shared auth/csrf/locale behavior.

## Cross-Domain Cookie Auth
- Browser and SSR requests use `credentials: "include"`.
- User mutations require the `bf-xsrf-token` cookie and matching `X-XSRF-TOKEN` header (injected automatically by `fetcher`).
- OIDC session cookies (`bfAccessToken`, `bfRefreshToken`) are set on the API host (`VITE_API_BASE_URL`). Guest cart uses `guestToken`.
- After login or first API visit, ensure CSRF and guest cookies are present before calling protected `POST`/`PUT`/`PATCH`/`DELETE` routes.
- `403` with an invalid CSRF message is not an auth logout case; the client retries once after bootstrapping the CSRF cookie from the API response.

## Endpoint Module Structure
- Keep feature APIs under `lib/api/endpoints/<domain>/`.
- Typical organization:
  - `*.api.ts` for request functions
  - `*.types.ts` for contracts
  - `*.actions.ts` for route action wrappers (if used)
  - `index.ts` for barrel exports

## Read vs Write
- Reads:
  - `query(...)` + Solid 2 async `createMemo(...)`
- Writes:
  - `action(...)` + `useAction/useSubmission`
- Do not perform state-changing requests in read queries. Read-only POST quotes are permitted when the backend contract requires them.
- Refresh dependent query families on the client after a confirmed mutation. Use the base `.key` for all parameter variants and `.keyFor(...)` for an exact entry. Use `refreshQueryKeys` for grouped refreshes; a read failure must not recast an acknowledged write as failed.
- Discard the client query cache after acknowledged local logout; federated logout performs a full document navigation. Do not claim cross-tab isolation without integration tests.

## Response Handling
- Respect `unwrapData` behavior where endpoints return envelope + meta.
- Map API error responses through `ApiError`.
- Keep endpoint signatures typed and stable. Parse untrusted responses with endpoint-specific Zod schemas for critical data; use the shared `normalizeApiError` for action failures, preserving redirect control flow.
- Verify backend behavior against `byte-forge-backend/dev`, not historical feature branches.

## Auth and 401 Handling
- Honor `strict` behavior and optional auth error hooks from fetcher options.
- Do not implement custom route-level auth redirects that conflict with centralized behavior.

## SSR and Locale
- Keep SSR cookie forwarding and locale header injection intact.
- Avoid direct browser-only assumptions inside shared API helpers.
