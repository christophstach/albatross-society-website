---
phase: 01-fast-test-baseline
plan: 05
subsystem: testing
tags: [vitest, integration-tests, jsdom, test-split, admin, test-trim]

requires:
  - phase: 01-fast-test-baseline (plan 04)
    provides: "One integration test file per page"
  - phase: 01-fast-test-baseline (plan 01)
    provides: "`dom-test-setup.ts`, the Vitest projects and the baseline tools"
provides:
  - "Seven admin test files, one per component or page, and `admin-test-fixtures.ts`"
  - "Three repeated checks removed, recorded in `01-TRIM.md` with their remaining cover"
  - "Unit group of 11 files with 109 tests, integration group of 40 files with 142 tests"
affects: [01-06, admin-data-layer, testing]

actuals:
  tokens: 13208
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 291927d0960d249952ce763cee5d27d5fd701f56
plan_head_after: e8638182b887c9a87f11c404c32f996a72022ab0

tech-stack:
  added: []
  patterns:
    - "Sample data shared by several test files sits in a `*-test-fixtures.ts` file next to them, without `.test.` in its name"

key-files:
  created:
    - apps/web/src/components/admin/admin-test-fixtures.ts
    - apps/web/src/components/admin/AdminShell.integration.test.tsx
    - apps/web/src/components/admin/JourneyEditor.integration.test.tsx
    - apps/web/src/components/admin/InquiryList.integration.test.tsx
    - apps/web/src/components/admin/RouteMapBuilder.integration.test.tsx
    - apps/web/src/components/admin/ImageUploadField.integration.test.tsx
    - apps/web/src/components/admin/MediaManager.integration.test.tsx
    - apps/web/src/pages/admin/AdminDashboardPage.integration.test.tsx
    - .planning/phases/01-fast-test-baseline/01-TRIM.md
  modified:
    - apps/web/src/components/InquiryForm.integration.test.tsx
    - apps/web/src/pages/HomePage.integration.test.tsx

key-decisions:
  - "Only the three listed checks were removed; the unknown-journey `robots` assertion stays because only it proves that such a page is excluded from indexing"

patterns-established:
  - "Removing a test check needs a named cover for the same language, written down in the phase folder"

requirements-completed: [TEST-04]

coverage:
  - id: D1
    description: "The 19 admin tests sit in seven files, one per component or page, with shared fixtures in one place and unchanged test bodies"
    requirement: "TEST-04"
    verification:
      - kind: other
        ref: "moved-lines.sh over admin-test-fixtures.ts and the seven files (ALL LINES PRESENT, NONE ADDED)"
        status: pass
      - kind: integration
        ref: "pnpm test:integration (40 files, 142 tests)"
        status: pass
      - kind: other
        ref: "node parity.cjs before.json after.json (before=251 after=251 differences=0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The suite passes in three shuffled file orders, each with one and with three workers"
    requirement: "TEST-04"
    verification:
      - kind: integration
        ref: "vitest run --sequence.shuffle.files --sequence.seed=11|22|33 --maxWorkers=1|3 (251 passed, six times)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Three repeated checks are removed and each one has a named cover in the same language"
    requirement: "TEST-04"
    verification:
      - kind: other
        ref: "trim-check.sh f9078a1 (ONLY THE THREE LISTED CHECKS REMOVED)"
        status: pass
      - kind: other
        ref: "pnpm check"
        status: pass
    human_judgment: true
    rationale: "Whether two assertions protect the same behavior is a judgment that no command can prove; compare 01-TRIM.md with the named tests"

duration: 11min
completed: 2026-12-26
status: complete
---

# Phase 1 Plan 05: Split Admin Tests and Trim Repeated Checks Summary

**The single admin test file is now seven files with shared fixtures, and three checks that other tests repeat are gone, with all 251 test names and results unchanged.**

## Performance

- **Duration:** about 11 min
- **Started:** 2026-12-26T05:48:40Z
- **Completed:** 2026-12-26T05:59Z
- **Tasks:** 2
- **Files changed:** 12 (9 added, 2 modified, 1 deleted)

## Accomplishments

- One test file per admin component and page, so Phase 7 can change them one at a time
- Sample data and `jsonResponse` are shared from `admin-test-fixtures.ts`
- Three repeated checks removed and recorded in `01-TRIM.md`
- No application code, test setup, test configuration or package changed

## Check output

The work folder is deleted at the end of the phase, so the results are quoted here.

**Parity** (same after both tasks):

```
before=251 after=251 differences=0
```

**Line check** (both directions, against `admin.test.tsx` in the baseline worktree):

```
ALL LINES PRESENT, NONE ADDED, 0 repeated or comment lines
```

**Trim check** (against the split commit `f9078a1`, before and after the trim commit):

```
ONLY THE THREE LISTED CHECKS REMOVED
```

**Shuffled runs**, on the split before its commit and again on the final code:

| Workers | Seed 11    | Seed 22    | Seed 33    |
| ------- | ---------- | ---------- | ---------- |
| 1       | 251 passed | 251 passed | 251 passed |
| 3       | 251 passed | 251 passed | 251 passed |

**Group counts:** `pnpm test:integration` 40 files and 142 tests; `pnpm test:unit` 11 files and 109 tests; `pnpm test` 51 files and 251 tests.

**Other acceptance checks:**

- No `admin.test.tsx` or `admin.integration.test.tsx` is left.
- The seven files contain no `vi.mock(` and declare no `SAMPLE_` constant.
- The trim commit changes three test files and `01-TRIM.md` and removes three `expect(` lines. Its only added source line is the `InquiryForm` import without `cleanup`.
- The kept checks are still there: `aria-current`, the `noindex, follow` assertion, the catalog refresh test and the `alternates` list comparison.

`pnpm check` passed before each task commit. Its log has two Node notices that the change did not cause: the `node:sqlite` experimental warning and jsdom's "Not implemented: navigation to another Document".

## Task Commits

1. **Task 1: Give each admin component and page its own test file** - `f9078a1` (test)
2. **Task 2: Trim three repeated checks and record their remaining cover** - `e863818` (test)

## Decisions Made

- Followed the plan's line ranges and closed list of checks. The one decision worth keeping is in the frontmatter.

## Deviations from Plan

None - plan executed exactly as written.

No state leaked between files, so `dom-test-setup.ts` did not change.

## Issues Encountered

- The removed `InquiryForm` check and its cover both preselect Across Iberia, which is also the first option, so neither can fail on a broken preselection. The `bespoke` assertion is the one that proves it, and it stays. `01-TRIM.md` says so.
- As in earlier plans, `gsd-tools query git.base-branch --is-protected main` returns `true` and `git.allow_default_branch_commits` is not set. The commits went to `main` because `AGENTS.md` and the dispatch both say to work there.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 01-06 can record the after-timings and document the testing rules. All test files have their final place.
- `$HOME/.cache/albatross-phase01/` stays in place and now also holds `trim-check.sh`; `baseline/` was not edited.
- The human check in Task 2 is open: review the three rows of `01-TRIM.md`.

## Self-Check: PASSED

The nine created files exist, and `f9078a1` and `e863818` are ancestors of `HEAD`.
