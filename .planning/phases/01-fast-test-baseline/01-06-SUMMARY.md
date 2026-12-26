---
phase: 01-fast-test-baseline
plan: 06
subsystem: testing
tags: [vitest, documentation, timings, cleanup]

requires:
  - phase: 01-fast-test-baseline (plan 05)
    provides: "Final test layout: 11 unit files with 109 tests, 40 integration files with 142 tests"
  - phase: 01-fast-test-baseline (plan 01)
    provides: "Baseline commit, baseline test names and the measurement tools"
provides:
  - "Testing rules in `AGENTS.md` and everyday commands in `README.md`"
  - "Codebase notes that name the current test files and Vitest projects"
  - "Before and after timings in `01-TIMINGS.md`, with both D-10 goals met"
  - "No temporary worktree, script or log left from the phase"
affects: [testing, drizzle-v1, private-api, admin-data-layer]

actuals:
  tokens: 10720
  tasks: 3
  commits: 2
commits: 2
plan_head_before: 8b4a8473d9fa625f67a4ecdeedd879e69879c763
plan_head_after: 37c414a5b47aee854e0f538af8e643f93b670a48

tech-stack:
  added: []
  patterns:
    - "`*.test.ts(x)` is a unit test; `*.integration.test.ts(x)` is everything else"

key-files:
  created: []
  modified:
    - AGENTS.md
    - README.md
    - .planning/codebase/TESTING.md
    - .planning/codebase/CONVENTIONS.md
    - .planning/codebase/STRUCTURE.md
    - .planning/codebase/CONCERNS.md
    - .planning/codebase/STACK.md
    - .planning/phases/01-fast-test-baseline/01-TIMINGS.md

key-decisions:
  - "Test speed is compared by processor time: full suite median 13.93 s against 37.19 s before, unit group 3.24 s; no CI time limit"

patterns-established:
  - "The testing rules in `AGENTS.md` decide the file name and group of every new test"

requirements-completed: [TEST-01, TEST-02, TEST-03]

coverage:
  - id: D1
    description: "`AGENTS.md`, `README.md` and the codebase notes explain the two test groups and name only test files that exist"
    requirement: "TEST-01"
    verification:
      - kind: other
        ref: "stale test name check over AGENTS.md, README.md and .planning/codebase/*.md (no STALE line)"
        status: pass
      - kind: other
        ref: "pnpm check"
        status: pass
    human_judgment: true
    rationale: "Whether a new contributor can pick the right name, group and command from the text alone is a judgment"
  - id: D2
    description: "Old and new versions measured in three alternating rounds; both speed goals met"
    requirement: "TEST-03"
    verification:
      - kind: other
        ref: "median script over runs/r{1,2,3}-{before,after,unit}.log (before 37.19, after 13.93, unit 3.24)"
        status: pass
      - kind: other
        ref: "nine table rows compared with their logs (rows=9 mismatches=0)"
        status: pass
    human_judgment: false
  - id: D3
    description: "All tests still run with the same names, both groups pass, and the temporary worktree and folder are gone"
    requirement: "TEST-02"
    verification:
      - kind: other
        ref: "node parity.cjs before.json after.json (before=251 after=251 differences=0)"
        status: pass
      - kind: unit
        ref: "pnpm test:unit (11 files, 109 tests)"
        status: pass
      - kind: integration
        ref: "pnpm test:integration (40 files, 142 tests)"
        status: pass
      - kind: other
        ref: "git worktree list without albatross-phase01; test ! -e $HOME/.cache/albatross-phase01"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-26
status: complete
---

# Phase 1 Plan 06: Document Test Groups and Record Timings Summary

**The two test groups are documented, the full suite now takes 13.93 s of processor time against 37.19 s before, the unit group takes 3.24 s, and everything temporary is removed.**

## Performance

- **Duration:** about 10 min
- **Started:** about 2026-12-26T06:02Z
- **Completed:** 2026-12-26T06:12Z
- **Tasks:** 3
- **Files changed:** 8 in the two task commits

## Accomplishments

- `AGENTS.md` has a `### Testing Rules` section, and `README.md` says when to use each command
- The five codebase notes describe the current test files and the three Vitest projects
- `01-TIMINGS.md` has all nine runs, a median per version and the result of both goals
- The baseline worktree and `$HOME/.cache/albatross-phase01/` are deleted

## Timings

Medians of three alternating rounds, in seconds. The full table with every run and its load is in `01-TIMINGS.md`.

| Version       | Elapsed | Processor | jsdom environment | Setup | Import | Tests |
| ------------- | ------- | --------- | ----------------- | ----- | ------ | ----- |
| Before (full) | 40.78   | 37.19     | 7.86              | 5.93  | 15.01  | 6.26  |
| After (full)  | 14.58   | 13.93     | 0.91              | 0.68  | 6.64   | 4.26  |
| After (unit)  | 4.71    | 3.24      | 0.00              | 0.00  | 2.99   | 0.45  |

No unit command existed before the phase, so its "before" value is the full suite.

| D-10 goal                                      | Result                          | Met |
| ---------------------------------------------- | ------------------------------- | --- |
| Full suite takes no more processor time        | 13.93 s against 37.19 s         | Yes |
| Unit group takes at most a third of full suite | 3.24 s of 13.93 s, which is 23% | Yes |

Round 1 was slower in every version (elapsed 63.53, 34.01 and 6.45 s). The machine is shared, and a dev server and agent sessions of another project were running. The round is kept.

## Check output

The work folder is deleted, so the results are quoted here.

**Parity** (taken before the removal):

```
before=251 after=251 differences=0
```

**Group counts after the removal:** `pnpm test:unit` 11 files and 109 tests; `pnpm test:integration` 40 files and 142 tests; `pnpm test` 51 files and 251 tests.

**Scope** (from the baseline commit `8e267fb`): nothing changed under `.github/`, `apps/web/drizzle/` or `infra/`. Under `apps/web/src`, the only changed files that are not tests are `dom-test-setup.ts`, `head-test-utils.ts` and `components/admin/admin-test-fixtures.ts`.

**CI:** `ci.yml` and `deploy.yml` each run `pnpm check`, which runs `pnpm test`, which is `vitest run` without `--project`.

**Earlier summaries:** 01-01 to 01-05 each quote their parity result.

`pnpm check` passed before each task commit and again after the removal. Its log has 0 lint errors and warnings, one design lint info, and the `node:sqlite` experimental notice.

## Task Commits

1. **Task 1: Document the test groups and the everyday commands** - `adfc413` (docs)
2. **Task 2: Measure old and new side by side and record the result** - `37c414a` (docs)
3. **Task 3: Run the full gate and remove everything temporary** - no commit, as the plan says

## Decisions Made

- Followed the plan. The one decision worth keeping is in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The structure note said the accessibility suite covers admin pages**

- **Found during:** Summary preparation, in a line Task 1 had renamed
- **Issue:** `STRUCTURE.md` said the `axe-core` checks cover public and admin pages. The suite imports no admin page, and `CONCERNS.md` says it covers public pages only.
- **Fix:** Changed the line to say public pages.
- **Files modified:** `.planning/codebase/STRUCTURE.md`
- **Verification:** `grep -ci admin` on `a11y.integration.test.tsx` gives 0.
- **Committed in:** the metadata commit

---

**Total deviations:** 1 auto-fixed (1 bug).
**Impact on plan:** Documentation only.

## Issues Encountered

- As in earlier plans, `gsd-tools query git.base-branch --is-protected main` returns `true` and `git.allow_default_branch_commits` is not set. The commits went to `main` because `AGENTS.md` and the dispatch both say to work there.

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Later phases add tests by the rules in `AGENTS.md`.
- Open: success criterion 3 in `ROADMAP.md` says the timings compare against the 87.68 s baseline. D-11 keeps 87.68 s as a reference only, and the record compares the alternating runs.
- Open: TEST-03 has no unit command to compare with, so its "before" value is the full suite.
- Open: research assumption A1, that the CI runner uses several workers. The `Duration` line of the first CI run after the push can confirm it.
- Open: the human check from plan 01-05, a review of the three rows of `01-TRIM.md`.
- For the orchestrator: "Before each remaining planning commit, run `pnpm exec oxfmt .planning && pnpm format:check`. Before the push, run `pnpm check` on the exact commit to be pushed, with nothing uncommitted except `.planning/state.json`. Push only if it passes."

## Self-Check: PASSED

The eight modified files exist, `adfc413` and `37c414a` are ancestors of `HEAD`, and the work folder and its worktree entry are gone.

---

_Phase: 01-fast-test-baseline_
_Completed: 2026-12-26_
