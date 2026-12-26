---
phase: 01-fast-test-baseline
reviewed: 2026-12-26T06:43:19Z
depth: standard
files_reviewed: 54
files_reviewed_list:
  - apps/web/package.json
  - apps/web/src/App.hydration.integration.test.tsx
  - apps/web/src/components/FaqAccordion.integration.test.tsx
  - apps/web/src/components/IberiaRouteMap.integration.test.tsx
  - apps/web/src/components/InquiryForm.integration.test.tsx
  - apps/web/src/components/JourneyCard.integration.test.tsx
  - apps/web/src/components/JourneyDetail.integration.test.tsx
  - apps/web/src/components/RouteMap.integration.test.tsx
  - apps/web/src/components/SiteHeader.integration.test.tsx
  - apps/web/src/components/admin/AdminShell.integration.test.tsx
  - apps/web/src/components/admin/ImageUploadField.integration.test.tsx
  - apps/web/src/components/admin/InquiryList.integration.test.tsx
  - apps/web/src/components/admin/JourneyEditor.integration.test.tsx
  - apps/web/src/components/admin/MediaManager.integration.test.tsx
  - apps/web/src/components/admin/RouteMapBuilder.integration.test.tsx
  - apps/web/src/components/admin/admin-test-fixtures.ts
  - apps/web/src/content/journeys/journeys.test.ts
  - apps/web/src/db/across-iberia-migration.integration.test.ts
  - apps/web/src/db/google-migration.integration.test.ts
  - apps/web/src/dom-test-setup.ts
  - apps/web/src/head-test-utils.ts
  - apps/web/src/i18n/i18n.integration.test.tsx
  - apps/web/src/i18n/i18n.test.ts
  - apps/web/src/lib/journeysStore.integration.test.tsx
  - apps/web/src/lib/siteMediaStore.integration.test.tsx
  - apps/web/src/middleware.integration.test.ts
  - apps/web/src/pages/AboutPage.integration.test.tsx
  - apps/web/src/pages/ExperiencesPage.integration.test.tsx
  - apps/web/src/pages/HomePage.integration.test.tsx
  - apps/web/src/pages/InquirePage.integration.test.tsx
  - apps/web/src/pages/NotFoundPage.integration.test.tsx
  - apps/web/src/pages/PrivacyPage.integration.test.tsx
  - apps/web/src/pages/a11y.integration.test.tsx
  - apps/web/src/pages/admin/AdminDashboardPage.integration.test.tsx
  - apps/web/src/pages/admin/AdminLoginPage.integration.test.tsx
  - apps/web/src/pages/journeys/JourneyDetailPage.integration.test.tsx
  - apps/web/src/pages/journeys/JourneysPage.integration.test.tsx
  - apps/web/src/router.integration.test.tsx
  - apps/web/src/server/api/routes/admin/admin-api.integration.test.ts
  - apps/web/src/server/api/sitemap.integration.test.ts
  - apps/web/src/server/auth.integration.test.ts
  - apps/web/src/server/env.test.ts
  - apps/web/src/server/inquiries.integration.test.ts
  - apps/web/src/server/inquiries.test.ts
  - apps/web/src/server/journeys.integration.test.ts
  - apps/web/src/server/journeys.test.ts
  - apps/web/src/server/media.integration.test.ts
  - apps/web/src/server/media.test.ts
  - apps/web/src/server/preview.integration.test.ts
  - apps/web/src/server/preview.test.ts
  - apps/web/src/server/siteMedia.integration.test.ts
  - apps/web/src/server/siteMedia.test.ts
  - apps/web/vitest.config.ts
  - package.json
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
  necessity: 0
status: issues_found
---

# Phase 1: Code Review Report

**Reviewed:** 2026-12-26T06:43:19Z
**Depth:** standard
**Files Reviewed:** 54
**Status:** issues_found

## Summary

The reorganization itself holds up. No test was lost, no suite is left out of `pnpm test`, and no
moved test was found to have become unable to fail. The two warnings are latent isolation gaps in the
new shared-module-graph setup: no existing test fails because of them, but a later test can.

What was checked (on a scratch copy outside the repository, with Vite's `server.fs.strict` turned off
there so the symlinked `node_modules` would load):

- 251 tests pass before (`8e267fb`, 20 files) and after (51 files), with an identical multiset of full
  test names.
- The only assertions removed are the three listed in `01-TRIM.md`. A line-level comparison of old
  and new test files showed bodies moved unchanged; long moved bodies were verified that way rather
  than all re-read line by line.
- `unit` (109) + `integration-node` (64) + `integration-dom` (78) account for all 251.
- `unit` and `integration-dom` passed under six shuffle seeds, and each of the 29 jsdom files passed
  when run alone.
- `document.head` and `document.body` carry nothing over from earlier jsdom files, and the setup file's
  store reset is visible to the next test's first synchronous read.

`pnpm check` (lint, typecheck, build) was not re-run for this review.

## Warnings

### WR-01: Store reset does not cancel in-flight requests, so one test's response can reach the next

**File:** `apps/web/src/dom-test-setup.ts:9-10` (with `apps/web/src/lib/journeysStore.ts:35-39,71-75`
and `apps/web/src/lib/siteMediaStore.ts:112-116,148-152`)

**Issue:** The reset helpers clear `hasFetched`, `inFlightRequest` and the cached signal, but the old
async request keeps running. If it settles after the reset, it writes its data into the cache, sets
`hasFetched = true` and clears `inFlightRequest` (even if that now belongs to the next test). A probe
confirmed it: test A left `/api/journeys` pending, test B released it after the reset, and B then made
no fetch call and rendered A's two journeys. The store code predates this phase; the exposure is new,
because jsdom files now share the store (`isolate: false`). No current test was observed to fail from
this.

**Fix:** Discard results from before the last reset (same change in both stores):

```ts
let generation = 0;

// inside ensureJourneysLoaded
const started = generation;
inFlightRequest = (async () => {
  try {
    // ...
    const payload = (await response.json()) as { journeys?: Journey[] };
    if (started !== generation) return;
    // ...
  } finally {
    if (started === generation) inFlightRequest = null;
  }
})();

// inside resetJourneysCacheForTests
generation += 1;
```

### WR-02: The `unit` project shares one module graph with no isolation guards, and the rules do not say so

**File:** `apps/web/vitest.config.ts:19-27` (documentation: `AGENTS.md:100`)

**Issue:** `unit` sets `isolate: false` without `restoreMocks`, `unstubEnvs` or `unstubGlobals`, which
only `integration-dom` has. `AGENTS.md` warns about shared state for jsdom files only. Two probes
confirmed the effect:

- A `vi.stubGlobal` value and a write to the `cloudflare:workers` mock `env` made in one unit file were
  still visible in the next file.
- A unit file that called `vi.mock("./leaf")` and imported `./mid` (which imports `./leaf`) got the
  real `leaf`, because an earlier file had already loaded `./mid`. The mock was ignored without any
  error, so the outcome depends on file order.

No current unit test uses `vi.mock` or stubs, so this is latent. Introduced by this phase.

**Fix:** Add the three guards to the `unit` project, and either drop `isolate: false` there (measure
the cost) or state in `AGENTS.md` that unit files also share modules and must not use `vi.mock`.

```ts
test: {
  name: "unit",
  environment: "node",
  isolate: false,
  restoreMocks: true,
  unstubEnvs: true,
  unstubGlobals: true,
  // include / exclude unchanged
},
```

The guards do not undo direct writes to the `env` mock or fix the ignored `vi.mock`.

## Info

### IN-01: Some module-level and window state still carries across jsdom files

**File:** `apps/web/src/dom-test-setup.ts:8-16` (sources: `apps/web/src/lib/theme.ts:10-11,121-125`,
`apps/web/src/App.hydration.integration.test.tsx:48-54`)

**Issue:** The setup does not reset the theme store (`themeSignal`, `initializedOnClient`) or
`data-theme`. The hydration test also leaves a TanStack browser router's history undestroyed:
`resetBrowserRouterForTests()` only drops the reference, and a probe showed
`window.history.replaceState` still patched in a later file. No current test depends on either. A
future theme test that seeds `localStorage` could pass alone and fail after a file that already
rendered the theme toggle, because `initializedOnClient` stays `true`.

**Fix:** Add a theme reset helper to the setup file, and destroy the router's history in
`resetBrowserRouterForTests()` (or in the hydration test's `afterEach`).

### IN-02: `passWithNoTests` lets an empty project pass

**File:** `apps/web/vitest.config.ts:16`

**Issue:** If an `include` pattern stops matching (a typo, a moved folder), that project runs nothing
and `pnpm test` can still exit successfully. The setting predates this phase, but there are now three
patterns that can each silently miss.

**Fix:** Remove `passWithNoTests: true`; all three projects have tests.

### IN-03: The `vmThreads` comment gives a misleading reason

**File:** `apps/web/vitest.config.ts:33-34`

**Issue:** Per-file `vi.mock` separation in `integration-node` comes from per-file isolation, which the
default `forks` pool also provides (confirmed by probe). A maintainer could conclude that the pool must
not change for correctness. In one run on a loaded machine `vmThreads` was much faster than `forks`
(12 s against 51 s), which may be the real reason.

**Fix:** Reword, for example: "Each file gets its own modules (needed for `vi.mock`); `vmThreads` is
used instead of the default pool for speed."

---

_Reviewed: 2026-12-26T06:43:19Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
