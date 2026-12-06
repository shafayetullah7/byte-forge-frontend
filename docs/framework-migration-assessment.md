# Framework migration assessment — Phase 2a

Baseline: e68673f, 2026-12-06. [CI 47638698433](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47638698433): seven of eight checks passed; production dependency audit failed. Zero lint diagnostics, 121 tests in 24 files, both TypeScript compilers, production build and both container targets passed. Phase 1 complete.

## Decision and alternative

Target Solid 2 stable with Vite Start SSR mode, not the old RC stack used by Practice (reference commit 2c838838 in solve-tracker-frontend). Use a separate framework migration branch, validate exact stable package versions and peers from CI registry evidence, then prove a vertical slice before broad migration. Official documentation confirms SolidStart v2 is a stable Solid 1/Vite 8 bridge; it is a fallback if Solid 2 critical dependencies or behavior cannot be made compatible without disproportionate work. Do not do two full framework migrations by default. Keep primary branch buildable until the candidate passes gates.

Web evidence checked 2026-12-06: solid-js latest 2.0.4, @solidjs/router 2.0.1, @solidjs/vite-plugin 3.0.1; @solidjs/start latest 2.2.4 still targets Solid 1. Vite plugin 3 requires Vite 8/9 and Node >=22.12. These are observed versions, not final lock pins; CI captures registry metadata for all relevant packages.

Sources:
- https://www.npmjs.com/package/solid-js?activeTab=versions
- https://www.npmjs.com/org/solidjs
- https://www.npmjs.com/package/@solidjs/vite-plugin
- https://docs.solidjs.com/reference/vite-plugin-solid/start/
- https://github.com/solidjs/filesystem-routing
- https://github.com/solidjs/solid-router/releases
- https://v1.solidjs.com/solid-start/v2
- https://www.solidjs.com/blog/solid-2-0-rc-the-big-reveal/
- https://www.npmjs.com/package/@modular-forms/solid?activeTab=versions

## Existing scope

615 source files, 235 route-directory files (not distinct URLs), 127 server directives, 101 createAsync sites (92 deferStream indicators), 78 query, 75 action, 51 revalidate, 90 effect, 233 memo, 263 signal and 58 metadata JSX elements. Static counts include tests where applicable; they do not identify every breaking change. New migration inventory provides symbol counts and file/line locations, route module candidates and legacy framework imports. Registry evidence records current peer ranges and dependencies. No credentials or live API use.

## Compatibility matrix and acceptance gates

| Surface | Existing evidence | Migration approach / gate |
|---|---|---|
| Build and document | app.config.ts, entry-client/server, src/app.tsx | Vite Start SSR, Document/App conventions, nodeServer output; preserve HTML lang/theme, metadata and assets, production Alpine startup. |
| Routing | Router, FileRoutes, grouped routes, A, useParams/useSearchParams | Router factory + filesystem-routing, compiler-managed anchors; compare actual old/new route tables including dynamic params, groups, redirects, 404 and protected layouts. |
| Async data | 101 createAsync, query/revalidate, deferStream | Verify current stable Router and async memo semantics; preserve loading, error, refresh and cache isolation, do not blindly replace deferStream. |
| Mutations | 75 action sites, useAction/useSubmission; upload actions | Test server function serialization, redirect/revalidation, FormData/File, pending and errors. No request/response schema changes. |
| Authentication/transport | session.ts, guards.ts, API transport, middleware; api-client.server.ts imports vinxi/http and accesses nativeEvent | Replace Vinxi response coupling with request-scoped web-standard response headers. Prove multiple Set-Cookie propagation (including Expires), CSRF and refresh retry, OIDC redirect, guest cart, no cross-user SSR leakage and private no-store. |
| Reactive semantics | effects, stores, list/control flow and callback refs | Migrate with explicit dependency/effect splits and stable identity; test modal drafts, filtered variants, uploads, locale, theme, cart and cancellation. No blanket untrack or suppressions. |
| Forms | ContactEditModal and other @modular-forms/solid call sites | 0.25.1 is an older release; confirm peer range and runtime behavior. If incompatible, replace only affected forms with existing Zod validation/shared controls; preserve payloads and errors. No forced peer overrides. |
| Localization | createI18n, dictionaries, locale cookie | Check @solid-primitives/i18n peer compatibility; preserve en/bn text, runtime locale switch, SSR language and cache isolation. |
| SEO | MetaProvider, Title/Meta/Link, dynamic shop/plant/article routes | Use stable Meta/head integration; test SSR canonical, OG, structured metadata, redirects and robots behavior. |
| Testing | 121 tests, Jest DOM, Solid testing library 0.8.10 | Verify current Solid 2 testing library support, flush/batching as needed, retain existing regression assertions and strict lint with Solid 2 config. |
| Security and deployment | Existing production audit red; .output/server/index.mjs | Inspect new lock and production audit, remove Vinxi and obsolete dependencies if migration succeeds; build/run dist/server/node.js under Docker, preserve existing origin configuration. |

## Execution sequence

1. Phase 2b — resolve candidate peer compatibility and minimal full-stack fixture (SSR page, grouped/dynamic routes, server function, multiple response cookies, FormData upload, error/redirect, hydration test, Docker Node output). Use fake data and no real API. Check runtime package uniqueness and strict install; compare old vs new behavior before touching domain routes.
2. Phase 2c — establish app shell and request/response adapter with route parity and SEO; validate auth/cookie contract against fixtures.
3. Phase 3 — migrate dependencies, reactive primitives and form/data/action call sites by domain, preserving public route URLs and server contract. Keep strict typecheck/lint/tests. Do not merge or deploy incomplete migration.
4. Acceptance — frozen install, both compilers (while inventory requires JS API), no duplicate Solid runtime, all regression tests, production SSR and Docker checks, route parity, auth isolation and dependency audit; browser acceptance for buyer/seller flows. Document residual findings and explicitly approved tradeoffs.

Practice is a useful implementation reference for Vite Start and Node serving, but its RC versions and session-neutral auth architecture are not a drop-in migration for Byte Forge. No framework packages or production code changed in this assessment. The new inventory and registry job must run before declaring precise migration-site counts or peer compatibility.
