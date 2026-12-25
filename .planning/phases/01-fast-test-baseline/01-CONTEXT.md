# Phase 1: Fast Test Baseline - Context

**Gathered:** 2026-12-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Developers get a fast, documented `pnpm test:unit` for pure logic in Node, and a separate `pnpm test:integration` for everything else. `pnpm test` and CI still run every suite. The large `HomePage.test.tsx` and `admin.test.tsx` are split into focused files, and before/after timings are recorded.

This phase changes tests, test configuration, scripts and documentation. It does not change application behavior. Browser end-to-end tests are v2 (E2E-01).

</domain>

<decisions>
## Implementation Decisions

### Unit test boundary

- **D-01:** Split test files that mix pure rules with database or route checks. Validation and other pure rules move into unit test files; mocked-database and route checks stay in integration files. This applies at least to `journeys`, `inquiries`, `media` and `siteMedia` in `apps/web/src/server/`, and to `apps/web/src/i18n/i18n.test.tsx`, which mixes pure helpers with rendered provider tests.
- **D-02:** Integration tests are named `*.integration.test.ts(x)`. A plain `*.test.ts(x)` file is a unit test. Existing integration files are renamed. — **Reversibility:** costly — every later phase adds test files using this naming, and the test configuration and docs depend on it.
- **D-03:** A test that passes a `Request` through a handler or middleware and checks the `Response` is an integration test, even when it runs in-process with fake bindings. This includes `middleware.test.ts`, API route tests and the `servePreview` cases in `preview.test.ts`.
- **D-04:** The Node environment is the only automatic guard for unit tests. Do not add a lint rule or import check. The documented rule and review cover database and network use.

### Splitting large tests

- **D-05:** Split `HomePage.test.tsx` by first moving its tests unchanged into files next to the code they cover.
- **D-06:** After the move, trim overlapping checks in a separate commit. List each removed check and the test that still covers it.
- **D-07:** Split `admin.test.tsx` in this phase too, although TEST-04 only names `HomePage.test.tsx`. The user chose this over waiting for Phase 7.
- **D-08:** Use one test file per component, page or store. More jsdom files mean more environment setup, so planning must find a safe way to offset that cost and measure it.
- **D-09:** Keep page checks in all three languages (`en`, `zh-Hans`, `zh-Hant`). Only remove a check when another test already makes it for the same language.

### Speed goals and timings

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

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and requirements

- `.planning/ROADMAP.md` — Phase 1 goal and success criteria
- `.planning/REQUIREMENTS.md` — TEST-01 to TEST-04
- `.planning/PROJECT.md` — milestone goal 8 (test pyramid), constraints and delivery rules

### Testing standard and findings

- `~/.claude/skills/default-stack/SKILL.md` — section "Fast, meaningful tests": unit and integration definitions, and how to measure growth (outside the repository)
- `.planning/research/PITFALLS.md` — section 7: measured baseline and where the time goes
- `.planning/codebase/TESTING.md` — current suites, mocking and cleanup patterns

### Project rules

- `AGENTS.md` — commands table, quality gates, and the path of the accessibility suite; needs updating with the new commands and file names
- `README.md` — scripts table; needs the new commands

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `apps/web/src/dialog-test-utils.ts`: dialog helper for jsdom, already shared between suites
- `apps/web/src/server/cloudflare-workers.mock.ts`: alias target for `cloudflare:workers`, needed by both groups
- `resetJourneysCacheForTests` and `resetSiteMediaStoreForTests`: store resets used in the `HomePage.test.tsx` cleanup; the split files need the same cleanup

### Established Patterns

- `apps/web/vitest.config.ts` defaults to jsdom, and Node suites opt out with `// @vitest-environment node`. Several pure files, such as `seo.test.ts`, `deployment.test.ts` and `routeGeometry.test.ts`, still pay for jsdom.
- Tests sit next to the code they cover.
- The `.oxlintrc.json` test override (`**/*.test.ts`, `**/*.test.tsx`) and the router's `routeFileIgnorePattern` in `apps/web/vite.config.ts` both match `*.integration.test.ts(x)` without changes.

### Integration Points

- `package.json` and `apps/web/package.json`: new `test:unit` and `test:integration` scripts; `pnpm check` calls `pnpm test`
- `.github/workflows/ci.yml` and `.github/workflows/deploy.yml`: both run `pnpm check`, so they keep running everything if `pnpm test` does

### Measurements

- Already-pure files run in Node: `seo`, `deployment`, `env`, `content/journeys` and `routeGeometry`, 64 tests in 5 files, passed in 20.6 s elapsed but about 6 s of processor time (2026-12-25).
- The machine has one core and was under load from other work (load average about 3), so elapsed time alone is unreliable. Vitest attributed 49% of the time to imports, 37% to transforms and 11% to tests.
- Vitest estimated `isolate: false` would save about 1.2 s in that run. It is one candidate for D-08, but the stores hold module state, so check test isolation first.

</code_context>

<specifics>
## Specific Ideas

- Keep the move and the trim in separate commits so the move can be reviewed as unchanged tests.
- Phases 3 and 4 rewrite the routes. Validation rules in their own unit files should survive that rewrite.
- Phase 7 changes how admin pages load data, so the split admin tests will change again.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

_Phase: 1-Fast Test Baseline_
_Context gathered: 2026-12-25_
