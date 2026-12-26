---
phase: 01-fast-test-baseline
plan: 02
subsystem: testing
tags: [vitest, unit-tests, integration-tests, i18n, validation]

requires:
  - phase: 01-fast-test-baseline (plan 01)
    provides: "Vitest projects, the `*.integration.test.ts(x)` naming rule, `dom-test-setup.ts` and the baseline tools"
provides:
  - "Unit test files for the pure rules of journeys, inquiries, media, site media, previews and i18n"
  - "Unit group of 11 files with 109 tests, integration group of 15 files with 142 tests"
affects: [01-03, 01-04, 01-05, 01-06, api-split, testing]

actuals:
  tokens: 19407
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 524702130deb63980edadea13421f5688be39906
plan_head_after: 06af2a54dbd3859e283d6e4872183702e8e51c0a

tech-stack:
  added: []
  patterns:
    - "A mixed suite splits into `name.test.ts` and `name.integration.test.ts(x)` that share the outer `describe` title"

key-files:
  created:
    - apps/web/src/server/journeys.test.ts
    - apps/web/src/server/inquiries.test.ts
    - apps/web/src/server/media.test.ts
    - apps/web/src/server/siteMedia.test.ts
    - apps/web/src/server/preview.test.ts
    - apps/web/src/i18n/i18n.test.ts
  modified:
    - apps/web/src/server/journeys.integration.test.ts
    - apps/web/src/server/inquiries.integration.test.ts
    - apps/web/src/server/media.integration.test.ts
    - apps/web/src/server/siteMedia.integration.test.ts
    - apps/web/src/server/preview.integration.test.ts
    - apps/web/src/i18n/i18n.integration.test.tsx

key-decisions:
  - "Pure rules of the six mixed suites are unit tests, including the in-memory media and site media fallback cases; database, bucket, route and rendered checks stay integration tests"

patterns-established:
  - "Split suites keep the outer `describe` titles, so test names stay comparable before and after"

requirements-completed: [TEST-01, TEST-02]

coverage:
  - id: D1
    description: "Validation and other pure rules of journeys, inquiries, media, site media, previews and i18n run as unit tests in Node"
    requirement: "TEST-01"
    verification:
      - kind: unit
        ref: "pnpm test:unit (11 files, 109 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Database, route and rendered checks of those suites still run as integration tests, and no test or assertion line was lost"
    requirement: "TEST-02"
    verification:
      - kind: integration
        ref: "pnpm test:integration (15 files, 142 tests)"
        status: pass
      - kind: other
        ref: "moved-lines.sh for all six mixed files (ALL LINES PRESENT, NONE ADDED)"
        status: pass
      - kind: other
        ref: "node parity.cjs before.json after.json (before=251 after=251 differences=0)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A unit test that reads `document` fails, so Node is the automatic guard (D-04)"
    requirement: "TEST-01"
    verification:
      - kind: other
        ref: "temporary src/node-guard-probe.test.ts in the unit project (ReferenceError: document is not defined)"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-26
status: complete
---

# Phase 1 Plan 02: Separate Pure Rules from Mixed Suites Summary

**The pure rules of the six mixed suites now run as unit tests in Node, which takes the unit group from 64 to 109 tests, with all 251 test names unchanged.**

## Performance

- **Duration:** about 6 min
- **Started:** about 2026-12-26T05:34Z
- **Completed:** 2026-12-26T05:39Z
- **Tasks:** 2
- **Files changed:** 12 (6 added, 6 modified)

## Accomplishments

- Six new unit test files for `journeys`, `inquiries`, `media`, `siteMedia`, `preview` and `i18n`
- The six integration files keep only database, bucket, route and rendered checks
- The Node guard is proven: the temporary probe test failed with `ReferenceError: document is not defined` and was deleted
- No application code, lint rule, CI workflow or package changed

## Check output

The work folder is deleted at the end of the phase, so the results are quoted here.

**Parity** (same after both tasks):

```
before=251 after=251 differences=0
```

**Line check** (both directions, against the originals in the baseline worktree):

```
journeys:  ALL LINES PRESENT, NONE ADDED, 9 repeated or comment lines
inquiries: ALL LINES PRESENT, NONE ADDED, 2 repeated or comment lines
media:     ALL LINES PRESENT, NONE ADDED, 7 repeated or comment lines
siteMedia: ALL LINES PRESENT, NONE ADDED, 7 repeated or comment lines
preview:   ALL LINES PRESENT, NONE ADDED, 5 repeated or comment lines
i18n:      ALL LINES PRESENT, NONE ADDED, 0 repeated or comment lines
```

**Group counts:**

| Point        | Unit files / tests | Integration files / tests |
| ------------ | ------------------ | ------------------------- |
| After Task 1 | 10 / 96            | 15 / 155 (251 - 96)       |
| After Task 2 | 11 / 109           | 15 / 142                  |

**Tests per split file** (unit / integration): `journeys` 11 / 3, `inquiries` 7 / 7, `media` 5 / 4, `siteMedia` 5 / 2, `preview` 4 / 2, `i18n` 13 / 3.

**Other acceptance checks:** no unit file matches `node:sqlite|AppDb|@solidjs/testing-library` (count 0), and `git diff --stat` from the baseline commit shows nothing for `.oxlintrc.json`, `.github` and `pnpm-lock.yaml`.

`pnpm check` passed before each task commit (251 tests).

## Task Commits

1. **Task 1: Separate the pure rules in the five mixed server files** - `9ab7364` (test)
2. **Task 2: Separate the pure i18n helpers and prove the Node guard** - `06af2a5` (test)

## Decisions Made

- Followed the plan's block placement. The decision worth keeping is in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `DEFAULT_LOCALE` not imported in the i18n integration file**

- **Found during:** Task 2
- **Issue:** The plan lists `DEFAULT_LOCALE` among that file's imports, but the kept blocks only name it inside a test title. `pnpm lint` failed with `no-unused-vars`.
- **Fix:** Removed the one import line.
- **Files modified:** `apps/web/src/i18n/i18n.integration.test.tsx`
- **Verification:** `pnpm check` passed.
- **Committed in:** `06af2a5`

---

**Total deviations:** 1 auto-fixed (1 blocking).
**Impact on plan:** None on test content or counts.

## Issues Encountered

- `vitest list` reported fewer lines than tests for the `it.each` suites, so the per-file counts above come from the JSON report of a full run.
- As in plan 01-01, `gsd-tools query git.base-branch --is-protected main` returns `true` and `git.allow_default_branch_commits` is not set. The commits went to `main` because `AGENTS.md` and the dispatch both say to work there.
- TEST-01 and TEST-02 are also declared by later plans in this phase, so the shared-ID gate decides when they are marked complete.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 01-03 can start. Every test file now follows the naming rule, apart from the large suites that later plans split further.
- `$HOME/.cache/albatross-phase01/` stays in place; `baseline/` was not edited.

## Self-Check: PASSED

The six created files exist, and `9ab7364` and `06af2a5` are ancestors of `HEAD`.
