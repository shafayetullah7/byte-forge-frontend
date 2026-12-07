# Phase 5 — Frontend API and backend contract review

## 5.0 Evidence baseline (2026-12-07)

Frontend: [90d4c54](https://github.com/shafayetullah7/byte-forge-frontend/commit/90d4c54630a697670bdb008b39fa4b1e0abe43fd), branch `refactor/solid2-app-migration`. [CI 47783605577](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47783605577) passed strict lint (0/0), both compilers, 199 tests in 40 suites, architecture, security, production build, SSR/browser and container verification. The optional consolidated dependency candidate remains blocked by release age.

Backend: [aff2209](https://github.com/shafayetullah7/byte-forge-backend/commit/aff22097e1108b310607f5e4728c12c7d4ee4f66), branch `refactor/backend-cleanup`. Chosen as the latest cleanup line, not a production merge target. [Backend release readiness](https://github.com/shafayetullah7/byte-forge-backend/blob/aff22097e1108b310607f5e4728c12c7d4ee4f66/docs/release-readiness.md) records 233 operations, zero removed historical operations, 225 structural differences (not proven breaks). Frontend endpoint inventory and backend controller trees inspected; full endpoint-by-endpoint matching is not yet complete.

## 5.1 Address pagination

Confirmed against BuyerAddressesController, PaginationParamsSchema, ResponseService and UserAddressRepository: default limit 10, maximum 100, response `meta.pages`, empty results have 0 pages, type both means no filter, stable createdAt/id ordering. Previous fetcher unwrapped metadata; checkout and address management assumed complete lists. Fetch up to 100 records per page, follow metadata, fail explicitly beyond 100 pages (10,000 records), preserve explicitly paginated callers and shipping/billing filters. Address management derives tabs from the complete list so counts do not change when selecting a tab. Checkout already requests shipping addresses and receives the full list without changing its public interface. Concurrent list mutations can still affect offset pagination; no snapshot consistency is claimed. New regression tests cover multi-page results, default address beyond the first page, empty result, explicit pagination and invalid metadata. CI pending.

## Remaining sequence

- 5.2 Canonical CSRF retry cookies: confirmed current transport reads bf-xsrf-token first but appends userXsrfToken only during SSR bootstrap/refresh. Review backend guard and refresh cookie contract, preserve request isolation and test rotation/retries without weakening guards.
- 5.3 Transport contract: inspect Blob/text double assertions, 204 semantics, malformed response behavior, error envelopes and legacy totalPages versus pages. Do not change all callers blindly.
- 5.4 Match actual frontend endpoints/methods/DTOs to backend controllers and runtime schema changes, prioritized by checkout, account, seller mutations and public reads. Distinguish documented schema differences from runtime incompatibilities.
- 5.5 Verify cross-repository integration using isolated fixtures; live provider and production verification remain separate. No merge/deployment in this phase.

Source: backend release-readiness R1/R2 and source controllers/schemas, not assumed production behavior. Admin client is out of scope for this storefront branch.

## 5.2 Canonical CSRF retry compatibility

Backend source at aff2209: `src/libs/security/csrf.ts` accepts only `bf-xsrf-token` matching `X-XSRF-TOKEN`; `GuestTokenMiddleware` can issue canonical CSRF and guest cookies; `CookieService.setOidcSessionCookies` rotates access, refresh and CSRF cookies; OIDC refresh is CSRF guarded and clears session cookies on failure. The storefront now uses only the canonical CSRF name, applies the backend's returned session/guest cookies to the current SSR retry headers, does not synthesize browser Cookie headers, retries CSRF once only after the token changes, forwards refresh cookies including terminal failure cookies when the SSR response is writable, and follows the backend's unsafe-method definition. No guard was weakened. Four regression tests exercise canonical precedence, rotation, isolation between independent header instances, clearing and SSR response propagation. Actual browser and SSR end-to-end auth flows and concurrent requests with a rotating refresh token are not established by these unit tests; those remain integration acceptance work. Refresh itself receiving a CSRF bootstrap challenge and shared SSR request-wide coordination remain to be evaluated, not claimed fixed. Production cookie domain configuration must enable the storefront to receive and read the canonical token; no deployment changes. Fresh CI pending.
