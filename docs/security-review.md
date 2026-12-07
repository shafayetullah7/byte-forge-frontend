# Phase 6 — Authentication and security review

## 6.0 — Evidence and scope (2026-12-07)

Frontend migration branch b44dc52: [CI 47806209242](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47806209242), all five application jobs passed, 315 tests across 66 files, strict lint 0/0. The independent dependency upgrade candidate is gated by minimum release age until 2026-12-07 13:29:25 UTC (19:29:25 Dhaka); preserve the policy and rerun after eligibility. Backend reference is dev de9c854; 13/13 jobs and 671 tests passed. These are separate CI results, not proof of live integration.

### Initial source findings

- Document middleware checks /app sessions before SSR and sets private no-store for protected documents. RPC authorization remains backend-owned. Verify route matching, authenticated document/RPC cache headers, and failure modes before release.
- Session query converts all exceptions to anonymous; distinguish real authentication failure from upstream or network failure so temporary outages do not trigger login loops. Verify the protected error boundary and redirect control flow.
- Shared transport already limits CSRF retry and OIDC refresh and scopes SSR refresh coordination by request identity. Review browser concurrency, refresh failure, cookie propagation, expiry and account switching; don't replace working coordination with a second implementation.
- Frontend return-path blocklist omitted five backend authentication paths. Align the list and reject case variants, fragments on blocked auth paths and dot-segment aliases. Backend redirect origin remains fixed; this frontend change is loop-prevention and input hardening, not evidence of an exploitable open redirect. Backend normalizer does not yet apply the new case/dot-segment checks; review independently before accepting arbitrary direct API inputs.
- Protected layout logs full error objects and stacks; review safe logging and user-facing errors. Validate authorization on seller and buyer routes, direct RPC calls, and tenant boundaries with disposable accounts. Frontend guards are not authorization enforcement.

### Planned gates

1. Session and authentication failure classification; route guard consistency, safe return paths, cookie refresh behavior.
2. SSR and client account cache isolation, logout, cross-tab state, and protected navigation.
3. CSRF and credential forwarding; security headers and sensitive data exposure; redirect and content/URL handling.
4. Buyer/seller authorization contract review, direct API authorization and dependency review.
5. Regression and integration acceptance against a disposable backend; OIDC test provider, actual browser cookies, Stripe test mode and Cloudinary test environment only. Provider acceptance remains pending. No production requests, secrets, deployments or merges are authorized by this plan.

The return-path hardening is the first narrow frontend correction. Fresh CI required. Do not declare Phase 6 complete or claim all OWASP categories verified on the basis of these initial source findings.

## 6.1.1 — Session failure classification

[CI 47806602981](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47806602981) verified return-path hardening: 318 tests in 66 files, strict lint 0/0 and all five application checks. Independent dependency candidate still release-age gated.

Compared backend dev UserAuthController, JwtResourceGuard and OidcIdentityProvisionerService. Only a definitive 401 is projected as anonymous. Inactive-account/403 responses remain denied; network, malformed session responses and other failures become sanitized 503 errors. Public presentation retains a non-authorizing optional session projection; protected layout, route guard and checkout use the authoritative session check. Protected document middleware returns 403/503 without redirecting and retains no-store. Checkout address fetching and placement require a valid session. Move session-sensitive rendering beneath error boundaries, avoid logging raw protected-route errors. Four helper tests cover successful verification, definitive 401, denial/outage and optional public projection. Fresh CI required. Backend JWT verification currently maps some JWKS failures to 401; the frontend cannot distinguish those from actual expired credentials. Transport refresh failure classification, proactive refresh coordination and backend redirect hardening remain next. No live auth or provider tests performed.

## 6.1.2 — Shared token refresh and transient failure handling

Use the existing request-scoped SSR and browser in-flight refresh coordinator for proactive refresh as well as 401 recovery. Preserve CSRF bootstrap and one replay limit. A network failure, rate-limit or upstream refresh error must not fire the unauthorized callback or automatic login redirect; classify as sanitized 503, with 403 retained for explicit denial/CSRF failure. Background refresh no longer invokes local logout after a 401: revalidate the authoritative session instead, and ignore outcomes from superseded timer generations or account identities. Timer scheduling remains best effort; no claim of actual token expiry awareness or cross-tab serialization. Four transport tests cover shared in-flight calls, outages, non-401 status handling and recovery after a failed operation. Fresh CI required.

Backend dev OIDC controller currently maps all refresh failures to 401, and OidcAuthService clears cookies on any refresh failure. Frontend cannot recover an already cleared session or distinguish those upstream failures. Correct those backend semantics separately before live acceptance; do not mask a definitive 401 on the frontend. Also review late 401s after successful browser rotation, simultaneous SSR/browser refresh, and actual identity-provider refresh token rotation in disposable integration. No backend edits in this batch.

## 6.1.4 — Redirect and protected-document consistency

Backend dev 0b008e5 aligns return-path blocking with the frontend (case, fragments and dot segments) and fixes the ten formatting errors reported in backend CI 47808133954. The preceding backend tests, type checks, build and HTTP checks passed; fresh backend CI required. Frontend session check explicitly opts into one shared transport refresh after 401, including protected SSR navigation; SSR does not attempt recovery for excluded session checks without a forwarded refresh cookie. The endpoint remains excluded from automatic auth redirects, and non-401 refresh failures retain their classification. Document middleware now protects the checkout and confirmation routes before rendering, alongside /app. Three transport and two route classification tests added. No live cookie or cross-tab verification performed. The refresh cookie must actually be available on the frontend SSR origin for this path to work; deployment cookie scope remains a staging acceptance item. Separate browser requests and SSR request identities are not globally serialized.

## 6.2.1 — Early private response classification

Phase 6.1.4 application checks passed in [CI 47808667314](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47808667314); the independent consolidated upgrade still failed at the release-age gate. Do not bypass it.

Apply private/no-store before middleware dispatch and streaming for dashboard/checkout documents, explicit authorization headers, and access, refresh or guest-cart cookies. This includes credential-bearing public pages and non-GET server/RPC requests instead of only the protected document routes. Ordinary locale/theme cookies do not trigger the new policy. Three regression tests cover protected routes, credential-bearing requests and unrelated cookies. Fresh CI required. This is an origin-side policy, not proof that a CDN cache key, anonymous personalized responses, browser history restoration, or cross-tab identity transitions are safe. Those require separate verification and fixes. No live provider testing or deployment performed.

## 6.2.2 — Document-local account isolation

A root lifecycle observer uses the existing authoritative session query, not the optional UI session projection. A verified login, identity switch, anonymous transition or account denial after a known identity triggers a full document reload to discard router caches and mounted state. A verification outage is unknown and does not erase the previous confirmed identity or cause a redirect. Focus and visibility events revalidate the session query, with one event-triggered recheck in flight; persisted pageshow (browser back-forward cache restoration) reloads the document even on public pages. Existing acknowledged local logout cache clearing remains unchanged. Four helper regression tests cover classification and transitions. This is detection and reset, not instantaneous cross-tab notification or cancellation of all old requests. An already displayed page can remain stale until revalidation, and a restored page can briefly appear before reload. Browser lifecycle, cross-tab rotation and disposable two-account verification remain necessary. Fresh CI required; previous CI 47812367825 still running when this change was authored.

## 6.2.3 — Cross-tab notification and browser refresh serialization

Phase 6.2.2 passed all five application jobs in [CI 47812586863](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47812586863). The consolidated dependency release-age gate remains independent and blocked.

Publish an opaque storage notification on initial authoritative document identity, confirmed identity transitions and acknowledged local logout. Receiving tabs (including hidden tabs) revalidate the existing session query; notifications carry no identity, session token or authority. Rechecks coalesce and retain a signal arriving during an active check. Storage failures retain focus/visibility fallback. Browser refresh POSTs share a same-origin Web Lock when supported, in addition to existing in-document single flight; a browser without the API retains the previous path. See MDN Web Locks and storage event documentation. This serializes cooperating browser refreshes, not SSR requests, distinct origins, direct clients or provider operations; it does not deduplicate successive refreshes or prevent all logout/rotation races. Federated logout is not announced as completed before acknowledgement; a returning document sends its initial verified-session hint. Four helper regression tests added; real two-tab, cookie rotation, SSR overlap and unsupported-browser acceptance remain pending. Fresh CI required.

## 6.2.4–6.2.5 — Stale refresh responses and local logout ordering

All five frontend application jobs passed in [CI 47812967076](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47812967076). Backend dev [2d86d3d](https://github.com/shafayetullah7/byte-forge-backend/commit/2d86d3dbb7de0ff833673d736e8f550817ef3396) retains 401 on invalid_grant without clearing session cookies, preventing an old rejected refresh from overwriting a newer rotation or login. This changes invalid-grant cleanup deliberately: explicit logout remains responsible for cookie clearing. Backend CI 47813283133 was in progress.

Use the existing same-origin browser refresh lock for the full acknowledged local logout action and cache cleanup. The no-Web-Locks fallback now serializes refresh and local logout within the current document, including after failure. Three helper tests cover lock naming, local ordering and failure recovery. This narrows the race for cooperating browser operations, without introducing an additional authentication protocol or storing credentials in browser storage. It does not serialize independent SSR HTTP responses or protect the top-level federated logout form through navigation. The backend local logout currently only clears cookies; actual revocation/rotation ordering across SSR, the identity provider, and federated logout requires a provider-level session lifecycle review. Do not claim complete logout race protection or browser acceptance. Fresh CI required.
