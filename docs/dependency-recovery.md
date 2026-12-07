# Phase 3 dependency recovery

## Confirmed blocker

[Run 47776579183](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47776579183) on commit `330aa6189c6bd803e0c72d7bd972748cebba5504` failed frozen installs with ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION. The lockfile policy rejected solid-js, @solidjs/web, @solidjs/signals and @solidjs/diagnostics at 2.0.5. The consolidated candidate eligibility step additionally rejected both font packages at 5.3.1. No peer dependency incompatibility has yet been established by a successful installation attempt beyond the release-age gate.

Latest npm registry eligibility evidence (UTC, December 7 2026):

| Package | Version | Eligible at |
| --- | --- | --- |
| solid-js | 2.0.5 | 10:16:27.114 |
| @solidjs/web | 2.0.5 | 10:16:33.740 |
| @solidjs/signals | 2.0.5 | 10:17:22.070 |
| @solidjs/diagnostics | 2.0.5 | 10:16:38.647 |
| @fontsource-variable/plus-jakarta-sans | 5.3.1 | 13:29:25.281 |
| @fontsource/noto-sans-bengali | 5.3.1 | 13:08:27.414 |

The other six pinned styling/testing candidates passed the release-age report. The pnpm lockfile check and npm registry timestamp evidence differ slightly, so use the later registry timestamp when planning a rerun, with additional margin.

## Recovery sequence

1. Keep the exact committed lockfile and strict release-age policy unchanged. Do not add exceptions, downgrade packages or delete the lockfile merely because the releases are new.
2. After 10:18 UTC (16:18 Dhaka), rerun the existing baseline, security and ecosystem jobs against the committed dependencies. Check actual strict peer resolution, both compilers, lint, unit/component tests, schema checks and builds. The compatibility compiler check is now independent of the native compiler result, provided the compiler version check succeeded; a failing native check still fails the job and blocks downstream normal build steps.
3. After 13:30 UTC (19:30 Dhaka), rerun the consolidated styling/testing candidate against the same source. Re-check registry publication timestamps and all resolved transitive packages. Do not assume the candidate is compatible just because its direct dependencies are eligible.
4. Resolve actual peer/compiler/runtime failures, if any. Only synchronize a candidate manifest and lockfile after its candidate checks pass and exact artifact hashes are verified.
5. Rerun frozen install, security audit, typechecks, lint, tests, route discovery, production build, SSR/hydration and container verification on the committed result. Do not merge before verification.

No package versions, lockfile, pnpm policy or production application source changed in this checkpoint.

## Temporary eligible patch decision

The project owner approved continued development using SolidJS 2.0.4 rather than blocking until 2.0.5 is eligible. Test an isolated candidate that pins solid-js, @solidjs/web and @solidjs/diagnostics together at 2.0.4 and resolves the corresponding @solidjs/signals dependency under the unchanged release-age and strict peer policies. Preserve the existing lockfile as the starting point; verify the newly generated lockfile using a frozen installation and dependency security audit before synchronizing it. Inspect actual lockfile changes, including any unrelated resolutions, before accepting them. Both TypeScript checks, lint, tests and build collect diagnostics independently following a successful installation. The original dependency files remain unchanged until the candidate's install evidence is available. The newer patch changes store flush visibility and development cleanup ownership checks; do not introduce assumptions about immediate store reads or owned cleanup writes. Upgrade the matched Solid packages together again after 2.0.5 is eligible and run the full regression suite.

### Candidate retry: preserve unrelated lockfile resolutions

[Run 47777855168](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47777855168) failed before 2.0.4 resolution because pnpm 12 checks the existing lockfile for release-age violations even on a non-frozen lockfile-only install. Registry output confirmed the 2.0.4 package integrity values and compatible peer/dependency ranges. In the disposable candidate only, seed the four affected entries, their corresponding references and peer ranges using those exact integrity values, checked again against registry metadata. Preserve the unrelated @nodelib/fs.stat 2.0.5 entries and all other locked versions. A guarded transformation was checked against the current lockfile. pnpm still performs resolution, frozen installation and security verification under the unchanged policy. The committed application manifest/lockfile are not yet synchronized.

### Install-verified 2.0.4 baseline synchronized

[Run 47778359769](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47778359769) verified frozen install, strict peers, zero-advisory audit and production build. The candidate emitted exact manifest and lockfile bytes (artifact 16040883278); the manifest changes only the three direct Solid packages and the lockfile differs on 46 lines covering the four Solid package versions, references and integrity values. Sync those files. Both compilers reported the same StatCard JSX import error; import JSX from @solidjs/web, consistent with the project. Strict lint reported 244 warnings and 27 errors. All 40 suites failed at initialization because the old testing library imports the removed solid-js/web export, so no test behavior was established. Replace the one-time patch candidate job with an independent Solid 2 testing-library 1.0.0-rc.2 candidate, separate from font release-age gates. Full regression verification remains mandatory.

### Solid 2.0.4 baseline and testing/styling peer recovery

[Run 47778726476](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47778726476) passed the baseline resolve job (both compilers, build, route discovery, server, browser and container checks) and security job. The testing-library candidate reached fresh dependency resolution but failed strict peers: Vite 8.4.1 was outside the declared ranges of vitefu 1.1.1 and @tailwindcss/vite 4.1.18. Retry the disposable candidate with the already eligible Tailwind CSS 4.3.5 pair, Solid testing library 1.0.0-rc.2, and a targeted transitive vitefu update within the parent range. Inspect registry ranges and review the resulting manifest and lockfile before syncing; if the parent range cannot select a Vite 8-compatible version, investigate the plugin release rather than silently ignoring peers. No application dependency changes are committed in this batch. The ecosystem lint baseline is 243 warnings and 27 errors. Convert the first seven reported JSX list mappings across six modules to Solid For, using index-keyed loops for count-only skeletons/stars. Preserve data, classes and ordering; verify in CI.

### Testing and Tailwind dependency synchronization; first runtime regression

[Run 47779116221](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47779116221), testing-library job 146493478989, passed candidate resolution, frozen installation, strict peers, security audit and both compilers. Synchronize the exact candidate manifest and lockfile; direct changes are @solidjs/testing-library 1.0.0-rc.2, tailwindcss 4.3.5 and @tailwindcss/vite 4.3.5, with vitefu 1.1.4 and related compatible transitive updates. Remove the one-time candidate job now that the files are committed. The application test run reached 195/196 passing tests across 39/40 suites. The only failure exposed same-tick duplicate submits in ContactEditModal. Use the existing synchronous createMutationGate and keep the pending UI behavior and draft on rejection. The existing regression test is unchanged. Complete the remaining six list conversions across four modules and isolate the trusted document bootstrap script as a constant. The script's bytes remain unchanged; verify the diagnostic and SSR behavior in CI. Full regression and lint verification for this commit are pending. The other testing-library, jsdom and font upgrades are separate pending candidates.

### Solid 2 compatibility cleanup — final strict lint candidate

[Run 47783330218](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47783330218) confirms 199 passing tests in 40 suites, zero lint errors and one remaining warning in the dashboard parent navigation icon binding. Previous verified runs passed both TypeScript compilers, build and browser/server checks, strict peers and security audit. The cleanup now uses native list/control-flow primitives, reactive prop reads, synchronous mutation gates where needed, and native class bindings. The static theme bootstrap replaces raw HTML insertion and remains before hydration. The final sidebar change chooses complete class strings at the existing string-only icon boundary, preserving all original classes without broadening unrelated icon types or suppressing lint. Recheck strict lint, both compilers, tests and production/SSR/browser checks for the resulting commit before recording a clean baseline. The synchronized Solid 2.0.4 baseline is intentional; the matched 2.0.5 update and remaining consolidated tooling/font candidates still require release-age eligibility and separate compatibility verification. Do not relax release-age or peer policies. No merge to main is part of this step.
