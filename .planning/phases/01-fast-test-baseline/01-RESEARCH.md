# Phase 1: Fast Test Baseline - Research

**Researched:** 2026-12-25
**Domain:** Vitest 5 test configuration, test-file split, suite timing (SolidJS 2, jsdom, Node)
**Confidence:** HIGH (the proposed split and config were built and run in a temporary worktree, since removed)

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Unit test boundary

- **D-01:** Split test files that mix pure rules with database or route checks. Validation and other pure rules move into unit test files; mocked-database and route checks stay in integration files. This applies at least to `journeys`, `inquiries`, `media` and `siteMedia` in `apps/web/src/server/`, and to `apps/web/src/i18n/i18n.test.tsx`, which mixes pure helpers with rendered provider tests.
- **D-02:** Integration tests are named `*.integration.test.ts(x)`. A plain `*.test.ts(x)` file is a unit test. Existing integration files are renamed. — **Reversibility:** costly — every later phase adds test files using this naming, and the test configuration and docs depend on it.
- **D-03:** A test that passes a `Request` through a handler or middleware and checks the `Response` is an integration test, even when it runs in-process with fake bindings. This includes `middleware.test.ts`, API route tests and the `servePreview` cases in `preview.test.ts`.
- **D-04:** The Node environment is the only automatic guard for unit tests. Do not add a lint rule or import check. The documented rule and review cover database and network use.

#### Splitting large tests

- **D-05:** Split `HomePage.test.tsx` by first moving its tests unchanged into files next to the code they cover.
- **D-06:** After the move, trim overlapping checks in a separate commit. List each removed check and the test that still covers it.
- **D-07:** Split `admin.test.tsx` in this phase too, although TEST-04 only names `HomePage.test.tsx`. The user chose this over waiting for Phase 7.
- **D-08:** Use one test file per component, page or store. More jsdom files mean more environment setup, so planning must find a safe way to offset that cost and measure it.
- **D-09:** Keep page checks in all three languages (`en`, `zh-Hans`, `zh-Hant`). Only remove a check when another test already makes it for the same language.

#### Speed goals and timings

- **D-10:** Goals are relative. `pnpm test:unit` takes a small fraction of the full suite's time, and the full suite is not slower than before the phase, despite having more files.
- **D-11:** Measure the old and new versions on the same machine under the same conditions, several runs each. Record elapsed time, processor time, and the split between setup and test time. Keep 87.68 s as a reference figure.
- **D-12:** Record the timing table only in the Phase 1 folder under `.planning/`. `README.md` and `AGENTS.md` explain the commands without durations.
- **D-13:** Slowdowns are visible, not blocking. Do not add a time limit to CI; Vitest's printed duration breakdown is enough.

### Claude's Discretion

The user did not select the everyday test workflow for discussion. Planning decides:

- whether `pnpm check` runs unit tests before integration tests, as long as each suite runs once and all are covered
- whether to add a watch command
- which commands the docs recommend during development
- where shared test helpers live after the split
- how to configure the two groups in Vitest

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID      | Description                                                                                                         | Research Support                                                                                                    |
| ------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| TEST-01 | A developer can run `pnpm test:unit` for pure logic in Node, without jsdom, a database or a server                  | `unit` project (Node, 11 files, 109 tests, about 3.1 s processor time)                                              |
| TEST-02 | `pnpm test:integration` runs the remaining suites, and `pnpm test` still runs everything in CI                      | `integration-node` and `integration-dom` projects (40 files, 142 tests); `vitest run` runs all three in one process |
| TEST-03 | Before and after timings for the unit command and the full suite are recorded, split into setup and test time       | Measurement protocol and phase reporter below                                                                       |
| TEST-04 | `HomePage.test.tsx` is split into focused suites next to the code they cover, keeping every unique regression check | Block-by-block target map and name-parity script below                                                              |

</phase_requirements>

## Summary

One `vitest.config.ts` with three inline projects meets every goal: `unit` (Node, shared workers), `integration-node` (Node, `vmThreads`, so each file stays isolated) and `integration-dom` (jsdom, `isolate: false`). No new dependency and no test-body change is needed. In a temporary worktree the full split (20 files became 51) kept all 251 test names and statuses, typechecked, and ran in about 14 s of processor time against 36 s for the untouched baseline. `test:unit` took about 3.1 s. [VERIFIED: experiment, this session]

The split alone, without config changes, roughly doubles the cost: 74 s of processor time, because each jsdom file pays for its own process and environment. Disabling isolation everywhere is not safe: one of 18 shuffled runs failed 17 `admin-api` tests because `vi.mock` did not apply to an already-cached `auth.ts`. That is why the Node integration files keep isolation through `vmThreads`. [VERIFIED: experiment, this session]

The one remaining risk is that jsdom files now share one `window`, `document` and module graph when Vitest has one worker (this machine). A shared setup file must reset stores, `document.title`, `<html lang>`, history and storage, and jsdom tests should not rely on `vi.mock`.

**Primary recommendation:** Land the three-project config, the setup file and all renames in one atomic commit, then split files, then trim, then document.

## Project Constraints (from CLAUDE.md)

`CLAUDE.md` imports `AGENTS.md`. Directives that affect this phase:

- Run `pnpm check` (`format:check`, `lint`, `lint:design`, `typecheck`, `test`, `build`) before finishing, with zero warnings or errors.
- Use `oxlint` and `oxfmt` only. No ESLint or Prettier.
- Integrate into `main` and push after verification passes; no force-push; pause for a plain-language decision before new dependencies or destructive operations.
- No `alchemy deploy` or `destroy` without explicit confirmation.
- Keep `.worktrees/` ignored and never stage it or symlinked `node_modules`.
- Page routes keep passing `axe-core` checks (the suite is renamed, so the path in `AGENTS.md` changes).
- Keep modules SSR-safe; use `@solidjs/web`, never `solid-js/web`.

No `.claude/skills/` or `.agents/skills/` directory exists in the repository. [VERIFIED: `ls`, this session] The user-level `default-stack` skill section "Fast, meaningful tests" defines unit as pure in-process code with no database, network, server, DOM or browser.

## Architectural Responsibility Map

| Capability                    | Primary Tier                                    | Secondary Tier           | Rationale                                                   |
| ----------------------------- | ----------------------------------------------- | ------------------------ | ----------------------------------------------------------- |
| Unit and integration grouping | Test tooling (`apps/web/vitest.config.ts`)      | File names               | Projects select files by `.integration.` in the name (D-02) |
| Node guard for unit tests     | Vitest `unit` project                           | Docs and review          | D-04                                                        |
| Isolation and cleanup         | Vitest pool and `isolate` settings              | jsdom setup file         | Replaces repeated per-file `afterEach`                      |
| Commands                      | `apps/web/package.json` and root `package.json` | CI workflows (unchanged) | CI calls `pnpm check`, which calls `pnpm test`              |
| Timing record                 | Phase folder under `.planning/`                 | —                        | D-12                                                        |

## Standard Stack

### Core

| Library                | Version            | Purpose                              | Why Standard                                        |
| ---------------------- | ------------------ | ------------------------------------ | --------------------------------------------------- |
| `vitest`               | 5.1.2 (installed)  | Projects, pools, reporters           | Already in use [VERIFIED: installed `package.json`] |
| `jsdom`                | 31.3.0 (installed) | DOM environment                      | Already in use                                      |
| `@solidjs/vite-plugin` | 3.0.1 (installed)  | JSX transform and resolve conditions | Already in use                                      |

No alternative libraries are in scope.

## Package Legitimacy Audit

No packages are installed in this phase. Nothing to audit.

## Architecture Patterns

### Data flow

```text
pnpm test:unit ---------> vitest run --project unit
pnpm test:integration --> vitest run --project 'integration-*'
pnpm test (CI, check) --> vitest run  (all projects, one process)
                              |
      +-----------------------+---------------------------+
      |                       |                           |
    unit               integration-node            integration-dom
 *.test.ts(x)        *.integration.test.ts      *.integration.test.tsx
 env node            env node                   env jsdom
 forks, shared       vmThreads, isolated        forks, shared + setup file
```

### Pattern 1: Three inline projects (tested verbatim)

```ts
// apps/web/vitest.config.ts
import { fileURLToPath } from "node:url";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [solid()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "cloudflare:workers": fileURLToPath(
        new URL("./src/server/cloudflare-workers.mock.ts", import.meta.url),
      ),
    },
  },
  test: {
    passWithNoTests: true,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          isolate: false,
          include: ["src/**/*.{test,spec}.{ts,tsx}"],
          exclude: ["src/**/*.integration.{test,spec}.{ts,tsx}"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration-node",
          environment: "node",
          pool: "vmThreads",
          include: ["src/**/*.integration.{test,spec}.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration-dom",
          environment: "jsdom",
          isolate: false,
          include: ["src/**/*.integration.{test,spec}.tsx"],
          setupFiles: ["./src/dom-test-setup.ts"],
          restoreMocks: true,
          unstubEnvs: true,
          unstubGlobals: true,
        },
      },
    ],
  },
});
```

Why each setting matters:

- `environment` must be set **in each project**, not only by docblock. The Solid plugin reads `userConfig.test.environment` to choose resolve conditions: `serverTestPosture = isTestMode && (userConfig.test?.environment === "node" || ...)`. A probe confirmed `isServer=true` in `unit` and `false` in `integration-dom`. [VERIFIED: installed plugin `dist/esm/index.mjs` and probe]
- Remove the root `test.environment: "jsdom"`; `extends: true` would pass root options down. `extends: true` is the Vitest 5 default. [CITED: vitest.dev/guide/projects]
- Do not set `sharedViteServer: true`. The plugin sets it to `false` when `projects` exist so each project gets its own conditions. [VERIFIED: installed plugin source]
- `--project 'integration-*'` wildcards work. [VERIFIED: run, 40 files / 142 tests]
- `test.include` covers `.spec.` too, as today.
- `vitest.config.ts` is already typechecked (`apps/web/tsconfig.json` includes `*.ts`); `tsc --noEmit` passed with this config. [VERIFIED: run]
- Extension decides the integration environment: today every `.ts` integration file is server code and every `.tsx` one needs the DOM. Delete all `// @vitest-environment` docblocks so the config is the single source.

Scripts:

```jsonc
// apps/web/package.json
"test": "vitest run",
"test:unit": "vitest run --project unit",
"test:integration": "vitest run --project 'integration-*'",
// package.json (root)
"test:unit": "pnpm --filter @albatross/web test:unit",
"test:integration": "pnpm --filter @albatross/web test:integration",
```

Discretion recommendations: leave `pnpm check` calling `pnpm test` (one process; chaining the two scripts pays startup twice). Add no watch script; document `pnpm --filter @albatross/web exec vitest --project unit` for watching.

### Pattern 2: Shared jsdom setup (tested verbatim)

```ts
// apps/web/src/dom-test-setup.ts
import { cleanup } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach } from "vitest";
import { resetJourneysCacheForTests } from "./lib/journeysStore";
import { resetSiteMediaStoreForTests } from "./lib/siteMediaStore";

// jsdom files share one window and module graph (`isolate: false`).
beforeEach(() => {
  resetJourneysCacheForTests();
  resetSiteMediaStoreForTests();
  document.title = "";
  document.documentElement.lang = "";
  document.documentElement.dir = "";
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  cleanup();
  flush();
});
```

With this file and the three `restore/unstub` options, the generic per-file `afterEach` blocks can be deleted: 28 files were stripped and 6 shuffled runs passed (1 and 3 workers). Keep the `App.hydration` cleanup (`resetBrowserRouterForTests`, `delete globalThis._$HY`). [VERIFIED: experiment]

### Pattern 3: Shared fixtures

Put the admin fixtures (`SAMPLE_USER`, `SAMPLE_JOURNEY`, `SAMPLE_INQUIRIES`, `jsonResponse`, `SAMPLE_ASSET_1`, `SAMPLE_ASSET_2`, `SAMPLE_SITE_SLOTS`) in `apps/web/src/components/admin/admin-test-fixtures.ts`. The name must not contain `.test.`. Keep `dialog-test-utils.ts` where it is. Keep single-use helpers (`DualConsumer`, `DualMediaConsumer`, `readHeadAlternates`, mock-DB builders) in the file that uses them; `readHeadAlternates` is needed by `HomePage`, `JourneyDetailPage` and `NotFoundPage`, so it may move to a small `head-test-utils.ts`.

### Anti-Patterns to Avoid

- **Global `isolate: false`:** breaks `vi.mock` in `admin-api` depending on file order. It passes in the default order, so it would surface later as a flake.
- **`vmThreads`/`vmForks` for jsdom:** keeps isolation but fails `AdminLoginPage > opens Google's account selection page` with `TypeError: Cannot redefine property: window` (`vi.stubGlobal("window", ...)`). Fixing it means rewriting that test.
- **Splitting files with no config change:** 74 s processor time against 36 s.

## Test Inventory and Classification

Counts are from a real baseline run (251 tests in 20 files). "jsdom*" means the file pays for jsdom today although it does not need it. Lines from `wc`.

| File under `apps/web/src/`                  | Lines | Tests | Env today | Touches                                                  | Action                                                  |
| ------------------------------------------- | ----- | ----- | --------- | -------------------------------------------------------- | ------------------------------------------------------- |
| `lib/seo.test.ts`                           | 252   | 14    | jsdom*    | pure                                                     | stays unit                                              |
| `server/deployment.test.ts`                 | 63    | 10    | jsdom*    | pure                                                     | stays unit                                              |
| `server/env.test.ts`                        | 219   | 19    | node      | pure Config/Layer, fake binding objects, type assertions | stays unit                                              |
| `content/journeys/journeys.test.ts`         | 92    | 5     | node      | pure                                                     | stays unit                                              |
| `components/admin/routeGeometry.test.ts`    | 372   | 16    | jsdom*    | pure                                                     | stays unit                                              |
| `server/journeys.test.ts`                   | 443   | 14    | node      | pure + mocked D1 + route                                 | split 11 / 3                                            |
| `server/inquiries.test.ts`                  | 391   | 14    | node      | pure + mocked D1 + route                                 | split 7 / 7                                             |
| `server/media.test.ts`                      | 408   | 9     | node      | pure + fake R2/Images + route                            | split 5 / 4                                             |
| `server/siteMedia.test.ts`                  | 195   | 7     | node      | pure + mocked D1 + route                                 | split 5 / 2                                             |
| `server/preview.test.ts`                    | 50    | 6     | jsdom*    | pure + middleware Request/Response                       | split 4 / 2                                             |
| `i18n/i18n.test.tsx`                        | 430   | 16    | jsdom     | pure + rendered provider                                 | split 13 (`i18n.test.ts`) / 3 (`.integration.test.tsx`) |
| `server/auth.test.ts`                       | 272   | 16    | node      | `node:sqlite`, Better Auth, routes                       | rename `.integration`                                   |
| `server/api/routes/admin/admin-api.test.ts` | 694   | 17    | node      | routes, `vi.mock` of 5 modules                           | rename `.integration`                                   |
| `middleware.test.ts`                        | 87    | 6     | node      | Request/Response                                         | rename `.integration`                                   |
| `db/across-iberia-migration.test.ts`        | 148   | 4     | node      | `node:sqlite`                                            | rename `.integration`                                   |
| `db/google-migration.test.ts`               | 58    | 2     | node      | `node:sqlite`                                            | rename `.integration`                                   |
| `App.hydration.test.tsx`                    | 94    | 2     | jsdom     | hydration, router                                        | rename `.integration`                                   |
| `pages/a11y.test.tsx`                       | 93    | 10    | jsdom     | rendered pages, axe                                      | rename `.integration`                                   |
| `pages/HomePage.test.tsx`                   | 1286  | 45    | jsdom     | components, stores, mocked `fetch`, sitemap route        | rename, then split into 20                              |
| `components/admin/admin.test.tsx`           | 983   | 19    | jsdom     | components, mocked `fetch`                               | rename, then split into 7                               |

Result: 11 unit files (109 tests), 11 Node integration files (64 tests), 29 jsdom files (78 tests).

### Block placement in the mixed files (D-01)

| File        | Unit (`*.test.ts`)                                                                                                                                        | Integration (`*.integration.test.ts`)                                         |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `journeys`  | `validateJourneyInput` (10), `static fallbacks without DB` (1)                                                                                            | `repository functions with DB` (2), `GET /api/journeys` (1)                   |
| `inquiries` | `validateCreateInquiryInput` (5), `validateUpdateInquiryInput` (2)                                                                                        | `repository functions with DB` (1), `POST /api/inquiries` (6)                 |
| `media`     | `isValidMediaKey` (2), both `validation and in-memory fallback` tests (2), `parses and snaps width...` (1, currently nested under `GET /api/media/[key]`) | `R2 bucket integration` (1), the other three `GET /api/media/[key]` tests     |
| `siteMedia` | `slot registry and URL safety` (2), `validateSiteMediaInput` (2), `merges defaults...in memory` (1)                                                       | `reads, upserts, and resets slots using AppDb` (1), `GET /api/site-media` (1) |
| `preview`   | `uses the designed fallback for %s` (4)                                                                                                                   | `serves JPEGs and falls back on transform failure` (2)                        |
| `i18n`      | the four pure `describe` blocks (13), with `collectLeafKeys`                                                                                              | `I18nProvider and useI18n` (3), with its three consumers                      |

Keep the outer `describe` titles in both halves so test names match before and after. Keep `beforeEach(resetInMemory...Store)` in both halves of `media` and `siteMedia`. The in-memory fallback tests count as unit because they need no database, network or DOM.

## HomePage.test.tsx Move Map (D-05, D-08)

All targets are `*.integration.test.tsx` unless stated. No target uses `vi.mock`.

| Source block                                         | Tests | Target under `apps/web/src/`                    | Extra setup                                           |
| ---------------------------------------------------- | ----- | ----------------------------------------------- | ----------------------------------------------------- |
| `HomePage` (staging noindex, 3-locale sections)      | 4     | `pages/HomePage.integration.test.tsx`           | `vi.stubEnv` (keep its `finally`)                     |
| `IberiaRouteMap`                                     | 1     | `components/IberiaRouteMap...`                  |                                                       |
| `InquiryForm`                                        | 5     | `components/InquiryForm...`                     | `fetch` spy                                           |
| `FaqAccordion`                                       | 1     | `components/FaqAccordion...`                    |                                                       |
| `SiteHeader`                                         | 1     | `components/SiteHeader...`                      | `stubDialog`                                          |
| Subpages `renders $name...`, JourneysPage row        | 1     | `pages/journeys/JourneysPage...`                |                                                       |
| `respects an empty published catalog...`             | 1     | same (also renders `HomePage`)                  | `fetch` spy                                           |
| `renders JourneysPage catalog...`                    | 1     | same                                            |                                                       |
| Subpages row ExperiencesPage                         | 1     | `pages/ExperiencesPage...`                      |                                                       |
| Subpages row AboutPage                               | 1     | `pages/AboutPage...`                            |                                                       |
| Subpages row InquirePage                             | 1     | `pages/InquirePage...`                          |                                                       |
| `omits empty journey facts...`                       | 1     | `components/JourneyDetail...`                   |                                                       |
| `registers all localized routes...`                  | 1     | `router.integration.test.tsx`                   | loads the whole app, so not unit                      |
| `PrivacyPage`                                        | 3     | `pages/PrivacyPage...`                          |                                                       |
| `journeysStore`                                      | 1     | `lib/journeysStore...`                          | `DualConsumer`, `fetch` spy                           |
| `JourneyDetailPage`                                  | 4     | `pages/journeys/JourneyDetailPage...`           |                                                       |
| `NotFoundPage`                                       | 2     | `pages/NotFoundPage...`                         |                                                       |
| `sitemap.xml route`                                  | 1     | `server/api/sitemap.integration.test.ts` (Node) | passes in Node                                        |
| `AdminLoginPage`                                     | 10    | `pages/admin/AdminLoginPage...`                 | `vi.stubGlobal("window")`; describe-level `afterEach` |
| `siteMedia...` dedup test and three-page wiring test | 2     | `lib/siteMediaStore...`                         | `DualMediaConsumer`; keep the wiring test whole       |
| `...stop.image...RouteMap`                           | 1     | `components/RouteMap...`                        |                                                       |
| `...JourneyCard and JourneyDetailPage coverImage`    | 1     | `components/JourneyCard...`                     | `fetch` spy                                           |

Total 45.

## admin.test.tsx Move Map (D-07)

| `describe`           | Tests | Target                                 | Fixtures                 |
| -------------------- | ----- | -------------------------------------- | ------------------------ |
| `AdminShell`         | 6     | `components/admin/AdminShell...`       | user, `jsonResponse`     |
| `JourneyEditor`      | 5     | `components/admin/JourneyEditor...`    | journey                  |
| `InquiryList`        | 3     | `components/admin/InquiryList...`      | inquiries                |
| `RouteMapBuilder`    | 2     | `components/admin/RouteMapBuilder...`  | catalog only             |
| `ImageUploadField`   | 1     | `components/admin/ImageUploadField...` | assets                   |
| `MediaManager`       | 1     | `components/admin/MediaManager...`     | assets, slots            |
| `AdminDashboardPage` | 1     | `pages/admin/AdminDashboardPage...`    | user, journey, inquiries |

All admin cleanup (`cleanup`, `flush`, restore mocks, history) is covered by the setup file.

## Overlap Candidates for the Trim Commit (D-06, D-09)

The overlap is small. Do not expect a speed gain from trimming. These are candidates from reading the code, to confirm per check:

| Candidate to remove                                                             | Still covered by                                        | Note                                                                                        |
| ------------------------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `InquiryForm` preselection test, second half (`initialJourney="across-iberia"`) | `keeps the selected journey when the catalog refreshes` | `across-iberia` is also the first option, so this half cannot fail on a broken preselection |
| `AdminShell` `marks the Media nav link...`: the `href` assertion                | `renders navigation, user info, and children...`        | keep `aria-current`                                                                         |
| `HomePage` locale test: `expect(alternates).toHaveLength(4)`                    | the `toEqual` on the next line                          | per locale                                                                                  |
| `JourneyDetailPage` unknown slug: `robots` assertion                            | `NotFoundPage` `en` row                                 | keep the 404 heading; arguably keep both, since it checks the page wiring                   |

Not overlaps: `SiteHeader` drawer vs `App.hydration` drawer (the latter covers the lazy router; the former covers native `cancel`); page SEO tests vs `seo.test.ts` (wiring vs builders); `a11y` vs heading assertions.

## Don't Hand-Roll

| Problem               | Don't Build                               | Use Instead                              | Why                                            |
| --------------------- | ----------------------------------------- | ---------------------------------------- | ---------------------------------------------- |
| Grouping suites       | Filename filters or two config files      | `test.projects`                          | One process, one config, `--project` filtering |
| Offsetting jsdom cost | Merged test files or a custom environment | `isolate: false` per project             | Built in                                       |
| Node isolation        | `vi.resetModules` in tests                | `pool: "vmThreads"`                      | No test changes                                |
| Phase timings         | Parsing terminal output                   | Reporter using `TestModule.diagnostic()` | Exact milliseconds                             |
| Test-loss proof       | Counting by eye or `vitest list`          | JSON reporter comparison                 | `list` parses statically and showed 212 of 251 |

## Common Pitfalls

### Pitfall 1: Shared jsdom lets stale state satisfy assertions

With one worker, all jsdom files run in one `window`. A probe showed `document.title` and `<html lang>` carried from file to file, so a `waitFor` on a title could pass from an earlier render. Reset them in the setup file. With several workers (CI), each file gets a fresh environment but modules stay cached per worker, so behaviour differs by core count. [VERIFIED: probe]

### Pitfall 2: `vi.mock` in a shared project

A module already imported by an earlier file is not re-mocked. No jsdom test uses `vi.mock` today. Document that a test needing it belongs in an isolated project, since Phase 7 rewrites admin tests.

### Pitfall 3: A moved test can newly fail lint

`oxc/no-map-spread` fires on the `RouteMap` test once it is in its own file, although the baseline lints clean. Add `// oxlint-disable-next-line oxc/no-map-spread -- <reason>` (TYPE-03 wants one rule and a reason). Run `pnpm lint` after the move, not only the tests.

### Pitfall 4: Config and renames must land together

`HomePage.test.tsx` without `.integration` would be picked up by the Node `unit` project and fail. Rename all integration files in the same commit as the config. That intermediate state was verified: 20 files, 251 tests pass.

### Pitfall 5: `it.each` table split

`renders $name with single h1...` is one `it.each` over four pages. One file per page means copying the body with one row each. Names stay the same; the `expect(` count rises.

### Pitfall 6: Unit tests run the server build of Solid

In `unit`, `isServer` is true and client effects do not run. A future store or reactivity test belongs in integration.

### Pitfall 7: Unfair timings

Vitest 5 caches transforms on disk (`node_modules/.vitest-cache`). Use `--no-fsModuleCache` for every measured run. Elapsed time swung from 22 s to 40 s for the same candidate under load; processor time stayed within 0.7 s.

### Pitfall 8: Duplicate test names

`auth.test.ts > ... rejects unsafe mutations with missing or foreign origin` appears twice (`it.each` without a placeholder). Compare name **counts**, not sets.

## Measurements (research runs, not the phase record)

Commit `124dc16`, one core, Node 24.12.0, cold transforms, alternating runs, load 1.7 to 2.5. Processor time is `user + sys`. Phase columns are sums of Vitest per-file diagnostics, run 1.

| Run                   | Elapsed (3 runs)     | Processor (3 runs)   | jsdom env | setup | import | tests |
| --------------------- | -------------------- | -------------------- | --------- | ----- | ------ | ----- |
| Baseline, 20 files    | 37.2 / 36.8 / 38.9 s | 36.4 / 36.1 / 36.3 s | 7.2 s     | 5.4 s | 14.2 s | 6.0 s |
| Candidate, 51 files   | 14.5 / 14.4 / 14.3 s | 14.2 / 14.1 / 14.0 s | 0.9 s     | 0.7 s | 6.4 s  | 4.5 s |
| Candidate `unit` only | 3.2 / 3.2 / 3.1 s    | 3.1 / 3.1 / 3.0 s    | 0         | 0     | 1.9 s  | 0.2 s |

Under load 2.6 to 4.9 the same pattern held: baseline 83 to 103 s elapsed (about 39 s processor), candidate 22 to 40 s (about 15 s), unit 3.6 to 8.4 s (about 3.2 s). Config and renames only (20 files): 13.9 s elapsed. With `--maxWorkers=3` (a stand-in for CI): baseline 38.1 s processor, candidate 22.5 s.

Variants tried on the split tree (single runs, processor time):

| Variant                                  | Processor      | Result                                               |
| ---------------------------------------- | -------------- | ---------------------------------------------------- |
| `forks`, isolated (split with no tuning) | 74 s           | pass                                                 |
| `threads`, isolated                      | 72 s           | pass                                                 |
| `vmThreads` or `vmForks` everywhere      | 21 s           | 1 failure (window stub)                              |
| `isolate: false` everywhere              | 13 to 15 s     | order-dependent `vi.mock` failure (1 of 18 shuffles) |
| shared jsdom + isolated `forks` Node     | 24 s           | pass                                                 |
| **shared jsdom + `vmThreads` Node**      | **15 s**       | pass, 12 of 12 shuffles at 1 and 3 workers           |
| `unit` isolated vs shared                | 7.3 s vs 3.3 s | pass                                                 |

A further lever, not needed: the Solid plugin auto-adds `@testing-library/jest-dom/vitest` as a setup file in jsdom projects, and no test uses its matchers. Removing that unused devDependency is out of scope. [VERIFIED: plugin source, probe, grep]

## Measurement Protocol (D-11, TEST-03)

1. Record the pre-phase SHA before any test or config change. Create the baseline tree from it: `git worktree add --detach <dir-outside-repo-on-same-disk> <sha>` then `pnpm install --frozen-lockfile`. Do not use `/tmp` here: it is a `tmpfs`.
2. From each tree's `apps/web`, alternate baseline, candidate and candidate-unit, at least 3 rounds; report every run, the median and `uptime` load.

```bash
/usr/bin/time -f "elapsed=%es user=%Us sys=%Ss" \
  ./node_modules/.bin/vitest run --no-fsModuleCache \
  --reporter=default --reporter=/abs/path/phase-reporter.mjs
# unit: add --project unit
```

3. There is no unit command before the phase. Record "before" for the unit command as the full suite, and say so.
4. Keep 87.68 s (22.04 s jsdom) as a labelled historical reference only; it was taken under different load.
5. Remove the worktree with `git worktree remove`.

Keep the reporter outside the repository (or make sure `pnpm lint` and `pnpm format:check` accept it: both cover `.planning/`).

## Code Examples

### Phase reporter (tested)

```js
export default class PhaseReporter {
  onTestRunEnd(modules) {
    const sum = { files: 0, environment: 0, prepare: 0, setup: 0, collect: 0, tests: 0 };
    for (const m of modules) {
      const d = m.diagnostic();
      sum.files += 1;
      sum.environment += d.environmentSetupDuration;
      sum.prepare += d.prepareDuration;
      sum.setup += d.setupDuration;
      sum.collect += d.collectDuration;
      sum.tests += d.duration;
    }
    for (const k of Object.keys(sum)) sum[k] = Math.round(sum[k]);
    process.stdout.write(`PHASES_MS ${JSON.stringify(sum)}\n`);
  }
}
```

Vitest's own `Duration` line prints percentages only.

### Name parity (tested; 251 before, 251 after, 0 differences)

```bash
# in each tree's apps/web
./node_modules/.bin/vitest run --reporter=json --outputFile.json=/abs/before.json   # and after.json
node -e '
const load=p=>{const m=new Map();for(const f of require(p).testResults)for(const a of f.assertionResults){
const k=[...a.ancestorTitles,a.title].join(" > ")+" ["+a.status+"]";m.set(k,(m.get(k)||0)+1)}return m};
const a=load(process.argv[1]),b=load(process.argv[2]);
const n=m=>[...m.values()].reduce((x,y)=>x+y,0);
const diff=[...new Set([...a.keys(),...b.keys()])].filter(k=>a.get(k)!==b.get(k));
console.log(n(a),n(b),diff);process.exit(diff.length?1:0)' /abs/before.json /abs/after.json
```

Names do not prove bodies are unchanged. Review the move commit with `git diff --color-moved=dimmed-zebra --color-moved-ws=allow-indentation-change`. Allowed edits: imports, shared cleanup, `it.each` row split, one lint comment, fixture imports.

## Repository References to Update

| Location                          | Today                                         | Change                                                                  |
| --------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------- |
| `apps/web/vitest.config.ts:15-19` | `environment: "jsdom"`, one `include`         | three projects                                                          |
| `apps/web/package.json:12`        | `"test": "vitest run"`                        | add `test:unit`, `test:integration`                                     |
| `package.json:23`                 | `"test": "pnpm --filter @albatross/web test"` | add both scripts                                                        |
| `AGENTS.md:49`                    | `pnpm test` row                               | add two rows; state the naming rule (D-02, D-04) and the `vi.mock` note |
| `AGENTS.md:83`                    | `apps/web/src/pages/a11y.test.tsx`            | `a11y.integration.test.tsx`                                             |
| `README.md:90`                    | `pnpm test` row                               | add two rows, no durations (D-12)                                       |
| `README.md:61`                    | `vitest.config.ts` tree comment               | optional wording                                                        |
| `.planning/codebase/TESTING.md`   | old names and config                          | optional refresh                                                        |

No change needed: `.github/workflows/ci.yml:37` and `deploy.yml:50` run `pnpm check`; `.oxlintrc.json:70` globs `**/*.test.ts(x)` and `apps/web/vite.config.ts:13` has `routeFileIgnorePattern: "\\.(test|spec)\\.tsx?$"`, both matching `.integration.test.`; `apps/web/tsconfig.json` includes all of `src`. Use `git mv` for renames.

## State of the Art

| Old Approach            | Current Approach                                     | Impact                 |
| ----------------------- | ---------------------------------------------------- | ---------------------- |
| `vitest.workspace` file | `test.projects` with inline `extends: true` default  | one config file        |
| Transform cache opt-in  | `fsModuleCache` on by default in the installed 5.1.2 | disable when measuring |

`vitest doctor` exists in 5.1.2 and benchmarks pool and isolation settings; it was not used because the variants were measured directly.

## Environment Availability

| Dependency      | Required By | Available                                                              | Version                                 | Fallback                           |
| --------------- | ----------- | ---------------------------------------------------------------------- | --------------------------------------- | ---------------------------------- |
| Node            | tests       | yes                                                                    | default `node` 22.22.1; 24.12.0 via nvm | CI uses `"24"`                     |
| pnpm            | scripts     | only after `export PATH="$HOME/.nvm/versions/node/v24.12.0/bin:$PATH"` | 12.30.1                                 | —                                  |
| `/usr/bin/time` | timings     | yes                                                                    | GNU                                     | —                                  |
| CPU             | timings     | 1 core, shared with other work                                         | —                                       | alternate runs, use processor time |

Both local Node versions are below the `jsdom@31.3.0` engine range (`^22.22.2 || ^24.15.0 || >=26.0.0`). `pnpm install` warns and all tests pass. [VERIFIED: install log]

## Validation Architecture

### Test Framework

| Property           | Value                          |
| ------------------ | ------------------------------ |
| Framework          | Vitest 5.1.2                   |
| Config file        | `apps/web/vitest.config.ts`    |
| Quick run command  | `pnpm test:unit` (new)         |
| Full suite command | `pnpm test`; gate `pnpm check` |

### Phase Requirements to Test Map

| Req ID  | Behavior                                        | Test Type                   | Automated Command                                                    | File Exists?           |
| ------- | ----------------------------------------------- | --------------------------- | -------------------------------------------------------------------- | ---------------------- |
| TEST-01 | unit runs in Node, 109 tests, no jsdom          | smoke                       | `pnpm test:unit`; reporter shows `environment: 0`                    | script: Wave 0         |
| TEST-02 | integration runs the other 142; `test` runs 251 | smoke                       | `pnpm test:integration`; `pnpm test`                                 | script: Wave 0         |
| TEST-03 | timing table recorded                           | manual record from commands | protocol above                                                       | Wave 0 (reporter)      |
| TEST-04 | no test lost, big files gone                    | parity                      | name-parity script; `test ! -e apps/web/src/pages/HomePage.test.tsx` | Wave 0 (parity script) |

Also check once: a temporary unit test touching `document` fails (the D-04 guard), and three `--sequence.shuffle.files --sequence.seed=N` runs pass at `--maxWorkers=1` and `3`. The shuffle check covers the shared-state risk.

### Sampling Rate

- **Per task commit:** `pnpm test` (about 15 s of processor time after the config lands), plus `pnpm lint` and `pnpm typecheck`
- **Per wave merge:** `pnpm check`
- **Phase gate:** `pnpm check` green, parity clean, timings recorded

### Wave 0 Gaps

- [ ] Baseline SHA, baseline JSON names and baseline timings, captured before any change
- [ ] Phase reporter and parity script (temporary files)
- Framework install: none

### Suggested commit order

1. Config, setup file, scripts, all renames (including `HomePage` and `admin`), docblocks removed.
2. Split the six mixed files (D-01).
3. Move `HomePage` tests (D-05).
4. Split `admin` tests (D-07).
5. Trim, listing each removed check (D-06).
6. Docs; record after-timings in the phase folder.

Each commit must pass `pnpm check`.

## Security Domain

### Applicable ASVS Categories

| ASVS Category         | Applies               | Standard Control                                               |
| --------------------- | --------------------- | -------------------------------------------------------------- |
| V2 Authentication     | regression tests only | keep `auth.integration.test.ts` (16) and `AdminLoginPage` (10) |
| V3 Session Management | regression tests only | same files                                                     |
| V4 Access Control     | regression tests only | `admin-api` 401 enforcement                                    |
| V5 Input Validation   | regression tests only | validators move to unit files                                  |
| V6 Cryptography       | no                    | —                                                              |

No application code changes.

### Known Threat Patterns

| Pattern                                                        | STRIDE                 | Standard Mitigation                                            |
| -------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------- |
| A security check silently dropped or no longer run in the move | Tampering              | name parity, `pnpm test` runs all projects, trim list reviewed |
| An auth test passing because a mock or shared state leaked     | Elevation of privilege | `admin-api` and `auth` stay isolated (`vmThreads`)             |

The trim commit should not remove any auth, CSP, upload-validation or unsafe-URL check.

## Assumptions Log

| #   | Claim                                                                                                                     | Section                 | Risk if Wrong                                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------------------------------------- |
| A1  | The CI runner has several cores, so Vitest uses more than one worker there; `--maxWorkers=3` on one core stands in for it | Measurements, Pitfall 1 | CI duration or ordering differs; check the first CI run's `Duration` line |

CI test duration was not observed: the run log came back empty.

## Open Questions (RESOLVED)

None blocks planning. Two judgement calls are recommended above and can be changed cheaply: the in-memory media fallback tests as unit, and the route-tree test as integration.

## Sources

### Primary (HIGH confidence)

- Experiments in a temporary worktree at `124dc16` (configs, split, timings, shuffles)
- Installed `vitest@5.1.2` source and types (pool scheduling, sequencer, `ModuleDiagnostic`, CLI help)
- Installed `@solidjs/vite-plugin@3.0.1` source (test posture, conditions, jest-dom injection)
- Repository files listed above

### Secondary (MEDIUM confidence)

- https://vitest.dev/guide/projects
- https://vitest.dev/guide/improving-performance

## Metadata

**Confidence breakdown:** Stack HIGH (installed versions). Architecture HIGH (built and run). Pitfalls HIGH (observed), except CI behaviour (MEDIUM).

**Research date:** 2026-12-25
**Valid until:** about 2027-01-24, or until Vitest or the Solid plugin is upgraded
