---
phase: 01-fast-test-baseline
plan: 01
subsystem: testing
tags: [vitest, test-projects, jsdom, vmThreads, solidjs, timings]

requires: []
provides:
  - "`pnpm test:unit` (pure logic in Node) and `pnpm test:integration` (everything else)"
  - "Vitest projects `unit`, `integration-node` and `integration-dom`"
  - "Naming rule `*.integration.test.ts(x)`, applied to 15 existing files"
  - "Shared jsdom cleanup and state reset in `apps/web/src/dom-test-setup.ts`"
  - "Baseline commit, test names and three timing runs from before any source change"
affects: [01-02, 01-03, 01-04, 01-05, 01-06, testing, admin-data-layer]

actuals:
  tokens: 7808
  tasks: 1
  commits: 2
commits: 2
plan_head_before: 8e267fb01998270864c53d2c83c51020ff9d0242
plan_head_after: 963abe515ccba2c4e7bdaccc0da921b5d666dc93

tech-stack:
  added: []
  patterns:
    - "File names select the Vitest project; no per-file environment docblocks"
    - "jsdom files share one environment and module graph, reset by one setup file"

key-files:
  created:
    - apps/web/src/dom-test-setup.ts
    - .planning/phases/01-fast-test-baseline/01-TIMINGS.md
  modified:
    - apps/web/vitest.config.ts
    - apps/web/package.json
    - package.json
    - AGENTS.md
    - README.md

key-decisions:
  - "`integration-node` runs in `vmThreads` so `vi.mock` stays separate per file; `integration-dom` shares one jsdom (`isolate: false`) and resets state in `dom-test-setup.ts`"
  - "`pnpm check` still runs one `pnpm test` process, because chaining the two groups pays startup twice; no watch script was added"

patterns-established:
  - "Test naming: `*.integration.test.ts` runs in Node, `*.integration.test.tsx` in jsdom, plain `*.test.ts(x)` is a unit test"
  - "New module-level client state must be reset in `apps/web/src/dom-test-setup.ts`"

requirements-completed: [TEST-01, TEST-02, TEST-03]

coverage:
  - id: D1
    description: "`pnpm test:unit` runs the pure-logic tests in Node and creates no jsdom environment"
    requirement: "TEST-01"
    verification:
      - kind: unit
        ref: "pnpm test:unit (5 files, 64 tests)"
        status: pass
      - kind: other
        ref: "measure.sh . unit-check --project unit (PHASES_MS files=5, environment=0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "`pnpm test:integration` runs every other test and `pnpm test` still runs all of them"
    requirement: "TEST-02"
    verification:
      - kind: integration
        ref: "pnpm test:integration (15 files, 187 tests)"
        status: pass
      - kind: other
        ref: "node parity.cjs before.json after.json (before=251 after=251 differences=0)"
        status: pass
      - kind: other
        ref: "pnpm check"
        status: pass
    human_judgment: false
  - id: D3
    description: "Baseline commit, conditions and three timing runs are recorded before the first source change"
    requirement: "TEST-03"
    verification:
      - kind: other
        ref: "git log --reverse 8e267fb..HEAD (67a0b44 record precedes 963abe5 source change)"
        status: pass
    human_judgment: false
  - id: D4
    description: "`AGENTS.md` and `README.md` list both new commands, and `AGENTS.md` names the renamed accessibility suite"
    requirement: "TEST-02"
    verification:
      - kind: other
        ref: "grep -c 'test:unit' AGENTS.md README.md; grep -c 'a11y.integration.test.tsx' AGENTS.md"
        status: pass
    human_judgment: false

duration: 9min
completed: 2026-12-26
status: complete
---

# Phase 1 Plan 01: Test Groups and Baseline Summary

**Three Vitest projects give `pnpm test:unit` (64 tests in Node, no jsdom) and `pnpm test:integration` (187 tests), with all 251 test names unchanged and the pre-change timings recorded.**

## Performance

- **Duration:** about 9 min
- **Started:** 2026-12-26T05:23:22Z
- **Completed:** 2026-12-26T05:32:07Z
- **Tasks:** 1
- **Files changed:** 24 (2 added, 7 modified, 15 renamed)

## Accomplishments

- Parity: `before=251 after=251 differences=0`
- Unit group: `Test Files  5 passed (5)`, `Tests  64 passed (64)`, `"environment":0`
- Integration group: `Test Files  15 passed (15)`, `Tests  187 passed (187)`
- `vitest list --filesOnly` showed 5 unit, 10 `integration-node` and 5 `integration-dom` files, 20 in total, matching the files on disk

## Baseline timings

Full table and conditions are in `01-TIMINGS.md`. Times are in seconds.

| Run     | Elapsed | Processor | Environment | Setup | Import | Tests |
| ------- | ------- | --------- | ----------- | ----- | ------ | ----- |
| `pre-1` | 38.90   | 36.09     | 7.27        | 5.68  | 15.38  | 5.88  |
| `pre-2` | 38.20   | 36.28     | 7.16        | 5.42  | 14.92  | 5.90  |
| `pre-3` | 36.69   | 35.90     | 7.11        | 5.17  | 14.04  | 5.88  |

The after-measurement is not part of this plan.

## Task Commits

Task 1 has two commits, as the plan describes:

1. **Step A: record the baseline** - `67a0b44` (docs)
2. **Step B: config, setup file, scripts, renames and docs** - `963abe5` (test)

`pnpm check` passed before each commit.

## Decisions Made

- Followed the plan and research Patterns 1 and 2. The two decisions worth keeping are in the frontmatter.

## Deviations from Plan

None - plan executed exactly as written.

`pnpm format` also joined one now shorter import in `HomePage.integration.test.tsx` onto one line and realigned the two command tables.

## Issues Encountered

- `gsd-tools query git.base-branch --is-protected main` returns `true`, and `.planning/config.json` does not set `git.allow_default_branch_commits`. The commits went to `main` because `AGENTS.md` and the dispatch both say to work there. Setting that option would stop the executor's commit guard from flagging it.
- TEST-01, TEST-02 and TEST-03 stay `Pending` in `REQUIREMENTS.md`: later plans in this phase declare the same IDs, so the shared-ID gate holds them until those plans finish.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 01-02 can split the mixed files. The naming rule and both groups are in place.
- `$HOME/.cache/albatross-phase01/` stays for later plans: `baseline.sha`, `baseline/` (clean, at `8e267fb`), `before.json`, `after.json`, the four tools and `runs/`.
- The `### Testing Rules` section in `AGENTS.md` is planned for 01-06.

## Self-Check: PASSED

The created files exist and both task commits are ancestors of `HEAD`.
