# Frontend modernization — Phase 0 baseline

## Source and scope

Start from Byte Forge storefront dev commit [6191dde](https://github.com/shafayetullah7/byte-forge-frontend/commit/6191dde0b61d438618b45a7482822cda6d7d878d). Main is 36 commits behind dev with one unique merge commit and no unique file changes in the dev...main comparison. Preserve both branches, the lockfile, existing application behavior and design. Working branch: refactor/frontend-modernization.

Reference implementation: Solve Tracker frontend main 2c838838f46ab964d75479a075affd138e0827bb. Its Solid 2/Vite approach is a reference, not a green baseline or blanket compatibility guarantee. Backend integration target: byte-forge-backend cleanup aff22097e1108b310607f5e4728c12c7d4ee4f66 (all 13 CI jobs passed).

## Existing locked stack

| Component | Existing version |
| --- | --- |
| Node | 22 in CI and Docker; exact runner patch to be recorded |
| pnpm | 10.24.0 |
| Solid | 1.9.10 |
| Solid Router | 0.15.4 |
| SolidStart | 1.2.1 |
| Vinxi | 0.5.10 |
| Vite | 6.4.1 (transitive) |
| Tailwind | 4.1.18 |
| TypeScript | 6.0.3 |
| Vitest | 4.1.5 |
| Zod | 4.3.5 |

Manifest blob aaf10c423d4b749e1695a9f3e8045c50e2304760; lockfile blob 7aa96358066ac9a5799dff23baf81675e137cc12. No version changes in Phase 0.

## Baseline gates

The branch-specific workflow runs six independent jobs with frozen installations and records the actual Node patch, dependency graph, inventory, typecheck, nonempty test run, production build and asset sizes, existing form/stream conventions and full production audit. A failed job must remain visible even if other jobs pass. No new lint tooling or lockfile changes yet. Local dummy API/identity/site origins avoid deliberately targeting production; no live integration or browser acceptance is performed by these gates. Audit contacts the package registry only. Static counts are evidence for investigation, not proof of unused code, route correctness, security or browser performance.

Results pending initial CI. Record actual failures and plan remediation before updating dependencies. Retain original main PR workflow unchanged.

## Initial confirmed issues and invariants

- Retain OIDC redirect/login, guest cart, locale, seller/buyer flows, existing public URLs and visual identity.
- Resolve mismatched canonical CSRF cookie handling during SSR retries, unsafe address payload logging and missing address pagination metadata with regression tests.
- Verify API base-origin convention (existing CI build used an origin ending in /api while endpoint paths include /api/v1); do not change behavior in baseline.
- Investigate SSR cookie propagation once headers have been sent, session isolation, refresh and retry behavior before framework migration.
- Preserve bilingual forms, media uploads, public SEO and marketplace-specific rendering requirements.
- Record build artifacts and existing test gaps before performance claims. Test actual checkout, auth and seller workflows against disposable compatible backend later.

## Planned modernization phases

| Phase | Scope |
| --- | --- |
| 0 | Reproducible baseline and full repository inventory |
| 1 | Node, pnpm and development tooling |
| 2 | Solid 2 / Vite Start compatibility assessment and migration decision |
| 3 | Dependency compatibility updates |
| 4 | Architecture and dead code |
| 5 | API contracts and backend compatibility |
| 6 | Authentication and security |
| 7 | Data fetching, state and revalidation |
| 8 | Rendering and performance |
| 9 | SEO and marketplace discoverability |
| 10 | Shared UI and design consistency |
| 11 | Accessibility, responsiveness and i18n |
| 12 | Docker, deployment and environment |
| 13 | Comprehensive CI and regression |
| 14 | Final consolidation and merge review |

Do not merge, deploy or change other repositories as part of this work. Keep changes staged and reviewable. Phase 0 exit: capture results and explain all baseline failures; do not require a false green baseline before documenting them.
