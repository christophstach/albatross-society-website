---
phase: 01-fast-test-baseline
plan: 04
subsystem: testing
tags: [vitest, integration-tests, jsdom, test-split, i18n]

requires:
  - phase: 01-fast-test-baseline (plan 03)
    provides: "`HomePage.integration.test.tsx` with page tests only"
  - phase: 01-fast-test-baseline (plan 01)
    provides: "`dom-test-setup.ts`, the Vitest projects and the baseline tools"
provides:
  - "One integration test file per page, 8 of them new"
  - "`readHeadAlternates` in `apps/web/src/head-test-utils.ts`"
  - "`HomePage.integration.test.tsx` covering only the home page"
affects: [01-05, 01-06, testing]

actuals:
  tokens: 9409
  tasks: 1
  commits: 1
commits: 1
plan_head_before: 915e4efbdb9cb60b55e60fbbf12ba33364f2cdeb
plan_head_after: 70b5d8e713ab1de3517c53beb521ded9466b2d16

tech-stack:
  added: []
  patterns:
    - "A shared `it.each` table is split by repeating its wrapper with one row per page, so test names stay the same"

key-files:
  created:
    - apps/web/src/head-test-utils.ts
    - apps/web/src/pages/ExperiencesPage.integration.test.tsx
    - apps/web/src/pages/AboutPage.integration.test.tsx
    - apps/web/src/pages/InquirePage.integration.test.tsx
    - apps/web/src/pages/PrivacyPage.integration.test.tsx
    - apps/web/src/pages/NotFoundPage.integration.test.tsx
    - apps/web/src/pages/journeys/JourneysPage.integration.test.tsx
    - apps/web/src/pages/journeys/JourneyDetailPage.integration.test.tsx
    - apps/web/src/pages/admin/AdminLoginPage.integration.test.tsx
  modified:
    - apps/web/src/pages/HomePage.integration.test.tsx

key-decisions:
  - "`readHeadAlternates` is shared from `head-test-utils.ts`; `readOgAlternateLocales` stays in the HomePage file, its only user"

patterns-established:
  - "One test file per page, next to the page"

requirements-completed: [TEST-04, TEST-02]

coverage:
  - id: D1
    description: "The 45 tests of the old `HomePage.test.tsx` sit in 20 files next to the code they cover, unchanged, with the page checks in all three languages"
    requirement: "TEST-04"
    verification:
      - kind: other
        ref: "moved-lines.sh over head-test-utils.ts and the 20 test files (ALL LINES PRESENT, NONE ADDED)"
        status: pass
      - kind: other
        ref: "git show --color-moved=dimmed-zebra --color-moved-ws=allow-indentation-change 70b5d8e (unmoved lines are imports, wrappers, the export and one comment)"
        status: pass
      - kind: integration
        ref: "vitest JSON report, the 20 files (files=20 tests=45)"
        status: pass
    human_judgment: false
  - id: D2
    description: "All 251 tests still run with the same names and results"
    requirement: "TEST-02"
    verification:
      - kind: integration
        ref: "pnpm test:integration (34 files, 142 tests)"
        status: pass
      - kind: other
        ref: "node parity.cjs before.json after.json (before=251 after=251 differences=0)"
        status: pass
      - kind: other
        ref: "pnpm check"
        status: pass
    human_judgment: false

duration: 2min
completed: 2026-12-26
status: complete
---

# Phase 1 Plan 04: Move Page Tests Summary

**The page tests now sit in one file per page, and `HomePage.integration.test.tsx` covers only the home page, with all 251 test names and results unchanged.**

## Performance

- **Duration:** about 2 min
- **Started:** 2026-12-26T05:45:07Z (recorded after the context was read)
- **Completed:** 2026-12-26T05:46:56Z
- **Tasks:** 1
- **Files changed:** 10 (9 added, 1 modified)

## Accomplishments

- Eight new page test files and the shared `head-test-utils.ts`
- `HomePage.integration.test.tsx` went from 550 to 139 lines
- The 1,286-line test file is now 20 files with 45 tests
- A single page can be tested by naming its file
- No application code, test configuration or package changed

## Check output

The work folder is deleted at the end of the phase, so the results are quoted here.

**Parity:**

```
before=251 after=251 differences=0
```

**Line check** (both directions, against `HomePage.test.tsx` in the baseline worktree):

```
ALL LINES PRESENT, NONE ADDED, 88 repeated or comment lines
```

**Group counts:** `pnpm test:integration` 34 files and 142 tests; `pnpm test:unit` 11 files and 109 tests.

**Other acceptance checks:**

- `HomePage`, `PrivacyPage` and `JourneyDetailPage` files have rows for `en`, `zh-Hans` and `zh-Hant`; `NotFoundPage` has `en` and `zh-Hant`.
- `vitest run src/pages/AboutPage.integration.test.tsx` passes with 1 test.
- The HomePage file has one top-level `describe` and fewer than 200 lines, and `pages/HomePage.test.tsx` does not exist.
- The nine page test files contain no `.skip`, `.todo` or `.only`.
- The commit deletes no file.

`pnpm check` passed before the task commit.

## Task Commits

1. **Task 1: Move the page tests, leaving only HomePage in its own file** - `70b5d8e` (test)

## Decisions Made

- Followed the plan's line ranges. The one decision worth keeping is in the frontmatter.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- As in plans 01-01 to 01-03, `gsd-tools query git.base-branch --is-protected main` returns `true` and `git.allow_default_branch_commits` is not set. The commits went to `main` because `AGENTS.md` and the dispatch both say to work there.
- TEST-02 and TEST-04 are also declared by later plans in this phase, so the shared-ID gate decides when they are marked complete.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 01-05 can trim overlapping checks and run the files in shuffled order.
- `$HOME/.cache/albatross-phase01/` stays in place; `baseline/` was not edited.

## Self-Check: PASSED

The nine created files exist and `70b5d8e` is an ancestor of `HEAD`.
