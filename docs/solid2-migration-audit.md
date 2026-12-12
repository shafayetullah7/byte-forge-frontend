# Solid 2 migration audit

Tracks the Solid 1 → 2.0.4 behavior changes that type checking cannot catch.
Source of truth for the changes: `node_modules/solid-js/CHEATSHEET.md`
("What changed from 1.x"). Every category below has a checking mechanism and
a result. A category is closed only when its mechanism is automated or its
runtime confirmation is recorded.

## Mechanisms

| Mechanism | What it covers | Where |
| --- | --- | --- |
| `pnpm typecheck`, `pnpm typecheck:compat` | Removed/renamed APIs, import moves, `<For>`/`<Show>` callback shapes, two-argument `createEffect` | CI |
| `pnpm audit:solid2` | Structural rules below; fails on any untriaged finding or stale allowlist entry | CI, `scripts/audit-solid2-semantics.mjs`, `scripts/solid2-audit-allowlist.json` |
| `scripts/verify-candidate-server.mjs` | SSR, hydration, middleware, server functions, client navigation (39 checks, real Chrome) | CI |
| Runtime probes (vitest, one-off) | Confirms framework semantics the audit relies on | Recorded below |

The audit rules were validated against a fixture that violates each rule
once; every rule fired. It is an inventory, not proof: it is not branch-aware
and does not follow writes through hooks defined in other files.

## Categories

| Change in Solid 2 | Mechanism | Result |
| --- | --- | --- |
| Setter writes are not visible to reads until flush | `set-then-read` rule (follows local helpers and store property reads) + probe | **Fixed** `AdvancedSelect` toggle (focus/search ran on close instead of open). Regression test `advanced-select.test.tsx`. 1 false positive allowlisted (`/find`, if/else branches). |
| No writes in owned scope (component body, computations) | `owned-write` rule + probe (throws `REACTIVE_WRITE_IN_OWNED_SCOPE`) | 0 findings |
| No top-level reactive reads in component bodies | `top-level-read` rule (props, signals, `useParams`/`useSearchParams`/`useLocation`) | **Fixed** plant section editor took `params.plantId` by value: a reused route component would save and refresh the previous plant. Hook now takes an accessor and discards the draft when the plant changes. Regression test `usePlantSectionEdit.test.ts`. 2 intentional seeds allowlisted (theme, verification form). |
| Props must not be destructured | `destructured-props` rule | 0 findings |
| Native event handler bindings are not reactive | `conditional-handler` rule (native elements only) | 0 findings (2 component-prop cases reviewed: re-evaluated, safe) |
| Accessor reads at the top of `<For>`/`<Show>`/`<Match>` callbacks freeze | `frozen-callback-read` rule | **Fixed** plant overview captured `plantData()` and inventory status once, so sections showed stale data after a save. Now read in JSX. 1 static icon allowlisted. |
| `onCleanup` reserved for computations | `component-oncleanup` rule + probe | Probe: component-body `onCleanup` still runs on unmount. 3 uses allowlisted (style only). |
| Store setters are draft-first (no path syntax) | `store-path-setter` rule | 0 findings |
| Async reads throw `NotReadyError` before first load | `async-read-in-handler` rule + probe | Probe: throws before first load, returns committed value during refetch. 5 handlers allowlisted: all render only after data loads. |
| Built-in attributes lowercase | grep + probe | 25 `maxLength` uses; probe shows attribute and property both set. No change needed. |
| `untrack` must not hide stale reads | grep (9 uses) | Reviewed: one-time seeds of modal/form drafts (modals remount per open, covered by `shop-reactivity.test.tsx`), controller objects, SSR redirect header, i18n translator. |
| Removed APIs, moved imports, `classList`/`use:`/`on:`/`attr:` | typecheck + grep | 0 occurrences |

## Open for Phase 3 (runtime sweep with dev diagnostics)

- Confirm no `STRICT_READ_UNTRACKED` warnings from the two allowlisted seeds
  (`theme-context.tsx`, `VerificationForm.tsx`); change to function-form
  `createSignal(() => ...)` if they warn.
- Writes through hooks defined in other files are not followed by the audit;
  the runtime sweep and Phase 4 flow tests cover them.
- `LOADING_ON_OUTSIDE_HOLD`, `UNCOMMITTED_INPUT_OVERWRITTEN` and other
  diagnostics only appear at runtime.
