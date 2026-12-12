# Phase 4.8 — Architecture regression verification

## Evidence and baseline comparison

Reviewed commit `4ac12ceb772614d6f9703815c66e6be27f6b65a2` and [candidate CI run 47775291710](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47775291710). Static architecture inventory and removed-fixture reference check passed. The source inventory reports 652 TypeScript modules including 41 test modules; zero mock modules, mock references, legacy authentication references, diagnostic log candidates or non-null assertion candidates. One explicit any, one suppression and two double assertions remain documented in [type-safety review](type-safety-review.md).

| Module | Phase 0 source lines | Current source lines |
| --- | ---: | ---: |
| PlantWizardPage | 1000 | 647 |
| Seller plant listing | 915 | 391 |
| Seller API types | 949 | 929 |
| Public plant detail | 637 | 665 |

Line counts are indicators, not proof of reduced complexity. The public plant detail, campaign editor and seller API type definitions remain comparatively large. Review by responsibility and actual maintenance needs, not a fixed line threshold. Do not split mechanically.

## Module boundaries

Add a dependency-free static import graph report to the existing architecture inventory job. It resolves tracked local relative and ~ alias imports, reports strongly connected groups, shared-to-route imports and unresolved local references. Its synthetic fixture checks cycle grouping, self imports, aliases, index files, JS-extension mapping, type-only exclusion and unresolved imports. The fixture passed during implementation. The repository-wide graph has not yet run at this checkpoint. Review reported edges before changing modules: type-only imports, virtual/generated modules, dynamic imports and nonstandard declarations are not fully modeled. A route helper imported from shared code is a candidate for moving shared responsibilities, not necessarily a runtime defect.

## Exit gates

- Static source inventory: passed on the reviewed commit.
- Known removed fixture references: passed on the reviewed commit; not a comprehensive dead-code proof.
- Module graph: report and fixture implemented, pending candidate CI and review of actual findings.
- Route discovery, both TypeScript compilers, lint, unit/component tests, production build, SSR/hydration and container verification: blocked before execution by dependency installation/release-age failures in the cited run.
- Do not infer production bundle sizes, runtime behavior or zero circular dependencies from static reports.
- No production source or dependency changes in this verification batch. Do not merge or deploy. Once the graph is reviewed, address outstanding Phase 3 install blockers and re-run all applicable Phase 4 exit gates before declaring Phase 4 verified.

## Phase 4.8.5 — Initial graph findings

[Run 47775683690](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47775683690) passed the architecture job. The graph recorded 611 production TypeScript modules and 1,685 static edges, one circular group, nine shared-to-route imports, and one unresolved import. The apparent circular group was address.types.ts -> the API types barrel -> address.types.ts: PaginationParams was imported as a value despite being used only as an interface. Move PaginationParams to the existing pagination.types.ts module, import it directly as a type and preserve its public barrel export. The unresolved import was src/App.tsx -> ./app.css, which is a tracked stylesheet, not a missing module.

Move the public PlantCard and plant display/constants implementation to src/components/plants/PlantCard.tsx and src/lib/plants/plant-display.ts. Redirect the nine reported shared consumers; the pagination component now imports the existing pagination utility directly. Keep temporary route-local forwarding exports until remaining route consumers are enumerated and migrated; the graph now records these consumers explicitly. No duplicate implementations or intentional UI/API behavior changes. Route discovery remains unchanged until the forwarding modules can be removed safely. Fresh graph evidence and full compiler/build verification are still required.

## Phase 4.8.6 — Final source consolidation

[Run 47776105452](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47776105452) confirmed zero circular groups and zero shared-to-route imports across 613 production modules and 1,686 static edges, before removing the temporary forwarding modules. The remaining 15 production consumers were identified by the graph and redirected to the shared implementation. All 41 test/setup modules were inspected for old route helper import references; none matched. Remove both route-local forwarding files and the stale plant-card route exclusion. Existing public route URLs and shared implementations are unchanged. Classify tracked asset imports separately from unresolved code imports, with a stylesheet fixture; remove the temporary route-helper consumer metric now that the forwarding modules are retired.

The final post-consolidation graph, route discovery, compiler, lint, tests, build and runtime verification still require fresh CI evidence. Dependency failures continue to prevent the full Phase 4 exit gates. Phase 4 source consolidation is ready for verification, not approved for integration. Return to Phase 3 dependency modernization next.

## Final static verification

[Run 47776579183](https://github.com/shafayetullah7/byte-forge-frontend/actions/runs/47776579183), commit `330aa6189c6bd803e0c72d7bd972748cebba5504`, passed the static architecture inventory, removed fixture check and module graph. The graph reported zero circular groups, zero shared-to-route dependencies and zero unresolved local code imports, with src/app.css correctly classified as a tracked asset. The source inventory reported 652 modules including 41 test/setup modules. Phase 4 static evidence is complete; compiler, lint, test, route discovery, build and runtime checks remain blocked by dependency installation. See [dependency recovery](dependency-recovery.md).
