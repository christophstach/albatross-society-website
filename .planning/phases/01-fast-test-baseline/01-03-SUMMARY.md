---
phase: 01-fast-test-baseline
plan: 03
subsystem: testing
tags: [vitest, integration-tests, jsdom, test-split, oxlint]

requires:
  - phase: 01-fast-test-baseline (plan 02)
    provides: "Unit group of 11 files with 109 tests, integration group of 15 files with 142 tests"
  - phase: 01-fast-test-baseline (plan 01)
    provides: "`dom-test-setup.ts`, the Vitest projects and the baseline tools"
provides:
  - "11 integration test files next to the components, stores, router and sitemap route they cover"
  - "`HomePage.integration.test.tsx` with page tests only"
affects: [01-04, 01-05, 01-06, testing]

actuals:
  tokens: 15798
  tasks: 1
  commits: 1
commits: 1
plan_head_before: f5d27385acae3b25a1409ae7074cb58294f59050
plan_head_after: 803ab55e6ee2494e96f4f4ed1b27a63b7ed2547d

tech-stack:
  added: []
  patterns:
    - "Tests move by line range and keep their outer `describe` titles, so test names stay comparable"

key-files:
  created:
    - apps/web/src/components/IberiaRouteMap.integration.test.tsx
    - apps/web/src/components/InquiryForm.integration.test.tsx
    - apps/web/src/components/FaqAccordion.integration.test.tsx
    - apps/web/src/components/SiteHeader.integration.test.tsx
    - apps/web/src/components/JourneyDetail.integration.test.tsx
    - apps/web/src/components/RouteMap.integration.test.tsx
    - apps/web/src/components/JourneyCard.integration.test.tsx
    - apps/web/src/lib/journeysStore.integration.test.tsx
    - apps/web/src/lib/siteMediaStore.integration.test.tsx
    - apps/web/src/router.integration.test.tsx
    - apps/web/src/server/api/sitemap.integration.test.ts
  modified:
    - apps/web/src/pages/HomePage.integration.test.tsx

key-decisions:
  - "The RouteMap test carries one `oxc/no-map-spread` disable with a reason, because the rule fires once the test has its own file and changing the code would change the test"

patterns-established:
  - "One test file per component, store or route, next to the code it covers"

requirements-completed: [TEST-04, TEST-02]

coverage:
  - id: D1
    description: "Component, store, router and sitemap tests sit next to the code they cover, unchanged, and `HomePage.integration.test.tsx` holds page tests only"
    requirement: "TEST-04"
    verification:
      - kind: other
        ref: "moved-lines.sh over HomePage.integration.test.tsx and the 11 new files (ALL LINES PRESENT, NONE ADDED)"
        status: pass
      - kind: other
        ref: "git show --color-moved=dimmed-zebra --color-moved-ws=allow-indentation-change 803ab55 (unmoved lines are imports, wrappers, blank lines and one lint comment)"
        status: pass
    human_judgment: false
  - id: D2
    description: "All 251 tests still run with the same names and results"
    requirement: "TEST-02"
    verification:
      - kind: integration
        ref: "pnpm test:integration (26 files, 142 tests)"
        status: pass
      - kind: other
        ref: "node parity.cjs before.json after.json (before=251 after=251 differences=0)"
        status: pass
      - kind: other
        ref: "pnpm check"
        status: pass
    human_judgment: false

duration: 3min
completed: 2026-12-26
status: complete
---

# Phase 1 Plan 03: Move Component, Store, Router and Sitemap Tests Summary

**16 tests moved unchanged from the `HomePage` test file into 11 files next to their code, with all 251 test names and results unchanged.**

## Performance

- **Duration:** about 3 min
- **Started:** 2026-12-26T05:41:46Z (recorded after the context was read)
- **Completed:** 2026-12-26T05:44Z
- **Tasks:** 1
- **Files changed:** 12 (11 added, 1 modified)

## Accomplishments

- Seven component files, two store files, one router file and one sitemap route file
- `HomePage.integration.test.tsx` went from 1,270 to 550 lines and keeps the page tests for plan 01-04
- A single component or store test can now be run by naming its file
- No application code, test configuration or package changed

## Check output

The work folder is deleted at the end of the phase, so the results are quoted here.

**Parity:**

```
before=251 after=251 differences=0
```

**Line check** (both directions, against `HomePage.test.tsx` in the baseline worktree):

```
ALL LINES PRESENT, NONE ADDED, 22 repeated or comment lines
```

**Group counts:** `pnpm test:integration` 26 files and 142 tests; `pnpm test:unit` 11 files and 109 tests.

**Other acceptance checks:**

- The 11 new files contain no `vi.mock(`, `.skip`, `.todo` or `.only` (count 0).
- `grep -c 'oxc/no-map-spread -- '` in `RouteMap.integration.test.tsx` gives 1.
- The unmoved lines in the commit are imports, the two repeated `describe` wrappers, blank lines and the lint comment.
- The commit deletes no file.

`pnpm check` passed before the task commit.

## Task Commits

1. **Task 1: Move the component, store, router and sitemap tests** - `803ab55` (test)

## Decisions Made

- Followed the plan's line ranges. The one decision worth keeping is in the frontmatter.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- As in plans 01-01 and 01-02, `gsd-tools query git.base-branch --is-protected main` returns `true` and `git.allow_default_branch_commits` is not set. The commits went to `main` because `AGENTS.md` and the dispatch both say to work there.
- TEST-02 and TEST-04 are also declared by later plans in this phase, so the shared-ID gate decides when they are marked complete.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 01-04 can move the page tests out of `HomePage.integration.test.tsx`. Its line numbers in the working copy no longer match the baseline, so copy from the baseline worktree.
- `$HOME/.cache/albatross-phase01/` stays in place; `baseline/` was not edited.

## Self-Check: PASSED

The 11 created files exist and `803ab55` is an ancestor of `HEAD`.
