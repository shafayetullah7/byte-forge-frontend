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

## Phase 3: runtime sweep, guest (dev diagnostics)

All 75 route patterns, against the dev server and the local API. Missing slugs
and IDs were used for dynamic routes because the local database has no plants,
shops or campaigns.

- Pass A loads each document in full and records console warnings and errors,
  page errors, failed requests and hydration warnings.
- Pass B navigates from `/` on the client with the diagnostics bridge open.

Protected routes are checked only as far as the redirect to OIDC login (49 routes).

| Finding | Cause | Fix and guard |
| --- | --- | --- |
| **One guest request exited the Node server** (`GET /shops/<missing>/campaigns/`, dev and production build) | The router catches each query promise created during `preload` but ignores what `preload` returns. `Promise.all([...])` and `async` preloads produced a promise whose rejection was unhandled. Six routes had this shape: shop campaigns, seller dashboard, seller campaigns, seller articles, seller subscription, storefront. | Preloads only warm queries. The seller storefront redirect is now rendered (its thrown redirect never navigated). New audit rule `preload-unhandled-promise`. New production check "rejecting route preloads do not exit the server", which fails on the old code. |
| Hydration key misses for `HeartIcon`/`ShopIcon` on `/`: detached, non-interactive icons in the Hero and SellerCTA buttons | `LinkButton`, `Button`, `Badge` and `Card` built their attribute rest by destructuring props. That read the `children` getter, creating a throwaway copy of the children that consumed hydration keys. | `omit(props, ...)` in all 7 UI primitives that destructured (`Input`, `Select`, `Textarea` too). Regression test `props-rest.test.tsx` (fails on old code). New audit rule `props-destructure`. |
| `STRICT_READ_UNTRACKED` on `/plants` and `/shops` | The effect that pushes filters to the URL read the current URL in its apply step. | Read the URL in the compute instead. |
| Filtered and paginated listing URLs rendered page 1, unfiltered, on the server (also true before the migration) | Filter state started from hard-coded defaults and was copied from the URL by a client-only effect. | Writable derived signals: `createSignal(() => urlField())`, one memo per URL field. No effect writes signals any more. Production check "SSR listing honours URL filters" (fails on old code). Browser check: deep-link prefill, typing updates the URL, back/forward restore the input. |
| Page-clamp effects read `page()` in apply (`shops/[slug]/products`, `ShopReviewsTab`, `PlantReviews`) | The apply step took an untracked snapshot. | `page()` moved into the compute. New audit rule `effect-apply-read`. The deliberate case in `DocumentUploader` is allowlisted. |
| `@solidjs/router` warned that `action` is deprecated | Renamed to `formAction` | 53 calls in 25 files renamed; it is an exact alias. |

### Not changed

- **Expected:** 404 resource errors on the missing-slug pages, and 302 redirects to login for protected routes.
- **Theme seed:** `theme-context.tsx` raised no `STRICT_READ_UNTRACKED` on any route.
- **Server-function noise:** on a missing shop, the articles and campaigns server functions respond with a masked 500. Production sends only `Internal Server Error`, with no stack. The page correctly shows "Shop not found" from the layout. These are noise in logs, not a user-facing bug.
- **Dev-only HMR breakage:** editing many files under a running dev server produced "Context has no provider" errors and missing lazy route assets. A restart cleared them.

### Open

- **`useAction`** is deprecated in router 2.x but still works: 58 call sites. Replacing it changes how submissions bind to the router, so it should land together with the Phase 4 flow tests.
- **`FALLBACK_FLASH`** (info) shows when navigating to `/cart` and to the plant 404 page.
- **Signed-in sweep (buyer and seller)** needs local test accounts. It should cover the `VerificationForm` seed and the writes through hooks defined in other files, which the static audit does not follow.
