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
