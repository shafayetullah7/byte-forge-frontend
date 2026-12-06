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

Initial CI [47633839790](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47633839790) completed four of six jobs successfully; typecheck and production audit failed. Retain original main PR workflow unchanged.

### Phase 0.5 — Measured baseline

| Gate | Result |
| --- | --- |
| Runtime | Node 22.23.5, pnpm 10.24.0, Linux x64 |
| Frozen installs | Passed in all jobs; manifest and lockfile unchanged |
| Source inventory | 704 tracked files; 610 source files; 200 component files; 235 route-directory files (not unique routes); 161 lib files; zero unresolved local imports |
| Unit tests | 102 passed in 19 files |
| Existing conventions | Both form-field and defer-stream scripts passed |
| Typecheck | 3 pre-existing errors (below) |
| Production build | Passed; 1999 output files, 16,337,089 bytes (~15.58 MiB), including server, public assets, maps and precompressed duplicates; not page transfer size |
| Production audit | Failed: severity metadata 6 critical, 83 high, 45 moderate, 11 low; 131 distinct advisory records and 145 severity-counted findings |

Inventory artifact [15981350943](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47633839790/artifacts/15981350943); audit artifact [15980747594](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47633839790/artifacts/15980747594). The baseline source report records 127 use-server directives, 101 createAsync calls, 92 deferStream:true indicators, 78 query calls, 75 action calls, 51 revalidate calls and 26 console calls. Static indicators are not verified runtime counts. Largest non-translation source is the 1000-line PlantWizardPage; seller types 949 lines, seller plant list 915, VariantCatalogFields 666, public plant detail 637. Review responsibilities rather than mechanically splitting files.

Production output includes 2,651,068 bytes of .js, 5,486,847 bytes of .mjs, 490,737 bytes CSS, 2,282,508 bytes font files, 2,792,256 bytes maps, and precompressed copies. Nitro server chunk is 1,783,613 bytes. These are whole-output sizes, not browser load measurements. Retain this baseline for equivalent future builds.

### Dependency advisory triage

The audit report's finding paths group predominantly under Vinxi (100), SolidStart (33), Solid (10), modular-forms (1) and Zod (1); these counts are path entries, not a unique advisory count. Common advisory packages include tar (26 distinct records), node-forge (26), seroval (11), minimatch (11), Vite (9) and h3 (5). The four distinct critical advisory records are tar GHSA-23hp-3jrh-7fpw (through Vinxi/Nitro/NFT), cross-spawn GHSA-ghv9-86vm-4v8m (through Vinxi/listhen), and seroval GHSA-mv8w-475r-vwqw / GHSA-p6vx-979v-rg4c (through Solid/SolidStart). The six critical severity-counted findings reflect overlapping dependency paths. Review actual installed versions, reachability and upstream compatibility. No advisory suppression, blanket override or production exposure claim. Re-run audit during tooling/framework migration; do not release with unreviewed high/critical advisories.

### Phase 0.6 — Correct baseline type errors

Fix exactly three reported compiler defects on the existing locked framework:
- ShopOverviewReputation.tsx: keyed Solid Show callback receives a value, not an accessor. Pass the value directly to ShopReputationSection; avoids an actual runtime call of a nonfunction.
- useTokenRefresh.ts: missing toaster.info method. Use the existing toaster.add with info type, preserving intended session expiry notice.
- Favorites route: optional submission pending flag normalized with === true for required boolean prop; undefined means not pending.

These are narrowly scoped correctness fixes; no changes to API contracts, refresh decisions, styling, framework versions, lockfile or runtime pin. The existing typecheck and test gates verify the changes; dedicated browser coverage for these interactions remains outstanding. Production audit remains a tracked blocker. Re-run all six checks on the corrected branch before proceeding to runtime/tooling modernization.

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

## Phase 1 — Runtime and development tooling

### 1.1 Pin Node.js and pnpm

Corrected Phase 0 run [47634017179](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47634017179) completed five of six gates successfully, including typecheck, 102 unit tests, conventions, production build and inventory. Production audit remains red; no suppression or risk acceptance.

Align with the verified backend toolchain (Node 26.14.0 and pnpm 12.27.0) in .nvmrc, package engines and packageManager, both workflows and Alpine Docker base. Share host setup via the local composite action with pinned upstream SHA, exact runtime checks and frozen install. The historical baseline ran on Node 22.23.5/pnpm 10.24.0; it is preserved in the evidence above. Use pnpm's explicit build policy for the two packages identified in the baseline ignored-script warning: native esbuild and @parcel/watcher. Approve only the currently locked versions; other unreviewed scripts are not authorized. No application dependency versions or lockfile edits. The lockfile format compatibility and native tools must pass clean CI, not be assumed. If frozen install rejects the old format, regenerate in a separate CI candidate, inspect the diff and retain existing resolutions before committing. Add a container toolchain gate for both existing build targets, checking runtime versions and the expected Nitro server output. Full container runtime hardening is Phase 12. PR build smoke uses dummy local origins rather than the old production URL ending in /api.

No framework migration, visual changes, feature work or live provider access. The next step is verify the runtime matrix and dependency build policy, then introduce a compatible lint/typecheck workflow on the installed Solid 1 stack. Advisory remediation remains a release blocker and is addressed in the dependency/framework phases.

### 1.2 — Preserve pnpm 12 generated lockfile metadata

Run [47634186279](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47634186279) confirmed installation of Node 26.14.0 and pnpm 12.27.0, including Alpine. All six host gates stopped at the manifest/lockfile diff check after install; Docker rejected the frozen lockfile because packageManagerDependencies was missing. This is a package-manager metadata migration, not an application dependency upgrade. The pnpm-generated Git diff is identical in the inventory and typecheck jobs: one 177-line prefix containing the separate YAML document for pnpm 12.27.0 and its platform-specific optional executable packages. Retain the entire original lockfile document byte-for-byte. Validate the resulting Git blob against the generated diff target 6e0655f before publishing. No application package resolution, source, build permissions or framework change. Do not relax frozen installation or bypass the manifest check. Re-run the full seven-job verification including Alpine development/production images; the historical dependency audit is still expected to fail until advisory remediation.

### 1.3 — Integrate verified Oxlint and Solid lint candidate

The runtime candidate [47634284158](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47634284158) passed all six non-audit jobs including both Alpine Docker targets, frozen install, compilation, tests, inventory and build. Production audit remains red, as expected. The isolated lint candidate [47634411582](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47634411582) passed the explicit reactivity probe, frozen install, compiler and all 102 unit tests in 19 files. Adopt exact dev dependencies oxlint 1.79.0 and eslint-plugin-solid 0.19.0 with Solid 1 settings (not Solve Tracker's v2 config). Apply the actual generated lock diff, 54 hunks; all original application package resolution keys retained, 30 added package keys, peer snapshots change for supports-color/debug. Verify resulting blob against 651cdb27cd659df1ddeb008d2defd93376ccdbf5. No existing package versions removed or changed in the package resolution key set. No source code modifications. Add lint to modernization CI and PR CI without suppressing existing warnings. Preserve candidate branch for evidence; do not merge it into main or dev.

Initial lint evidence: [artifact 15980648326](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47634411582/artifacts/15980648326). 187 warnings, zero errors: 124 solid/reactivity, 49 no-unused-vars, 4 no-unassigned-vars (review JSX refs), 4 no-useless-escape, 2 no-unused-expressions, 2 no-useless-fallback-in-spread, 1 no-useless-catch, 1 no-control-regex (intentional input rejection; retain behavior). Largest reactivity clusters: VariantCatalogFields 17, AddressEditModal 12, ContactEditModal 8, BilingualInfoCard 5; several UI controls have 3 each. Review true defects and false positives individually. Avoid mass autofix or premature global suppression; address high-risk reactive state and shared controls, preserve public behavior, review remaining findings in framework/domain cleanup. No warning threshold introduced yet; lint errors fail CI. Full eight-job CI on the combined commit is required.

### 1.3b — Shared control reactivity and explicit DOM refs

Use accessor-based class and variant calculations in Button, LinkButton, Card, Badge and ConfirmDialog so dynamic props update existing elements. Preserve class strings, defaults and visual tokens. Button consumes disabled in splitProps so the native spread cannot override loading-disabled state. Keep Select and FileUpload label/input/error ID relationships reactive, retaining existing ID derivation; duplicate-ID prevention and broader accessibility are deferred. Invoke current close handlers from native click callbacks in Modal and ConfirmDialog. Replace implicit Solid DOM ref assignment with explicit callback assignment in Modal, FileUpload and AdvancedSelect (not a claim the previous compiler transform was broken). Add four component regression tests covering dynamic styling, loading/disabled, localized label/ID association and file input association. Existing event flow and API contracts unchanged. No blanket lint suppression. CI must confirm tests and the remaining warning count. Review modal focus lifecycle, label uniqueness, file URL cleanup and accessibility in their dedicated phases rather than broadening this patch.

### 1.3c — Utility and API cleanup (first batch)

Shared-control commit 4c8df4b passed typecheck, all 106 tests in 20 files, lint and conventions; inventory reported 165 lint warnings (106 reactivity, 49 unused variables, 10 other). This is a reduction of 22 from the 187-warning baseline. Build and container checks were still running at inspection. Remove seven unused type imports and the unused plant-form local helper; simplify a catch that only rethrows; use equivalent object spreads for optional pending shipping cost records; express set selection toggles with if/else rather than unused ternary results. Remove four redundant regex escapes in the address validation character class, retaining escaped hyphen/backslash; compared old/new regex across all 65,536 BMP code units and representative strings, no differences. Leave the intentional control-character rejection in return-to.ts intact. No API paths, payloads, product policies, dependency versions, CSS or rendering architecture changed. CI must confirm the new warning count and regressions. Remaining unused component symbols and domain reactivity will be reviewed in follow-up batches; do not claim all warnings resolved.

### 1.3d–e — Complete reported unused-code cleanup

Run [47634836632](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47634836632) confirmed 149 warnings (106 reactivity, 42 unused bindings, one intentional control-character regex), passing TypeScript and all 106 tests. The seller cleanup 0b0615d then reduced warnings to 127: 106 reactivity, 20 unused bindings, one control-character regex. Run [47634982051](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47634982051) passed TypeScript, unit tests, build, conventions, inventory and lint; container job was still running at inspection and the known production advisory audit failed. Reviewed all 20 remaining unused-code diagnostics against source and removed the unused imports, declarations, navigation hook calls and catch parameter; use Map.values for the shipping sum, preserving iteration order. No changes to existing form initialization, query behavior, security validation, route URLs, dependencies or visual design. The next CI run must verify zero unused-code diagnostics; reactivity findings remain for domain-specific review. No global warning suppression.

### 1.3f — Seller shop cards and edit sessions

Run [47635214785](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47635214785) verified 106 warnings (105 Solid reactivity, one intentional security regex), zero unused-code diagnostics, typecheck, unit tests and conventions. Build/container were in progress at inspection; audit remains failed. AddressCard, ContactInfoCard and BilingualInfoCard now derive display state from live props rather than initial snapshots. Address, contact and bilingual shop-info editors initialize a fresh form when opened; intentional untracked snapshots preserve active edits during background revalidation. Closing discards unsaved edits so reopening reads current server data. Keep existing outer shouldClose effects on contact/info editors mounted even when closed, including asynchronous save completion. Existing validators, payloads, styling and save handlers unchanged. Five new component tests cover card updates and address/contact reopen/draft behavior. Full CI must confirm the tests and warning reduction; shop-info form shares the lifecycle pattern but has no dedicated new test in this batch. A record changing while open is not automatically adopted; close/reopen to load the current values. Variant form reactivity remains the next separate batch. No warning suppression or dependency changes.

### 1.3g — Variant and plant section reactivity

Run [47635362665](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47635362665) passed typecheck, tests, build, lint and conventions; lint decreased from 106 to 80 warnings (79 reactivity, one intentional control regex). Container was still running at inspection and audit remains failed. VariantCatalogFields had 17 diagnostics: stale filtered index, base status, attribute completion, handler bindings and reactive reads within state updater callbacks. Use a current index accessor and memoized completion, retain numeric/validation rules and shared wizard/editor behavior. Capture the variant ID before awaiting image upload and attach only to that ID if still present and under the existing ten-image limit; do not show success when no attachment occurs. Media uploaded before variant removal may still be orphaned on the server; server-side cleanup belongs to later media/domain work, no deletion policy change here. Current row-based uploader loading state is retained. Make section inventory link and editor context reactive. Add three regression tests for completion/base indicators, filtered reorder/edit, and upload completion after deletion. No new package dependencies, broad wizard rewrite, business-rule or style changes. Verify test and warning counts in CI; remaining reactivity diagnostics will be reviewed in the next batch.

### 1.3h — Seller dashboard and order presentation

Run [47635573266](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47635573266) passed typecheck, build, lint, conventions and 114 tests in 22 files. The variant patch increased lint diagnostics from 80 to 81 (80 reactivity, one intentional control regex); VariantCatalogFields now has 20 warnings, primarily updater callbacks, despite passing regression tests. Do not hide them; review synchronous event-bound snapshots separately. This batch makes status badges, card colors, ratings, locale markers and order cancellation/return URL reactive, and wraps native handlers to read current callbacks. Preserve styling, conditions, API payloads and navigation semantics. Add four regression tests for status, locale, cancellation and current currency callback. The asynchronous order sidebar effect and document upload initialization remain for separate lifecycle review. CI verification required; no warning suppression or package changes.

### 1.3i — Buyer order, checkout and cart reactivity

Run [47635804583](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47635804583) confirmed 118 tests in 23 files, typecheck, lint, conventions and inventory. Warnings reduced from 81 to 56 (55 reactivity and one intentional control regex). Build and container were still running at inspection; audit remains failed. Checkout progress, address type, timeline connectors, shipping address, order statistics, stock badges, filter handlers and order card/status banner now read current reactive values. The order banner can appear/disappear on status changes without remounting. Cart shipping effect captures district and shop IDs synchronously, clears stale rates and loading on empty input, and ignores responses from obsolete or disposed effects; existing sequential requests, fallback pricing behavior and API remain intact. This patch does not make backend checkout changes. Address edit form initialization is deferred for a dedicated route-identity review. New CI and regression coverage required.

### 1.3j — Public marketplace and navigation reactivity

Run [47635943303](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47635943303) reported 41 warnings (40 Solid reactivity, one intentional security regex), down from 56. Review public plant cards, variant buttons, category tree depth and children, star size, featured review values, pagination and native callbacks for filters, error retry and dashboard menus. Use current reactive props and synchronous click-time page limit. Bundle selections intentionally retain existing initial snapshot semantics (explicit untrack); do not reset user selection on unrelated data refresh. Existing URLs, presentation and product rules retained. Three regression tests cover star sizing/fill, changing pagination limits and checkout step progress. Remaining variant updater warnings, token refresh getters, seller order sidebar async effect, buyer address route identity, document upload preview, i18n translator and control regex require individual review. New commit CI verification required. No dependencies changed or warning suppressions introduced.

### 1.3k — Final reported reactivity and lifecycle diagnostics

Run [47636070183](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47636070183) passed all 121 tests (24 files), lint and conventions, but TypeScript failed because a prior automated replacement accidentally modified the FeaturedReviews type import. Restore the exact module path before further work. Lint baseline was 29 warnings: 21 variant state updater diagnostics, seven other reactivity warnings, and one intentional control-character validation regex. Variant field mutation now captures a stable ID at event time and delegates to one synchronous updater; base selection cannot clear every base if the selected ID is no longer present. Keep existing validation and payloads. Return reactive token-refresh getters without changing value types; copy current shipping address at click time; sync externally changed document preview without clearing metadata for an unchanged preview; initialize buyer address forms only when the fetched record matches the requested route ID, clear prior errors and guard submit until initialized, while preserving drafts during same-record refresh. Existing in-flight address submission result handling remains for later route/action identity testing. Translator construction intentionally retains its accessor; test assertions intentionally snapshot signals. Replace the control-character regex with an equivalent UTF-16 code-unit check, verified across 65,536 values. No lint suppressions or package changes. New CI must verify all checks and remaining diagnostics; no zero-warning claim until confirmed.

### 1.3l — Zero-warning baseline and strict enforcement

Completed [run 47636380596](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47636380596) on 369504e: seven of eight jobs passed, including production and development Alpine container builds, TypeScript, production build, conventions, inventory, lint and 121 tests in 24 files. Lint artifact 15982306212 reports zero diagnostics: 187 original warnings eliminated, no suppressions. Production dependency advisory audit remains red and is reserved for framework/dependency modernization. Do not treat the application as security-cleared or deployed.

Make the shared `pnpm lint` command strict with Oxlint's `--deny-warnings`; existing PR CI inherits this automatically. Preserve baseline JSON diagnostics even on a failed lint process, explicitly validate the report and reject any diagnostics. A temporary Solid reactivity fixture in baseline CI proves both rule detection and nonzero warning-only exit behavior, and is removed on exit. Remove `--passWithNoTests` from `test:run` so the standard PR check rejects an empty suite as baseline CI already does. No dependency resolutions, application code, rule severities or deployment settings changed. New run must verify enforcement and the fixture. Branch protection/required status checks on main are not changed; PR CI currently targets main only. Phase 1.4 may proceed after the strict-gate run verifies these checks.

### 1.4b — Integrate verified compiler, isolate Vitest compatibility

Candidate [run 47638037333](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47638037333) tested native TypeScript 7.0.2 with `typescript` aliased to @typescript/typescript6@6.0.2 (underlying JS compiler 6.0.3), Vitest 5.1.0 alone and combined. The TypeScript-only job passed frozen install, both typechecks, compiler-API inventory, strict lint, 121 tests and production build. Reconstructed the candidate manifest and generated lock exactly: Git blobs 75807d049413dfa44b3d02fc702313cff889d8ee and f87ac1f351b5136e39696d10409fff1dadad0e6c match artifact 15982304855 before adding typecheck scripts. No unrelated package resolution changes; modular-forms/valibot peer references follow the compatibility alias. Add both compiler checks to PR and baseline CI. Existing strict baseline [47636643546](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47636643546) passed seven of eight jobs, production advisory audit remains failed. Vitest-only and combined jobs failed at typecheck with 59 missing DOM matcher assertions, not production code errors; test execution/build/coverage for these candidates did not run. Registry reported Vitest/coverage/UI latest 5.1.2, TypeScript latest 7.0.2 and Vite latest 8.4.1. Retry Vitest 5.1.2 in isolation with the Vitest-specific jest-dom entry point, retaining Vite 6.4.1; defer Vite major migration to Phase 2. Compiler integration requires fresh full CI, including Docker (candidate did not test Docker). No production code changes, deployment or merge.

### 1.4c — Integrate verified Vitest 5.1.2

Compiler integration [run 47638360284](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47638360284) passed seven of eight jobs, including both container targets; production advisory audit remains failed. Revised [candidate run 47638381327](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47638381327) passed both Vitest-only and combined jobs. Vitest-specific jest-dom setup resolved the 59 assertion typing errors. Both compiler checks, frozen installation, strict lint, all 121 tests, coverage generation, UI package resolution, inventory and production build passed in the combined candidate. Integrate exact generated combined lockfile from artifact 15982981786, expected Git blob 9d8f5fa22ed19ad0b7ff7a8ed426cfa46261a3d4. Pin Vitest, UI and V8 coverage to 5.1.2; pin the existing Vite 6.4.1 explicitly as a direct development dependency to prevent unreviewed Vite major migration. Retain previous compiler scripts, runtime dependencies and strict CI policy. Coverage/UI availability tested in candidate; no browser interaction or coverage threshold asserted. Phase 1 implementation is complete upon full integrated CI verification; framework assessment is Phase 2, dependency advisory remediation still outstanding. No main/dev changes, deployment or application behavior changes.

### Phase 2a — Framework migration decision and evidence

Phase 1 fully verified by [47638698433](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47638698433). Target stable Solid 2 + Vite Start SSR, with SolidStart v2/Solid 1 as compatibility fallback rather than an automatic intermediate migration. See [framework migration assessment](framework-migration-assessment.md) for codebase evidence, compatibility risks, sequence and acceptance gates. Add static migration inventory and npm registry peer evidence to baseline inventory CI. No dependency or app changes. Phase 2b begins after inspection of the generated evidence.
